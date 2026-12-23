import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const { PGlite } = await import(pathToFileURL(resolve(process.argv[2], 'dist/index.js')).href)
const db = new PGlite()
await db.exec(`
  create role authenticated; create role anon;
  create schema auth;
  create function auth.uid() returns text language sql as $$ select current_setting('app.usuario', true) $$;
  create table perfiles (id text, rol text, planta_asignada text);
  create table modulos (id bigint primary key, serie text, planta text, fecha_ingreso timestamptz);
  create table historial_modulos (serie text, fecha_ingreso timestamptz, fecha_salida timestamptz);
  create table vales_bodega (id bigint, serie text, numero_vale int, fecha date, created_at timestamptz,
    tipo_ingreso text, estado_bodega text, observacion text, solicitante_id text);
  create table vales_bodega_items (id bigint, vale_id bigint, material_vale text, material_balance text, cantidad numeric);
  insert into perfiles values ('e1','electrico','planta bayona'), ('e2','electrico','planta montaña'), ('v1','visor','planta bayona');
  insert into modulos values (11,'201115790','planta bayona','2026-12-14 15:00Z'),
    (12,'121212','planta montaña','2026-12-14 15:00Z'),
    (13,'551122','planta bayona','2026-12-14 15:00Z'),
    (14,'551133','planta bayona','2026-12-14 15:00Z');
  insert into historial_modulos values
    ('551122','2026-10-01 15:00Z','2026-10-28 15:00Z'),
    ('0551122','2026-11-01 15:00Z','2026-12-01 15:00Z'),
    ('551133','2026-10-01 15:00Z',null);
  insert into vales_bodega values
    (1,'201115790',1,'2026-12-14','2026-12-14 16:00Z','pedido_app','entregado',null,'e1'),
    (2,'0201115790',2,'2026-12-14','2026-12-14 17:00Z','pedido_app','pendiente','Revision: solicitado','otro'),
    (3,'201115790',3,'2026-12-14','2026-12-14 14:59Z','pedido_app','entregado',null,'otro'),
    (4,'9201115790',4,'2026-12-14','2026-12-14 18:00Z','pedido_app','entregado',null,'otro'),
    (5,'201115790',5,'2026-12-14','2026-12-14 18:00Z','devolucion_app','entregado',null,'otro'),
    (6,'0201115790',6,'2026-12-07','2026-12-07 15:00Z','pedido_app','entregado',null,'otro'),
    (7,'201115790',7,'2026-12-07','2026-12-07 14:59Z','pedido_app','entregado',null,'otro'),
    (8,'551122',8,'2026-12-04','2026-12-04 15:00Z','pedido_app','entregado',null,'otro'),
    (9,'551122',9,'2026-12-01','2026-12-01 14:59Z','pedido_app','entregado',null,'otro'),
    (10,'551122',10,'2026-12-14','2026-12-14 16:00Z','pedido_app','pendiente',null,'e1'),
    (11,'551133',11,'2026-12-13','2026-12-13 15:00Z','pedido_app','entregado',null,'otro');
  insert into vales_bodega_items values (1,1,'CAB','Cable',4), (2,2,'ENCH','Enchufe',2);
`)
await db.exec(await readFile(new URL('../supabase_material_solicitado_por_modulo.sql', import.meta.url), 'utf8'))
async function usuario(id) {
  await db.exec('reset role')
  await db.query("select set_config('app.usuario',$1,false)", [id])
  await db.exec('set role authenticated')
}
const consultar = async (modulo) => (await db.query(
  'select consultar_material_solicitado_por_modulo($1) as pedidos', [modulo],
)).rows[0].pedidos
await usuario('e1')
const pedidos = await consultar('11')
assert.deepEqual(pedidos.map((p) => [p.id, p.anterior_al_ingreso]), [[2, false], [1, false], [3, true], [6, true]])
assert.deepEqual(pedidos.slice(0, 2).map((p) => [p.estado_bodega, p.items[0].cantidad]), [['solicitado', 2], ['entregado', 4]])
assert.ok(pedidos.every((p) => !('solicitante_id' in p) && !('observacion' in p)))
assert.deepEqual((await consultar('13')).map((p) => [p.id, p.anterior_al_ingreso]), [[10, false], [8, true]])
assert.deepEqual(await consultar('14'), [], 'Si hubo un ingreso previo sin salida, no se adjuntan vales anteriores por aproximación')
await assert.rejects(consultar('12'), /no está disponible/)
await assert.rejects(db.query('select * from vales_bodega'), /permission denied/)
await usuario('e2')
await assert.rejects(consultar('11'), /no está disponible/)
await usuario('v1')
await assert.rejects(consultar('11'), /Solo el rol Eléctrico/)
await db.close()
console.log('Última salida, ventana de siete días, series equivalentes y permisos verificados.')
