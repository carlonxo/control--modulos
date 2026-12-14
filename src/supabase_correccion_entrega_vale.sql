-- Ejecutar después de supabase_devoluciones_vinculadas_anulaciones.sql.
begin;

create table if not exists public.correcciones_entrega_vale (
  id uuid primary key default gen_random_uuid(),
  vale_id uuid not null references public.vales_bodega(id) on delete restrict,
  inventario_id uuid not null,
  corregido_por uuid not null,
  responsable text not null,
  corregido_en timestamptz not null default clock_timestamp(),
  items_anteriores jsonb not null,
  items_nuevos jsonb not null,
  movimientos jsonb not null
);
create index if not exists correcciones_entrega_vale_historial
  on public.correcciones_entrega_vale (vale_id, corregido_en desc);
alter table public.correcciones_entrega_vale enable row level security;
revoke all on public.correcciones_entrega_vale from public, anon, authenticated;

create or replace function public.corregir_entrega_vale(p_vale_id uuid, p_items_esperados jsonb, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_pedido public.vales_bodega%rowtype;
  v_descuento public.descuentos_entrega_vale%rowtype;
  v_responsable text;
  v_inventario uuid;
  v_antes jsonb;
  v_firma jsonb;
  v_despues jsonb;
  v_nuevos_descuentos jsonb;
  v_insertados jsonb;
  v_movimientos jsonb := '[]'::jsonb;
  v_ajuste record;
begin
  select coalesce(p.nombre, auth.uid()::text) into v_responsable
  from public.perfiles p where p.id = auth.uid() and p.rol = 'admin';
  if not found then
    raise exception using errcode = '42501', message = 'Solo admin puede corregir una entrega.';
  end if;

  select * into v_pedido from public.vales_bodega where id = p_vale_id for update;
  if not found or v_pedido.tipo_ingreso <> 'pedido_app' or v_pedido.estado_bodega <> 'entregado'
     or not v_pedido.entrega_registrada or v_pedido.tiene_devoluciones_vinculadas
     or exists (select 1 from public.vales_bodega where vale_origen_id = p_vale_id)
     or exists (select 1 from public.anulaciones_entrega_vale where vale_id = p_vale_id and estado = 'pendiente') then
    raise exception 'La entrega no se puede corregir: verifica su estado, descuento registrado, devoluciones y anulaciones.';
  end if;

  select * into v_descuento from public.descuentos_entrega_vale where vale_id = p_vale_id for update;
  if not found then raise exception 'No hay registro exacto del descuento original. No se modificó el stock.'; end if;
  select i.id into v_inventario from public.bodega_inventarios i
  where public.bodega_codigo_gestion_vale(i.bodega) = public.bodega_codigo_gestion_vale(v_pedido.bodega)
  order by i.fecha desc, i.creado_en desc, i.id desc limit 1 for share;
  if v_inventario is distinct from v_descuento.inventario_id then
    raise exception 'El inventario cambió desde la entrega. No se puede corregir automáticamente.';
  end if;

  if jsonb_typeof(p_items_esperados) is distinct from 'array' or jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Detalle de entrega inválido.';
  end if;
  if jsonb_array_length(p_items) not between 1 and 500 or jsonb_array_length(p_items_esperados) > 500 then
    raise exception 'El vale debe contener entre 1 y 500 materiales.';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'codigo', i.material_vale, 'material', i.material_balance,
                                             'cantidad', i.cantidad) order by i.id), '[]'::jsonb)
  into v_antes from public.vales_bodega_items i where i.vale_id = p_vale_id;
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'cantidad', x.cantidad) order by x.id), '[]'::jsonb)
  into v_firma from jsonb_to_recordset(v_antes) as x(id uuid, cantidad numeric);
  if v_firma is distinct from (
    select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'cantidad', x.cantidad) order by x.id), '[]'::jsonb)
    from jsonb_to_recordset(p_items_esperados) as x(id uuid, cantidad numeric)
  ) then
    raise exception 'Otro usuario cambió el vale. Ciérralo y vuelve a abrirlo antes de corregir.';
  end if;

  if exists (select 1 from jsonb_to_recordset(p_items) as x(codigo text, cantidad numeric)
    where nullif(btrim(x.codigo), '') is null or x.cantidad is null
      or x.cantidad <= 0 or x.cantidad::text in ('NaN', 'Infinity', '-Infinity')) then
    raise exception 'Todos los materiales deben tener un código y una cantidad mayor a cero.';
  end if;

  -- Solo se corrigen automáticamente los vales cuyo detalle completo coincide con el descuento real.
  -- Validar el código inequívocamente evita atribuir un descuento a otro artículo.
  if exists (
    with anterior as (
      select upper(btrim(x.codigo)) as codigo, sum(x.cantidad) as cantidad
      from jsonb_to_recordset(v_antes) as x(codigo text, cantidad numeric)
      group by upper(btrim(x.codigo))
    ), original as (
      select upper(btrim(i.codigo_bodega)) as codigo, sum(d.cantidad) as cantidad, count(i.id) as coincidencias
      from jsonb_to_recordset(v_descuento.descuentos) as d(inventario_item_id uuid, cantidad numeric)
      left join public.bodega_inventario_items i on i.id = d.inventario_item_id and i.inventario_id = v_inventario
      group by upper(btrim(i.codigo_bodega))
    )
    select 1 from anterior a full join original d on d.codigo = a.codigo
    where d.coincidencias is distinct from 1::bigint or a.cantidad is distinct from d.cantidad
  ) then
    raise exception 'Hay materiales sin un descuento de inventario verificable. No se realizó la corrección.';
  end if;

  if exists (
    select 1 from jsonb_to_recordset(p_items) as x(codigo text)
    where (select count(*) from public.bodega_inventario_items i
           where i.inventario_id = v_inventario and upper(btrim(i.codigo_bodega)) = upper(btrim(x.codigo))) <> 1
  ) then
    raise exception 'Algún código no existe o está duplicado en el inventario. Selecciona los materiales desde el catálogo.';
  end if;
  select jsonb_agg(jsonb_build_object('inventario_item_id', t.id, 'codigo', t.codigo, 'material', t.descripcion, 'cantidad', t.cantidad)
                   order by t.id),
         jsonb_agg(jsonb_build_object('inventario_item_id', t.id, 'cantidad', t.cantidad) order by t.id)
  into v_despues, v_nuevos_descuentos
  from (
    select i.id, i.codigo_bodega as codigo, i.descripcion, sum(x.cantidad) as cantidad
    from jsonb_to_recordset(p_items) as x(codigo text, cantidad numeric)
    join public.bodega_inventario_items i on i.inventario_id = v_inventario and upper(btrim(i.codigo_bodega)) = upper(btrim(x.codigo))
    group by i.id, i.codigo_bodega, i.descripcion
  ) t;
  if v_nuevos_descuentos = v_descuento.descuentos then
    raise exception 'No hay cambios de materiales ni cantidades para guardar.';
  end if;

  for v_ajuste in
    select coalesce(n.inventario_item_id, a.inventario_item_id) as item_id,
           coalesce(n.cantidad, 0) - coalesce(a.cantidad, 0) as delta
    from jsonb_to_recordset(v_descuento.descuentos) as a(inventario_item_id uuid, cantidad numeric)
    full join jsonb_to_recordset(v_nuevos_descuentos) as n(inventario_item_id uuid, cantidad numeric)
      using (inventario_item_id)
    where coalesce(n.cantidad, 0) <> coalesce(a.cantidad, 0)
    order by 1
  loop
    update public.bodega_inventario_items i
      set salidas = coalesce(i.salidas, 0) + v_ajuste.delta,
          saldo_final = coalesce(i.saldo_final, 0) - v_ajuste.delta
    where i.id = v_ajuste.item_id and i.inventario_id = v_inventario
      and coalesce(i.salidas, 0) + v_ajuste.delta >= 0
      and (v_ajuste.delta < 0 or coalesce(i.saldo_final, 0) >= v_ajuste.delta);
    if not found then
      raise exception 'Stock insuficiente o descuento irreconciliable. No se guardó ningún cambio.';
    end if;
    v_movimientos := v_movimientos || jsonb_build_array(jsonb_build_object(
      'inventario_item_id', v_ajuste.item_id, 'delta_salidas', v_ajuste.delta));
  end loop;

  -- No hay devoluciones asociadas; el antes queda preservado en el historial de correcciones.
  delete from public.vales_bodega_items where vale_id = p_vale_id;
  with guardados as (
    insert into public.vales_bodega_items
      (vale_id, fecha, serie, solicitante_id, solicitante_nombre, tipo_ingreso, material_vale, material_balance, cantidad)
    select v_pedido.id, v_pedido.fecha, v_pedido.serie, v_pedido.solicitante_id, v_pedido.solicitante_nombre,
           v_pedido.tipo_ingreso, x.codigo, coalesce(nullif(x.material, ''), x.codigo), x.cantidad
    from jsonb_to_recordset(v_despues) as x(codigo text, material text, cantidad numeric)
    returning id, vale_id, fecha, serie, solicitante_id, solicitante_nombre, tipo_ingreso, material_vale, material_balance, cantidad
  )
  select jsonb_agg(to_jsonb(g) order by g.material_vale, g.id) into v_insertados from guardados g;

  update public.descuentos_entrega_vale set descuentos = v_nuevos_descuentos where vale_id = p_vale_id;
  insert into public.correcciones_entrega_vale
    (vale_id, inventario_id, corregido_por, responsable, items_anteriores, items_nuevos, movimientos)
  values (p_vale_id, v_inventario, auth.uid(), v_responsable, v_antes, v_despues, v_movimientos);

  return jsonb_build_object('items', v_insertados, 'fecha_entrega', v_pedido.fecha_entrega_bodega);
end;
$$;

create or replace function public.listar_correcciones_entrega_vale(p_vale_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.perfiles p where p.id = auth.uid() and p.rol = 'admin') then
    raise exception using errcode = '42501', message = 'Solo admin puede consultar correcciones de entrega.';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', c.id, 'responsable', c.responsable, 'fecha', c.corregido_en,
      'antes', c.items_anteriores, 'despues', c.items_nuevos) order by c.corregido_en desc)
    from public.correcciones_entrega_vale c where c.vale_id = p_vale_id
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.corregir_entrega_vale(uuid, jsonb, jsonb), public.listar_correcciones_entrega_vale(uuid)
  from public, anon, authenticated;
grant execute on function public.corregir_entrega_vale(uuid, jsonb, jsonb), public.listar_correcciones_entrega_vale(uuid)
  to authenticated;
notify pgrst, 'reload schema';

commit;
