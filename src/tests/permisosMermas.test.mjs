// Pasar como argumento la ruta al directorio de PGlite instalado fuera del proyecto.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { tienePermiso } from '../utils/permisos.js'

const autorizados = ['admin', 'analista', 'bodega', 'operador', 'visor']
const roles = [...autorizados, 'electrico', 'supervisor']
for (const rol of roles) assert.equal(tienePermiso(rol, 'consultarMermasBodega'), autorizados.includes(rol), rol)
for (const rol of ['operador', 'visor']) assert.equal(tienePermiso(rol, 'exportarInventarioBodega'), false)

const { PGlite } = await import(pathToFileURL(resolve(process.argv[2], 'dist/index.js')).href)
const db = new PGlite()
await db.exec(`
  create role authenticated;
  create schema auth;
  create function auth.uid() returns text language sql as
    $$ select current_setting('request.jwt.claim.sub', true) $$;
  create table perfiles (id text primary key, rol text, bodega_asignada text);
  create table bodega_mermas (bodega text);
  alter table bodega_mermas enable row level security;
  grant select on perfiles, bodega_mermas to authenticated;
  insert into bodega_mermas values ('bayona'), ('montaña');
`)
for (const rol of roles) {
  await db.query('insert into perfiles values ($1,$1,$2)', [rol, rol === 'visor' ? 'Bodega Montaña' : 'bayona'])
}
await db.exec(await readFile(new URL('../supabase_permisos_consulta_mermas.sql', import.meta.url), 'utf8'))
for (const rol of roles) {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [rol])
  await db.exec('set role authenticated')
  const { rows } = await db.query('select bodega from bodega_mermas order by bodega')
  const esperadas = rol === 'admin' ? ['bayona', 'montaña']
    : rol === 'visor' ? ['montaña'] : autorizados.includes(rol) ? ['bayona'] : []
  assert.deepEqual(rows.map(({ bodega }) => bodega), esperadas, rol)
  await assert.rejects(db.exec("insert into bodega_mermas values ('bayona')"), /permission denied/)
  await db.exec('reset role')
}
await db.close()
console.log('Permisos de consulta y aislamiento entre bodegas verificados.')
