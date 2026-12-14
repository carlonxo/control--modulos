// Ejecutar con la ruta al directorio de PGlite instalado fuera del proyecto.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const { PGlite } = await import(pathToFileURL(resolve(process.argv[2], 'dist/index.js')).href)
const db = new PGlite()
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const sql = async (consulta, valores = []) => (await db.query(consulta, valores)).rows
const escalar = async (consulta, valores = []) => Object.values((await sql(consulta, valores))[0])[0]
const json = JSON.stringify
const rol = async (n) => {
  await db.exec('reset role')
  await sql("select set_config('request.jwt.claim.sub', $1, false)", [id(n)])
  await db.exec('set role authenticated')
}

await db.exec(`
  create role authenticated; create role anon;
  create schema auth;
  create function auth.uid() returns uuid language sql as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create table public.perfiles (id uuid primary key, rol text, nombre text, bodega_asignada text);
  create table public.bodega_inventarios (id uuid primary key, bodega text, fecha date default current_date, creado_en timestamptz default now());
  create table public.bodega_inventario_items (id uuid primary key, inventario_id uuid, codigo_bodega text,
    descripcion text, entradas numeric default 0, salidas numeric default 0, saldo_final numeric);
  create table public.vales_bodega (
    id uuid primary key default gen_random_uuid(), fecha date default current_date, bodega text, serie text,
    archivo_nombre text, usuario_nombre text, solicitante_id uuid, solicitante_nombre text, tipo_ingreso text, observacion text,
    created_at timestamptz default now()
  );
  create table public.vales_bodega_items (
    id uuid primary key default gen_random_uuid(), vale_id uuid references public.vales_bodega(id), fecha date,
    serie text, material_vale text, material_balance text, cantidad numeric, solicitante_id uuid,
    solicitante_nombre text, tipo_ingreso text
  );
  grant select, insert, update, delete on public.vales_bodega, public.vales_bodega_items to authenticated;
  grant select on public.bodega_inventario_items to authenticated;
  insert into perfiles values
    ('${id(1)}','electrico','Eléctrico','bayona'), ('${id(2)}','bodega','Bodega','bayona'),
    ('${id(3)}','admin','Admin','bayona'), ('${id(4)}','electrico','Otro','bayona'),
    ('${id(5)}','analista','Analista','rental');
  insert into bodega_inventarios(id,bodega) values ('${id(10)}','bayona'), ('${id(11)}','rental');
  insert into bodega_inventario_items(id,inventario_id,codigo_bodega,descripcion,saldo_final)
    values ('${id(20)}','${id(10)}','CAB01','Cable',20), ('${id(21)}','${id(11)}','CAB01','Cable',20),
           ('${id(22)}','${id(10)}','BOR02','Borne',10);
  insert into vales_bodega(id,bodega,serie,solicitante_id,solicitante_nombre,tipo_ingreso)
  select id, 'bayona','SERIE', '${id(1)}', 'Eléctrico', 'pedido_app'
  from (values ('${id(30)}'::uuid), ('${id(31)}'::uuid), ('${id(32)}'::uuid)) pedidos(id);
  insert into vales_bodega_items(id,vale_id,material_vale,material_balance,cantidad) values
    ('${id(40)}','${id(30)}','CAB01','Cable',5),
    ('${id(41)}','${id(31)}','CAB01','Cable',4), ('${id(42)}','${id(31)}','SIN','No descontado',8),
    ('${id(43)}','${id(32)}','CAB01','Cable',2);
`)
for (const archivo of ['supabase_vales_bodega_entrega.sql', 'supabase_devoluciones_bodega_recepcion.sql', 'supabase_vales_bodega_correlativo.sql', 'supabase_devoluciones_vinculadas_anulaciones.sql', 'supabase_correccion_entrega_vale.sql']) {
  await db.exec(await readFile(new URL(`../${archivo}`, import.meta.url), 'utf8'))
}

const saldo = () => escalar('select saldo_final::int from bodega_inventario_items where id=$1', [id(20)])
const entregar = (n, lineas, cantidad, extra = []) => escalar(
  'select entregar_pedido_bodega($1,$2,$3,$4)',
  [id(n), id(10), json([{ inventario_item_id: id(20), vale_item_ids: [id(lineas)] }]),
    json([{ id: id(lineas), cantidad, material_vale: 'CAB01', material_balance: 'Cable' }, ...extra])],
)
const devolver = (n, linea, cantidad) => escalar('select solicitar_devolucion_vinculada($1,$2,$3)',
  [id(n), 'Material sin uso', json([{ item_id: id(linea), cantidad }])])
const anular = (n) => escalar('select solicitar_anulacion_entrega_vale($1,$2)', [id(n), 'El material nunca salió'])
const resolver = (solicitud, aprobar) => escalar('select resolver_anulacion_entrega_vale($1,$2,$3)', [solicitud, aprobar, 'Recepción verificada'])
const corregir = (vale, esperado, items) => escalar('select corregir_entrega_vale($1,$2,$3)', [id(vale), json(esperado), json(items)])
const historial = (vale) => escalar('select listar_correcciones_entrega_vale($1)', [id(vale)])
const saldoBorne = () => escalar('select saldo_final::int from bodega_inventario_items where id=$1', [id(22)])
const original32 = [{ id: id(43), cantidad: 2 }]

await rol(2)
await entregar(30, 40, 5)
await entregar(31, 41, 4, [{ id: id(42), cantidad: 8, material_vale: 'SIN', material_balance: 'No descontado' }])
await entregar(32, 43, 2)
assert.equal(await saldo(), 9)
await rol(4)
await assert.rejects(devolver(30, 40, 2), /propios pedidos/)
await rol(1)
const devolucion = await devolver(30, 40, 2)
await assert.rejects(devolver(30, 40, 4), /supera/)
assert.equal(await saldo(), 9)
const detalle = await escalar('select consultar_gestion_vale_bodega($1)', [id(30)])
assert.equal(detalle.items[0].disponible, 3)
assert.equal(detalle.items[0].pendiente, 2)
const [linea] = await sql('select id, cantidad, material_vale, material_balance from vales_bodega_items where vale_id=$1', [devolucion])
const recibir = (inventario = 10) => escalar('select recepcionar_devolucion_bodega($1,$2,$3,$4)', [
  devolucion, id(inventario), json([{ inventario_item_id: id(inventario === 10 ? 20 : 21), vale_item_ids: [linea.id] }]), json([linea]),
])
await assert.rejects(recibir(), /bodega del pedido/)
await rol(2)
await assert.rejects(sql("update vales_bodega set estado_bodega='entregado' where id=$1", [devolucion]), /flujo|estado de este vale/)
await assert.rejects(recibir(11), /bodega del pedido/)
await recibir()
await recibir()
assert.equal(await saldo(), 11)
await assert.rejects(anular(30), /tiene devoluciones/)
const anulacion = await anular(31)
assert.equal(await saldo(), 11)
await assert.rejects(resolver(anulacion, true), /Solo un administrador/)
await rol(5)
await assert.rejects(anular(32), /su bodega/)
await rol(2)
const anulacionRechazada = await anular(32)
await assert.rejects(corregir(32, original32, [{ codigo: 'CAB01', cantidad: 5 }]), /Solo admin/)
await assert.rejects(historial(32), /Solo admin/)
await rol(1)
await assert.rejects(devolver(31, 41, 1), /anulación pendiente/)
await rol(3)
assert.equal((await escalar('select listar_anulaciones_entrega_pendientes()')).length, 2)
await assert.rejects(corregir(32, original32, [{ codigo: 'CAB01', cantidad: 5 }]), /no se puede corregir/)
await assert.rejects(corregir(30, [{ id: id(40), cantidad: 5 }], [{ codigo: 'CAB01', cantidad: 5 }]), /no se puede corregir/)
await resolver(anulacionRechazada, false)
assert.equal(await saldo(), 11)
await resolver(anulacion, true)
assert.equal(await saldo(), 15)
assert.equal(await escalar('select estado_bodega from vales_bodega where id=$1', [id(31)]), 'anulado')
await assert.rejects(resolver(anulacion, true), /no está pendiente/)
assert.equal(await saldo(), 15)
await rol(1)
const resto = await devolver(30, 40, 3)
assert.equal(await saldo(), 15)
const [lineaFinal] = await sql('select id, cantidad, material_vale, material_balance from vales_bodega_items where vale_id=$1', [resto])
await rol(2)
await escalar('select recepcionar_devolucion_bodega($1,$2,$3,$4)', [
  resto, id(10), json([{ inventario_item_id: id(20), vale_item_ids: [lineaFinal.id] }]), json([lineaFinal]),
])
assert.equal(await saldo(), 18)
await rol(1)
assert.equal((await escalar('select consultar_gestion_vale_bodega($1)', [id(30)])).items[0].recibido, 5)
await assert.rejects(devolver(30, 40, 1), /supera/)

await rol(3)
await assert.rejects(corregir(32, original32, [{ codigo: 'NO-EXISTE', cantidad: 1 }]), /no existe/)
await assert.rejects(corregir(32, original32, [{ codigo: 'CAB01', cantidad: 2 }]), /No hay cambios/)
await assert.rejects(corregir(32, original32, [{ codigo: 'BOR02', cantidad: 100 }]), /Stock insuficiente/)
assert.equal(await saldo(), 18, 'Si una línea falla, también se deshacen los ajustes anteriores')
assert.equal(await saldoBorne(), 10)
assert.deepEqual(await historial(32), [])
const correccion = await corregir(32, original32, [{ codigo: 'bor02', cantidad: 3 }])
assert.equal(correccion.items[0].material_vale, 'BOR02')
assert.equal(await saldo(), 20)
assert.equal(await saldoBorne(), 7)
const [cambio] = await historial(32)
assert.equal(cambio.responsable, 'Admin')
assert.equal(cambio.antes[0].cantidad, 2)
assert.equal(cambio.despues[0].cantidad, 3)
await assert.rejects(corregir(32, original32, [{ codigo: 'CAB01', cantidad: 5 }]), /Otro usuario cambió/)
await rol(2)
const anularCorregido = await anular(32)
await rol(3)
await resolver(anularCorregido, true)
assert.equal(await saldoBorne(), 10, 'La anulación revierte el descuento corregido')
assert.equal(await saldo(), 20)
await db.close()
console.log('Devoluciones, anulaciones y corrección de entrega con inventario atómico e historial verificados.')
