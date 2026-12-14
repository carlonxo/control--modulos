-- Ejecutar después de supabase_devoluciones_vinculadas_anulaciones.sql.
begin;

create table if not exists public.confirmaciones_entrega_vale (
  vale_id uuid primary key references public.vales_bodega(id) on delete restrict,
  confirmado_por uuid not null,
  confirmado_en timestamptz not null default clock_timestamp(),
  detalle_solicitado jsonb not null,
  detalle_confirmado jsonb not null
);
alter table public.confirmaciones_entrega_vale
  add column if not exists modo_entrega text not null default 'escaneo';
alter table public.confirmaciones_entrega_vale
  drop constraint if exists confirmaciones_entrega_vale_modo_entrega_check;
alter table public.confirmaciones_entrega_vale
  add constraint confirmaciones_entrega_vale_modo_entrega_check
  check (modo_entrega in ('escaneo', 'sin_escaneo', 'vale_completo'));
alter table public.confirmaciones_entrega_vale enable row level security;
revoke all on public.confirmaciones_entrega_vale from public, anon, authenticated;

create or replace function public.proteger_cierre_entrega_confirmada()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') and new.tipo_ingreso = 'pedido_app'
     and new.estado_bodega = 'entregado' then
    if tg_op = 'INSERT' then
      raise exception 'Cierra el vale desde la entrega por cantidades confirmadas.';
    elsif old.estado_bodega is distinct from new.estado_bodega or old.tipo_ingreso is distinct from new.tipo_ingreso then
      raise exception 'Cierra el vale desde la entrega por cantidades confirmadas.';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists proteger_cierre_entrega_confirmada on public.vales_bodega;
create trigger proteger_cierre_entrega_confirmada before insert or update on public.vales_bodega
for each row execute function public.proteger_cierre_entrega_confirmada();

create or replace function public.ajustar_cantidades_vale_pendiente(p_vale_id uuid, p_items_esperados jsonb, p_cantidades jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_rol text;
  v_bodega text;
  v_vale public.vales_bodega%rowtype;
  v_detalle jsonb;
begin
  select p.rol, p.bodega_asignada into v_rol, v_bodega from public.perfiles p where p.id = auth.uid();
  select * into v_vale from public.vales_bodega where id = p_vale_id for update;
  if not found or coalesce(v_rol, '') not in ('admin', 'analista', 'bodega')
    or (v_rol <> 'admin' and public.bodega_codigo_gestion_vale(v_bodega) <> public.bodega_codigo_gestion_vale(v_vale.bodega)) then
    raise exception using errcode = '42501', message = 'No tienes permiso para ajustar este vale.';
  end if;
  if v_vale.tipo_ingreso <> 'pedido_app' or v_vale.estado_bodega <> 'pendiente' or v_vale.entrega_registrada then
    raise exception 'Solo se pueden ajustar cantidades de un pedido aprobado que no se ha entregado.';
  end if;
  if jsonb_typeof(p_items_esperados) is distinct from 'array' or jsonb_typeof(p_cantidades) is distinct from 'array' then
    raise exception 'Detalle de cantidades inválido.';
  end if;
  if jsonb_array_length(p_cantidades) not between 1 and 500 or jsonb_array_length(p_items_esperados) > 500 then
    raise exception 'Detalle de cantidades inválido.';
  end if;
  perform i.id from public.vales_bodega_items i where vale_id = p_vale_id order by i.id for update;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.id), '[]'::jsonb) into v_detalle
  from (
    select i.id, i.cantidad, coalesce(i.material_vale,'') as material_vale, coalesce(i.material_balance,'') as material_balance
    from public.vales_bodega_items i where i.vale_id = p_vale_id
  ) x;
  if v_detalle is distinct from (
    select coalesce(jsonb_agg(to_jsonb(x) order by x.id), '[]'::jsonb)
    from jsonb_to_recordset(p_items_esperados) as x(id uuid, cantidad numeric, material_vale text, material_balance text)
  ) then raise exception 'PEDIDO_MODIFICADO: actualiza el detalle del pedido antes de ajustar cantidades.'; end if;
  if exists (
    select 1 from jsonb_to_recordset(p_cantidades) as c(id uuid, cantidad numeric)
    left join public.vales_bodega_items i on i.vale_id = p_vale_id and i.id = c.id
    where i.id is null or c.cantidad is null or c.cantidad <= 0 or c.cantidad::text in ('NaN', 'Infinity', '-Infinity')
  ) or exists (
    select 1 from jsonb_to_recordset(p_cantidades) as c(id uuid) group by c.id having count(*) <> 1
  ) then raise exception 'Cada material debe pertenecer al vale y tener una cantidad mayor a cero.'; end if;
  update public.vales_bodega_items i set cantidad = c.cantidad
  from jsonb_to_recordset(p_cantidades) as c(id uuid, cantidad numeric)
  where i.vale_id = p_vale_id and i.id = c.id and i.cantidad is distinct from c.cantidad;
  return (
    select jsonb_agg(jsonb_build_object('id', i.id, 'vale_id', i.vale_id, 'serie', i.serie, 'cantidad', i.cantidad,
      'material_vale', i.material_vale, 'material_balance', i.material_balance) order by i.id)
    from public.vales_bodega_items i where i.vale_id = p_vale_id
  );
end;
$$;

drop function if exists public.entregar_vale_cantidades_confirmadas(uuid, uuid, jsonb, jsonb);
drop function if exists public.entregar_vale_cantidades_confirmadas(uuid, uuid, jsonb, jsonb, boolean);
create or replace function public.entregar_vale_cantidades_confirmadas(
  p_vale_id uuid, p_inventario_id uuid, p_items_esperados jsonb, p_confirmaciones jsonb,
  p_sin_escaneo boolean default false, p_descontar_todo boolean default false
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_rol text;
  v_bodega text;
  v_vale public.vales_bodega%rowtype;
  v_esperado jsonb;
  v_detalle jsonb;
  v_actualizaciones jsonb;
  v_resultado jsonb;
  v_inventario uuid;
  v_cantidades jsonb;
  v_auditoria jsonb;
  v_modo text := 'escaneo';
begin
  select p.rol, p.bodega_asignada into v_rol, v_bodega from public.perfiles p where p.id = auth.uid();
  select v.* into v_vale from public.vales_bodega v where v.id = p_vale_id for update;
  if not found or coalesce(v_rol, '') not in ('admin', 'analista', 'bodega')
    or (v_rol <> 'admin' and public.bodega_codigo_gestion_vale(v_bodega) <> public.bodega_codigo_gestion_vale(v_vale.bodega)) then
    raise exception using errcode = '42501', message = 'No tienes permiso para entregar este vale.';
  end if;
  if v_vale.tipo_ingreso <> 'pedido_app' then raise exception 'Solo se pueden entregar pedidos.'; end if;
  if v_vale.estado_bodega = 'entregado' then
    return jsonb_build_object('ok', true, 'ya_entregado', true, 'estado_bodega', v_vale.estado_bodega,
      'fecha_entrega_bodega', v_vale.fecha_entrega_bodega, 'entregado_por', v_vale.entregado_por);
  end if;
  if v_vale.estado_bodega <> 'pendiente' then raise exception 'El vale no está aprobado o ya fue cerrado.'; end if;

  select i.id into v_inventario from public.bodega_inventarios i
  where public.bodega_codigo_gestion_vale(i.bodega) = public.bodega_codigo_gestion_vale(v_vale.bodega)
  order by i.fecha desc, i.creado_en desc, i.id desc limit 1 for share;
  if v_inventario is null or v_inventario is distinct from p_inventario_id then
    raise exception 'El inventario no corresponde a la bodega o cambió. Actualiza antes de entregar.';
  end if;
  if jsonb_typeof(p_items_esperados) is distinct from 'array' or jsonb_typeof(p_confirmaciones) is distinct from 'array' then
    raise exception 'Detalle de entrega inválido.';
  end if;
  if jsonb_array_length(p_items_esperados) not between 1 and 500 or jsonb_array_length(p_confirmaciones) > 500 then
    raise exception 'El vale debe tener entre 1 y 500 líneas.';
  end if;
  if p_sin_escaneo is true and p_descontar_todo is true then
    raise exception 'Selecciona solo un modo de entrega.';
  end if;
  if p_sin_escaneo is true and jsonb_array_length(p_confirmaciones) <> 0 then
    raise exception 'Si hay lecturas, selecciona descontar lo escaneado o descontar todo el vale.';
  elsif p_sin_escaneo is not true and jsonb_array_length(p_confirmaciones) = 0 then
    raise exception 'Confirma al menos una lectura o elige explícitamente entregar sin escaneo.';
  end if;
  -- Una versión anterior de la app puede enviar el campo manual; solo se admite si es cero.
  if exists (
    select 1 from jsonb_to_recordset(p_confirmaciones) as c(manual numeric) where coalesce(c.manual, 0) <> 0
  ) then
    raise exception 'La entrega solo admite cantidades escaneadas. Recarga la app y vuelve a escanear.';
  end if;

  perform i.id from public.vales_bodega_items i where i.vale_id = p_vale_id order by i.id for update;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.id), '[]'::jsonb) into v_esperado
  from (
    select i.id, i.cantidad, coalesce(i.material_vale, '') as material_vale,
      coalesce(i.material_balance, '') as material_balance
    from public.vales_bodega_items i where i.vale_id = p_vale_id
  ) x;
  if v_esperado is distinct from (
    select coalesce(jsonb_agg(to_jsonb(x) order by x.id), '[]'::jsonb)
    from jsonb_to_recordset(p_items_esperados) as x(id uuid, cantidad numeric, material_vale text, material_balance text)
  ) then
    raise exception 'PEDIDO_MODIFICADO: revisa el detalle actualizado antes de entregar.';
  end if;

  if p_sin_escaneo is true then
    select jsonb_agg(jsonb_build_object('id', x.id, 'cantidad', x.cantidad) order by x.id)
    into v_cantidades from jsonb_to_recordset(v_esperado) as x(id uuid, cantidad numeric);
  else
    select jsonb_agg(jsonb_build_object('id', x.id, 'cantidad', x.escaneado) order by x.id)
    into v_cantidades from jsonb_to_recordset(p_confirmaciones) as x(id uuid, escaneado numeric);
  end if;

  if exists (
    select 1 from jsonb_to_recordset(v_cantidades) as c(id uuid, cantidad numeric)
    left join public.vales_bodega_items i on i.id = c.id and i.vale_id = p_vale_id
    where i.id is null or i.cantidad is null or c.cantidad is null
      or c.cantidad::text in ('NaN', 'Infinity', '-Infinity')
      or c.cantidad <= 0 or c.cantidad > i.cantidad
  ) or exists (
    select 1 from jsonb_to_recordset(v_cantidades) as c(id uuid)
    group by c.id having count(*) <> 1
  ) then
    raise exception 'Las cantidades confirmadas no son válidas o superan lo que indica el vale. Ajusta primero el pedido.';
  end if;

  v_auditoria := p_confirmaciones;
  if p_descontar_todo is true then
    if exists (
      select 1 from jsonb_to_recordset(v_esperado) as x(cantidad numeric)
      where x.cantidad is null or x.cantidad <= 0 or x.cantidad::text in ('NaN', 'Infinity', '-Infinity')
    ) then
      raise exception 'Hay cantidades inválidas en el vale. Ajústalas antes de descontar todo.';
    end if;
    select jsonb_agg(jsonb_build_object('id', i.id, 'cantidad', i.cantidad, 'escaneado', coalesce(c.cantidad, 0)) order by i.id)
    into v_auditoria
    from jsonb_to_recordset(v_esperado) as i(id uuid, cantidad numeric)
    left join jsonb_to_recordset(v_cantidades) as c(id uuid, cantidad numeric) on c.id = i.id;
    v_cantidades := v_auditoria;
    v_modo := 'vale_completo';
  elsif p_sin_escaneo is true then
    v_auditoria := v_cantidades;
    v_modo := 'sin_escaneo';
  end if;

  if exists (
    select 1 from jsonb_to_recordset(v_cantidades) as c(id uuid)
    join public.vales_bodega_items v on v.id = c.id and v.vale_id = p_vale_id
    cross join lateral (select upper(regexp_replace(coalesce(v.material_vale, ''), '[^A-Za-z0-9]', '', 'g')) as codigo) k
    where k.codigo in ('', 'SINCODIGO', 'NA', 'NOCATALOGADO') or (
      select count(*) from public.bodega_inventario_items i
      where i.inventario_id = v_inventario
        and upper(regexp_replace(coalesce(i.codigo_bodega, ''), '[^A-Za-z0-9]', '', 'g')) = k.codigo
    ) <> 1
  ) then
    raise exception 'Algún material no tiene un código interno único en el inventario. Corrígelo antes de entregar.';
  end if;

  select jsonb_agg(jsonb_build_object('inventario_item_id', x.inventario_item_id, 'vale_item_ids', x.ids))
  into v_actualizaciones from (
    select i.id as inventario_item_id, jsonb_agg(v.id order by v.id) as ids
    from jsonb_to_recordset(v_cantidades) as c(id uuid)
    join public.vales_bodega_items v on v.id = c.id
    join public.bodega_inventario_items i on i.inventario_id = v_inventario
      and upper(regexp_replace(coalesce(i.codigo_bodega, ''), '[^A-Za-z0-9]', '', 'g'))
        = upper(regexp_replace(coalesce(v.material_vale, ''), '[^A-Za-z0-9]', '', 'g'))
    group by i.id
  ) x;

  delete from public.vales_bodega_items i where i.vale_id = p_vale_id
    and not exists (select 1 from jsonb_to_recordset(v_cantidades) as c(id uuid) where c.id = i.id);
  update public.vales_bodega_items i set cantidad = c.cantidad
    from jsonb_to_recordset(v_cantidades) as c(id uuid, cantidad numeric)
    where i.vale_id = p_vale_id and i.id = c.id;

  select jsonb_agg(to_jsonb(x) order by x.id) into v_detalle
  from (
    select i.id, i.cantidad, i.material_vale, i.material_balance
    from public.vales_bodega_items i where i.vale_id = p_vale_id
  ) x;
  -- Reutiliza el descuento seguro y el registro exacto para devoluciones/anulaciones/correcciones.
  -- Si falla el stock o cualquier validación, se revierten también los cambios al detalle.
  v_resultado := public.entregar_pedido_bodega(p_vale_id, v_inventario, v_actualizaciones, v_detalle);
  if not coalesce(v_resultado @> '{"ok":true,"ya_entregado":false}', false) then
    raise exception 'No se pudo confirmar la entrega. No se aplicaron cambios.';
  end if;
  insert into public.confirmaciones_entrega_vale (vale_id, confirmado_por, detalle_solicitado, detalle_confirmado, modo_entrega)
  values (p_vale_id, auth.uid(), v_esperado, v_auditoria, v_modo);
  return v_resultado || jsonb_build_object('items', v_detalle);
end;
$$;

-- Las sesiones de la app ya no pueden cerrar por la vía antigua sin confirmaciones.
revoke all on function public.entregar_pedido_bodega(uuid, uuid, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.entregar_vale_cantidades_confirmadas(uuid, uuid, jsonb, jsonb, boolean, boolean),
  public.ajustar_cantidades_vale_pendiente(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.entregar_vale_cantidades_confirmadas(uuid, uuid, jsonb, jsonb, boolean, boolean),
  public.ajustar_cantidades_vale_pendiente(uuid, jsonb, jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
