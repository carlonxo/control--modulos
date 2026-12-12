-- Aplicar una vez después de entrega, recepción y correlativos de vales.
begin;

alter table public.vales_bodega
  add column vale_origen_id uuid references public.vales_bodega(id) on delete restrict,
  add column entrega_registrada boolean not null default false,
  add column tiene_devoluciones_vinculadas boolean not null default false;
alter table public.vales_bodega_items
  add column item_origen_id uuid references public.vales_bodega_items(id) on delete restrict;
create index on public.vales_bodega (vale_origen_id);
create index on public.vales_bodega_items (item_origen_id);

alter table public.vales_bodega drop constraint if exists vales_bodega_estado_valido;
alter table public.vales_bodega add constraint vales_bodega_estado_valido
  check (estado_bodega in ('solicitado','pendiente','entregado','denegado','anulado')) not valid;

create table public.descuentos_entrega_vale (
  vale_id uuid primary key references public.vales_bodega(id) on delete restrict,
  inventario_id uuid not null,
  descuentos jsonb not null
);

create table public.anulaciones_entrega_vale (
  id uuid primary key default gen_random_uuid(),
  vale_id uuid not null references public.vales_bodega(id) on delete restrict,
  estado text not null default 'pendiente' check (estado in ('pendiente','aprobada','rechazada')),
  motivo text not null,
  solicitada_por uuid not null,
  solicitante_nombre text not null,
  solicitada_en timestamptz not null default now(),
  resuelta_por uuid,
  responsable_nombre text,
  resuelta_en timestamptz,
  motivo_resolucion text
);
create unique index on public.anulaciones_entrega_vale (vale_id) where estado in ('pendiente','aprobada');
alter table public.descuentos_entrega_vale enable row level security;
alter table public.anulaciones_entrega_vale enable row level security;
revoke all on public.descuentos_entrega_vale, public.anulaciones_entrega_vale from public, anon, authenticated;

create function public.bodega_codigo_gestion_vale(p_bodega text)
returns text language sql immutable set search_path = '' as $$
  select replace(regexp_replace(lower(btrim(coalesce(p_bodega, ''))), '^bodega\s+', ''), 'montana', 'montaña');
$$;

-- Impide convertir un vale en devolución vinculada o alterar sus estados fuera del flujo RPC.
create function public.proteger_cabecera_gestion_vale()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user not in ('authenticated', 'anon') then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.vale_origen_id is not null or new.entrega_registrada or new.tiene_devoluciones_vinculadas or new.estado_bodega = 'anulado' then
      raise exception 'Usa el flujo de devolución o anulación del vale.';
    end if;
  elsif tg_op = 'DELETE' then
    if old.vale_origen_id is not null or old.entrega_registrada or old.tiene_devoluciones_vinculadas then
      raise exception 'El vale tiene movimientos asociados y no se puede eliminar.';
    end if;
    return old;
  elsif new.vale_origen_id is distinct from old.vale_origen_id
     or new.entrega_registrada is distinct from old.entrega_registrada
     or new.tiene_devoluciones_vinculadas is distinct from old.tiene_devoluciones_vinculadas
     or (new.estado_bodega = 'anulado' and old.estado_bodega is distinct from new.estado_bodega)
     or (
       (old.vale_origen_id is not null or old.entrega_registrada or old.tiene_devoluciones_vinculadas)
       and (new.estado_bodega, new.bodega, new.tipo_ingreso, new.solicitante_id)
         is distinct from (old.estado_bodega, old.bodega, old.tipo_ingreso, old.solicitante_id)
     ) then
    raise exception 'El estado de este vale solo puede cambiar mediante devolución o anulación.';
  end if;
  return new;
end;
$$;
create trigger proteger_cabecera_gestion_vale before insert or update or delete on public.vales_bodega
for each row execute function public.proteger_cabecera_gestion_vale();

create function public.proteger_detalle_gestion_vale()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_anterior uuid;
  v_nuevo uuid;
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op <> 'INSERT' then v_anterior := old.vale_id; end if;
    if tg_op <> 'DELETE' then
      v_nuevo := new.vale_id;
      if new.item_origen_id is not null then raise exception 'Usa el flujo de devolución vinculada.'; end if;
    end if;
    if exists (
      select 1 from public.vales_bodega v
      where v.id in (v_anterior, v_nuevo)
        and (v.vale_origen_id is not null or v.entrega_registrada or v.tiene_devoluciones_vinculadas)
      for update
    ) then
      raise exception 'El detalle de esta entrega está protegido. Registra una devolución o solicita anularla.';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
create trigger proteger_detalle_gestion_vale before insert or update or delete on public.vales_bodega_items
for each row execute function public.proteger_detalle_gestion_vale();

-- Conserva el descuento exacto incluso si algunos ítems no descontaron stock.
alter function public.entregar_pedido_bodega(uuid, uuid, jsonb, jsonb) rename to entregar_pedido_bodega_base;
revoke all on function public.entregar_pedido_bodega_base(uuid, uuid, jsonb, jsonb) from public, anon, authenticated;
create function public.entregar_pedido_bodega(p_vale_id uuid, p_inventario_id uuid, p_actualizaciones jsonb, p_items_esperados jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_resultado jsonb;
  v_bodega text;
  v_bodega_usuario text;
  v_rol text;
begin
  select v.bodega into v_bodega from public.vales_bodega v where v.id = p_vale_id for update;
  select p.rol, p.bodega_asignada into v_rol, v_bodega_usuario from public.perfiles p where p.id = auth.uid();
  if coalesce(v_rol, '') not in ('admin','analista','bodega')
     or (v_rol <> 'admin' and public.bodega_codigo_gestion_vale(v_bodega_usuario) <> public.bodega_codigo_gestion_vale(v_bodega))
     or not exists (
       select 1 from public.bodega_inventarios i where i.id = p_inventario_id
       and public.bodega_codigo_gestion_vale(i.bodega) = public.bodega_codigo_gestion_vale(v_bodega)
     ) then
    raise exception using errcode = '42501', message = 'La bodega del vale o del inventario no corresponde.';
  end if;
  v_resultado := public.entregar_pedido_bodega_base(p_vale_id, p_inventario_id, p_actualizaciones, p_items_esperados);
  if v_resultado @> '{"ok":true,"ya_entregado":false}'::jsonb then
    insert into public.descuentos_entrega_vale (vale_id, inventario_id, descuentos)
    select p_vale_id, p_inventario_id, coalesce(jsonb_agg(to_jsonb(d) order by d.inventario_item_id), '[]'::jsonb)
    from (
      select (a->>'inventario_item_id')::uuid as inventario_item_id, sum(i.cantidad) as cantidad
      from jsonb_array_elements(p_actualizaciones) a
      cross join lateral jsonb_array_elements_text(a->'vale_item_ids') x(id)
      join public.vales_bodega_items i on i.id = x.id::uuid and i.vale_id = p_vale_id
      group by (a->>'inventario_item_id')::uuid
    ) d;
    update public.vales_bodega set entrega_registrada = true where id = p_vale_id;
  end if;
  return v_resultado;
end;
$$;

create function public.solicitar_devolucion_vinculada(p_vale_id uuid, p_motivo text, p_items jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_pedido public.vales_bodega%rowtype;
  v_rol text;
  v_nombre text;
  v_devolucion uuid;
  v_cantidad numeric;
  v_reservado numeric;
  v_item public.vales_bodega_items%rowtype;
  v_fila jsonb;
  v_motivo text := btrim(coalesce(p_motivo, ''));
  v_fecha date := (now() at time zone 'America/Santiago')::date;
begin
  select p.rol, p.nombre into v_rol, v_nombre from public.perfiles p where p.id = auth.uid();
  select v.* into v_pedido from public.vales_bodega v where v.id = p_vale_id for update;
  if v_pedido.id is null or coalesce(v_rol, '') <> 'electrico' or v_pedido.solicitante_id is distinct from auth.uid()
     or v_pedido.tipo_ingreso <> 'pedido_app' then
    raise exception using errcode = '42501', message = 'Solo puedes devolver materiales de tus propios pedidos.';
  end if;
  if v_pedido.estado_bodega <> 'entregado' or exists (
    select 1 from public.anulaciones_entrega_vale a where a.vale_id = p_vale_id and a.estado = 'pendiente'
  ) then raise exception 'El pedido no está entregado o tiene una anulación pendiente.'; end if;
  if length(v_motivo) not between 3 and 500 or jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Ingresa el motivo y los materiales que devolverás.';
  end if;
  if jsonb_array_length(p_items) = 0 or exists (
    select 1 from jsonb_array_elements(p_items) i group by i->>'item_id' having count(*) > 1
  ) then raise exception 'Selecciona materiales sin repetir filas.'; end if;

  insert into public.vales_bodega (
    fecha, bodega, serie, archivo_nombre, usuario_nombre, solicitante_id, solicitante_nombre,
    tipo_ingreso, observacion, estado_bodega, vale_origen_id
  ) values (
    v_fecha, v_pedido.bodega, coalesce(v_pedido.serie,''), '', coalesce(v_nombre, 'Eléctrico'),
    auth.uid(), coalesce(v_nombre, v_pedido.solicitante_nombre, 'Eléctrico'), 'devolucion_app',
    'Devolución vinculada | Bodega: ' || v_pedido.bodega || ' | Vale original: '
      || coalesce(to_jsonb(v_pedido)->>'numero_vale', v_pedido.id::text) || ' | Motivo: ' || replace(v_motivo, '|', '/'),
    'pendiente', p_vale_id
  ) returning id into v_devolucion;

  for v_fila in select x.value from jsonb_array_elements(p_items) x loop
    v_cantidad := (v_fila->>'cantidad')::numeric;
    select i.* into v_item from public.vales_bodega_items i
      where i.id = (v_fila->>'item_id')::uuid and i.vale_id = p_vale_id for update;
    if not found then raise exception 'Uno de los materiales no pertenece al vale.'; end if;
    select coalesce(sum(i.cantidad),0) into v_reservado
    from public.vales_bodega_items i join public.vales_bodega v on v.id = i.vale_id
    where i.item_origen_id = v_item.id and v.vale_origen_id = p_vale_id and v.estado_bodega in ('pendiente','entregado');
    if v_cantidad is null or v_cantidad <= 0 or v_cantidad > v_item.cantidad - v_reservado then
      raise exception 'La cantidad supera lo disponible para devolver: %.', v_item.material_balance;
    end if;
    insert into public.vales_bodega_items (
      vale_id, fecha, serie, material_vale, material_balance, cantidad,
      solicitante_id, solicitante_nombre, tipo_ingreso, item_origen_id
    ) values (
      v_devolucion, v_fecha, coalesce(v_pedido.serie,''), v_item.material_vale, v_item.material_balance, v_cantidad,
      auth.uid(), coalesce(v_nombre, 'Eléctrico'), 'devolucion_app', v_item.id
    );
  end loop;
  update public.vales_bodega set tiene_devoluciones_vinculadas = true where id = p_vale_id;
  return v_devolucion;
end;
$$;

alter function public.recepcionar_devolucion_bodega(uuid, uuid, jsonb, jsonb) rename to recepcionar_devolucion_bodega_base;
revoke all on function public.recepcionar_devolucion_bodega_base(uuid, uuid, jsonb, jsonb) from public, anon, authenticated;
create function public.recepcionar_devolucion_bodega(p_vale_id uuid, p_inventario_id uuid, p_actualizaciones jsonb, p_items_esperados jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_origen uuid;
  v_pedido public.vales_bodega%rowtype;
  v_rol text;
  v_bodega text;
begin
  select v.vale_origen_id into v_origen from public.vales_bodega v where v.id = p_vale_id;
  if v_origen is not null then
    select v.* into v_pedido from public.vales_bodega v where v.id = v_origen for update;
    select p.rol, p.bodega_asignada into v_rol, v_bodega from public.perfiles p where p.id = auth.uid();
    if coalesce(v_rol, '') not in ('admin','analista','bodega')
       or (v_rol <> 'admin' and public.bodega_codigo_gestion_vale(v_bodega) <> public.bodega_codigo_gestion_vale(v_pedido.bodega))
       or not exists (
         select 1 from public.bodega_inventarios i where i.id = p_inventario_id
           and public.bodega_codigo_gestion_vale(i.bodega) = public.bodega_codigo_gestion_vale(v_pedido.bodega)
       ) then raise exception using errcode = '42501', message = 'La devolución debe recibirse en la bodega del pedido.'; end if;
    if v_pedido.estado_bodega <> 'entregado' then raise exception 'El pedido original ya no está entregado.'; end if;
  end if;
  return public.recepcionar_devolucion_bodega_base(p_vale_id, p_inventario_id, p_actualizaciones, p_items_esperados);
end;
$$;

create function public.solicitar_anulacion_entrega_vale(p_vale_id uuid, p_motivo text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_pedido public.vales_bodega%rowtype;
  v_rol text;
  v_nombre text;
  v_bodega text;
  v_id uuid;
begin
  select p.rol, p.nombre, p.bodega_asignada into v_rol, v_nombre, v_bodega from public.perfiles p where p.id = auth.uid();
  select v.* into v_pedido from public.vales_bodega v where v.id = p_vale_id for update;
  if v_pedido.id is null or coalesce(v_rol, '') not in ('analista','bodega')
     or public.bodega_codigo_gestion_vale(v_bodega) <> public.bodega_codigo_gestion_vale(v_pedido.bodega) then
    raise exception using errcode = '42501', message = 'Solo Bodega o Analista pueden solicitar anular entregas de su bodega.';
  end if;
  if v_pedido.tipo_ingreso <> 'pedido_app' or v_pedido.estado_bodega <> 'entregado'
     or v_pedido.tiene_devoluciones_vinculadas or not v_pedido.entrega_registrada then
    raise exception 'No se puede anular: el pedido no está entregado, tiene devoluciones o no existe registro exacto del descuento.';
  end if;
  if length(btrim(coalesce(p_motivo, ''))) not between 3 and 500 then raise exception 'Ingresa un motivo de 3 a 500 caracteres.'; end if;
  insert into public.anulaciones_entrega_vale (vale_id, motivo, solicitada_por, solicitante_nombre)
  values (p_vale_id, btrim(p_motivo), auth.uid(), coalesce(v_nombre, auth.uid()::text))
  returning id into v_id;
  return v_id;
end;
$$;

create function public.resolver_anulacion_entrega_vale(p_solicitud_id uuid, p_aprobar boolean, p_motivo text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_rol text;
  v_nombre text;
  v_pedido public.vales_bodega%rowtype;
  v_solicitud public.anulaciones_entrega_vale%rowtype;
  v_registro public.descuentos_entrega_vale%rowtype;
  v_item record;
  v_inventario_actual uuid;
begin
  select p.rol, p.nombre into v_rol, v_nombre from public.perfiles p where p.id = auth.uid();
  if coalesce(v_rol, '') <> 'admin' then
    raise exception using errcode = '42501', message = 'Solo un administrador puede resolver la anulación.';
  end if;
  select v.* into v_pedido from public.vales_bodega v join public.anulaciones_entrega_vale a on a.vale_id = v.id
    where a.id = p_solicitud_id for update of v;
  select a.* into v_solicitud from public.anulaciones_entrega_vale a where a.id = p_solicitud_id for update;
  if not found or v_solicitud.estado <> 'pendiente' or p_aprobar is null then raise exception 'La solicitud ya no está pendiente.'; end if;
  if length(btrim(coalesce(p_motivo,''))) not between 3 and 500 then raise exception 'Ingresa un motivo de 3 a 500 caracteres.'; end if;

  if p_aprobar then
    if v_pedido.estado_bodega <> 'entregado' or v_pedido.tiene_devoluciones_vinculadas then
      raise exception 'Ya no se puede anular este pedido.';
    end if;
    select d.* into v_registro from public.descuentos_entrega_vale d where d.vale_id = v_pedido.id;
    if not found then raise exception 'No hay registro del descuento original. No se modificó el stock.'; end if;
    select i.id into v_inventario_actual from public.bodega_inventarios i
    where public.bodega_codigo_gestion_vale(i.bodega) = public.bodega_codigo_gestion_vale(v_pedido.bodega)
    order by i.fecha desc, i.creado_en desc, i.id desc limit 1;
    if jsonb_array_length(v_registro.descuentos) > 0 and v_inventario_actual is distinct from v_registro.inventario_id then
      raise exception 'El inventario cambió desde la entrega. No se puede revertir automáticamente.';
    end if;

    for v_item in select * from jsonb_to_recordset(v_registro.descuentos) as x(inventario_item_id uuid, cantidad numeric)
      order by inventario_item_id loop
      update public.bodega_inventario_items i
      set salidas = coalesce(i.salidas,0) - v_item.cantidad,
          saldo_final = coalesce(i.saldo_final,0) + v_item.cantidad
      where i.id = v_item.inventario_item_id and i.inventario_id = v_registro.inventario_id
        and coalesce(i.salidas,0) >= v_item.cantidad;
      if not found then raise exception 'No se pudo reconciliar el descuento original. No se modificó el stock.'; end if;
    end loop;
    update public.vales_bodega set estado_bodega = 'anulado' where id = v_pedido.id;
  end if;

  update public.anulaciones_entrega_vale
  set estado = case when p_aprobar then 'aprobada' else 'rechazada' end,
      resuelta_por = auth.uid(), responsable_nombre = coalesce(v_nombre, auth.uid()::text),
      resuelta_en = clock_timestamp(), motivo_resolucion = btrim(p_motivo)
  where id = p_solicitud_id;
  return jsonb_build_object('vale_id', v_pedido.id, 'aprobada', p_aprobar, 'fecha_entrega', v_pedido.fecha_entrega_bodega);
end;
$$;

create function public.consultar_gestion_vale_bodega(p_vale_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_pedido public.vales_bodega%rowtype;
  v_rol text;
  v_bodega text;
begin
  select p.rol, p.bodega_asignada into v_rol, v_bodega from public.perfiles p where p.id = auth.uid();
  select v.* into v_pedido from public.vales_bodega v where v.id = p_vale_id;
  if v_pedido.id is null or v_pedido.tipo_ingreso <> 'pedido_app'
     or not (coalesce(v_rol, '') = 'admin'
       or (coalesce(v_rol, '') = 'electrico' and v_pedido.solicitante_id is not distinct from auth.uid())
       or (coalesce(v_rol, '') in ('analista','bodega')
         and public.bodega_codigo_gestion_vale(v_bodega) = public.bodega_codigo_gestion_vale(v_pedido.bodega))) then
    raise exception using errcode = '42501', message = 'No tienes permiso para consultar la gestión de este vale.';
  end if;
  return jsonb_build_object(
    'entrega_registrada', v_pedido.entrega_registrada,
    'estado_bodega', v_pedido.estado_bodega,
    'devoluciones', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id, 'numero_vale', to_jsonb(d)->>'numero_vale', 'fecha', d.fecha, 'estado', d.estado_bodega,
        'recibido_por', d.entregado_por, 'recibido_en', d.fecha_entrega_bodega
      ) order by d.created_at desc)
      from public.vales_bodega d where d.vale_origen_id = v_pedido.id
    ), '[]'::jsonb),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'item_id', i.id, 'codigo', i.material_vale, 'material', i.material_balance, 'entregado', i.cantidad,
        'recibido', coalesce(t.recibido,0), 'pendiente', coalesce(t.pendiente,0),
        'disponible', greatest(0, i.cantidad - coalesce(t.recibido,0) - coalesce(t.pendiente,0))
      ) order by i.material_balance,i.id)
      from public.vales_bodega_items i
      left join lateral (
        select sum(di.cantidad) filter (where dv.estado_bodega = 'entregado') as recibido,
          sum(di.cantidad) filter (where dv.estado_bodega = 'pendiente') as pendiente
        from public.vales_bodega_items di join public.vales_bodega dv on dv.id = di.vale_id
        where di.item_origen_id = i.id and dv.vale_origen_id = v_pedido.id
      ) t on true
      where i.vale_id = v_pedido.id
    ), '[]'::jsonb),
    'anulacion', (
      select to_jsonb(a) - 'solicitada_por' - 'resuelta_por' from public.anulaciones_entrega_vale a where a.vale_id = v_pedido.id
      order by a.solicitada_en desc, a.id desc limit 1
    )
  );
end;
$$;

create function public.listar_anulaciones_entrega_pendientes()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.perfiles p where p.id = auth.uid() and p.rol = 'admin') then
    raise exception using errcode = '42501', message = 'Solo un administrador puede revisar anulaciones.';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', a.id, 'vale_id', v.id, 'numero_vale', to_jsonb(v)->>'numero_vale', 'serie', v.serie,
      'bodega', v.bodega, 'motivo', a.motivo, 'solicitante', a.solicitante_nombre
    ) order by a.solicitada_en)
    from public.anulaciones_entrega_vale a join public.vales_bodega v on v.id = a.vale_id where a.estado = 'pendiente'
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.entregar_pedido_bodega(uuid, uuid, jsonb, jsonb),
  public.recepcionar_devolucion_bodega(uuid, uuid, jsonb, jsonb),
  public.solicitar_devolucion_vinculada(uuid, text, jsonb), public.solicitar_anulacion_entrega_vale(uuid, text),
  public.resolver_anulacion_entrega_vale(uuid, boolean, text), public.consultar_gestion_vale_bodega(uuid),
  public.listar_anulaciones_entrega_pendientes() from public, anon, authenticated;
grant execute on function public.entregar_pedido_bodega(uuid, uuid, jsonb, jsonb),
  public.recepcionar_devolucion_bodega(uuid, uuid, jsonb, jsonb),
  public.solicitar_devolucion_vinculada(uuid, text, jsonb), public.solicitar_anulacion_entrega_vale(uuid, text),
  public.resolver_anulacion_entrega_vale(uuid, boolean, text), public.consultar_gestion_vale_bodega(uuid),
  public.listar_anulaciones_entrega_pendientes() to authenticated;

notify pgrst, 'reload schema';
commit;
