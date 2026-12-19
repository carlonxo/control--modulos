-- Para instalaciones donde bodega_mermas ya existe. Solo amplía la lectura.
begin;

drop policy if exists bodega_mermas_select_roles on public.bodega_mermas;
create policy bodega_mermas_select_roles
on public.bodega_mermas
for select
to authenticated
using (
  exists (
    select 1
    from public.perfiles perfil
    where perfil.id = auth.uid()
      and (
        lower(btrim(coalesce(perfil.rol, ''))) = 'admin'
        or (
          lower(btrim(coalesce(perfil.rol, ''))) in ('bodega', 'analista', 'operador', 'visor')
          and replace(
            regexp_replace(lower(btrim(coalesce(perfil.bodega_asignada, ''))), '^bodega[[:space:]]+', ''),
            'montana',
            'montaña'
          ) = bodega_mermas.bodega
        )
      )
  )
);

commit;
