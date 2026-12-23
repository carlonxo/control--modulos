-- Habilita la consulta de materiales por módulo sin conceder lectura general de vales.
begin;

create or replace function public.clave_serie_material_solicitado(p_serie text)
returns text language sql immutable set search_path = '' as $$
  select case
    when btrim(coalesce(p_serie, '')) ~ '^[0-9]+$' then coalesce(nullif(ltrim(btrim(p_serie), '0'), ''), '0')
    else lower(btrim(coalesce(p_serie, '')))
  end;
$$;

create or replace function public.consultar_material_solicitado_por_modulo(p_modulo_id text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_id public.modulos.id%type;
  v_modulo public.modulos%rowtype;
  v_planta text;
  v_serie text;
  v_ingreso timestamptz;
  v_ultima_salida timestamptz;
  v_hay_historial_previo boolean;
  v_desde timestamptz;
begin
  select coalesce(nullif(lower(btrim(p.planta_asignada)), ''), 'planta bayona') into v_planta
  from public.perfiles p where p.id = auth.uid() and p.rol = 'electrico';
  if not found then raise exception using errcode = '42501', message = 'Solo el rol Eléctrico puede consultar esta vista.'; end if;

  v_id := p_modulo_id;
  select * into v_modulo from public.modulos m where m.id = v_id
    and replace(regexp_replace(lower(btrim(m.planta)), '^planta\s+', ''), 'montana', 'montaña')
      = replace(regexp_replace(v_planta, '^planta\s+', ''), 'montana', 'montaña');
  if not found then
    raise exception using errcode = '42501', message = 'El módulo no está disponible en tu planta.';
  end if;
  v_serie := public.clave_serie_material_solicitado(v_modulo.serie);
  if v_serie in ('', 'sin serie', 's/serie', 's/n') then return '[]'::jsonb; end if;
  if v_modulo.fecha_ingreso is null then raise exception 'El módulo no tiene fecha de ingreso registrada.'; end if;
  v_ingreso := case when pg_typeof(v_modulo.fecha_ingreso) = 'timestamp with time zone'::regtype
    then v_modulo.fecha_ingreso::timestamptz
    else v_modulo.fecha_ingreso::timestamp at time zone 'America/Santiago'
  end;

  -- Los vales se vinculan por serie. No atribuirlos a un módulo si hay dos activos con la misma clave.
  if exists (select 1 from public.modulos m where m.id <> v_modulo.id
    and public.clave_serie_material_solicitado(m.serie) = v_serie) then
    raise exception 'Hay más de un módulo activo con esta serie. No es posible asociar los pedidos con seguridad.';
  end if;

  select max(f.salida) filter (where f.salida <= v_ingreso), count(*) > 0
  into v_ultima_salida, v_hay_historial_previo
  from public.historial_modulos h
  cross join lateral (
    select case when pg_typeof(h.fecha_salida) = 'timestamp with time zone'::regtype
      then h.fecha_salida::timestamptz else h.fecha_salida::timestamp at time zone 'America/Santiago' end as salida,
      case when pg_typeof(h.fecha_ingreso) = 'timestamp with time zone'::regtype
      then h.fecha_ingreso::timestamptz else h.fecha_ingreso::timestamp at time zone 'America/Santiago' end as ingreso
  ) f
  where public.clave_serie_material_solicitado(h.serie) = v_serie
    and (f.salida <= v_ingreso or f.ingreso < v_ingreso or (f.salida is null and f.ingreso is null));

  v_desde := case
    when v_ultima_salida is not null then v_ultima_salida
    -- Si consta un ingreso anterior pero no su salida, no adjuntar pedidos previos por aproximación.
    when v_hay_historial_previo then v_ingreso
    else ((v_ingreso at time zone 'America/Santiago') - interval '7 days') at time zone 'America/Santiago'
  end;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', v.id, 'numero_vale', to_jsonb(v)->>'numero_vale', 'fecha', v.fecha,
      'anterior_al_ingreso', pedido.fecha_solicitud < v_ingreso,
      'estado_bodega', case
        when v.estado_bodega not in ('entregado', 'denegado', 'anulado')
          and lower(coalesce(v.observacion, '')) ~ '(^|\|)\s*revision\s*:\s*solicitado' then 'solicitado'
        else v.estado_bodega end,
      'items', coalesce((
        select jsonb_agg(jsonb_build_object('id', i.id, 'material_vale', i.material_vale,
          'material_balance', i.material_balance, 'cantidad', i.cantidad) order by i.material_balance, i.id)
        from public.vales_bodega_items i where i.vale_id = v.id
      ), '[]'::jsonb)
    ) order by v.fecha desc, v.created_at desc, v.id desc)
    from public.vales_bodega v
    cross join lateral (
      select coalesce(v.created_at, v.fecha::timestamp at time zone 'America/Santiago') as fecha_solicitud
    ) pedido
    where v.tipo_ingreso = 'pedido_app'
      and public.clave_serie_material_solicitado(v.serie) = v_serie
      and pedido.fecha_solicitud >= v_desde
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.clave_serie_material_solicitado(text), public.consultar_material_solicitado_por_modulo(text)
  from public, anon, authenticated;
grant execute on function public.consultar_material_solicitado_por_modulo(text) to authenticated;
notify pgrst, 'reload schema';
commit;
