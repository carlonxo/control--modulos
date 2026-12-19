import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import * as XLSX from 'xlsx'
import JSZip from 'jszip'
import { cargarMermasInventarioBodega, cargarMermasParaInforme } from '../services/bodegaInventarioService.js'
import { prepararInformeMermasExcel } from '../services/informeMermasExcel.js'
import { obtenerRangoInformeMermas } from '../utils/periodosInformeMermas.js'

test('calcula semanas de lunes a domingo y períodos calendario, con fin exclusivo', () => {
  assert.deepEqual(obtenerRangoInformeMermas('semanal', '2026-01-01'), { inicio: '2025-12-29', fin: '2026-01-05', ultimoDia: '2026-01-04' })
  assert.deepEqual(obtenerRangoInformeMermas('semanal', '2026-01-04'), { inicio: '2025-12-29', fin: '2026-01-05', ultimoDia: '2026-01-04' })
  assert.deepEqual(obtenerRangoInformeMermas('mensual', '2028-02'), { inicio: '2028-02-01', fin: '2028-03-01', ultimoDia: '2028-02-29' })
  assert.deepEqual(obtenerRangoInformeMermas('anual', '2026'), { inicio: '2026-01-01', fin: '2027-01-01', ultimoDia: '2026-12-31' })
  assert.equal(obtenerRangoInformeMermas('semanal', '2026-02-30'), null)
})

test('el Excel respeta la plantilla y conserva el logo, el detalle, los códigos y las cantidades', async () => {
  const material = { fecha: '2026-12-14', unidad: 'UN', codigo_bodega: '000123', descripcion: 'Material', motivo: 'Daño' }
  const plantilla = await readFile(new URL('../assets/mermas-recursos-plantilla.zip', import.meta.url))
  const archivo = await prepararInformeMermasExcel([
    { ...material, cantidad: '2.5' }, { ...material, cantidad: '3' }, { ...material, unidad: 'M', cantidad: '1.25' },
  ], { bodega: 'Bodega Bayona', planta: 'Planta Bayona', periodo: 'semanal', inicio: '2026-12-14', ultimoDia: '2026-12-20' }, plantilla)
  const leido = XLSX.read(archivo, { type: 'array', cellStyles: true })
  assert.deepEqual(leido.SheetNames, ['Informe de mermas', 'Detalle de mermas'])
  const resumen = leido.Sheets['Informe de mermas']
  assert.equal(resumen.C4.v, '14-12-2026 AL 20-12-2026')
  assert.deepEqual([resumen.C5.v, resumen.C6.v, resumen.F5.v], ['Planta Bayona', 'Bodega Bayona', ''])
  assert.deepEqual([resumen.B11.v, resumen.D11.v, resumen.G11.v, resumen.D12.v, resumen.G12.v], ['000123', 'M', 1.25, 'UN', 5.5])
  assert.ok(leido.Styles.CellXf[33])
  assert.equal(resumen.A4.s.fgColor.rgb, '000066')
  assert.equal(leido.Sheets['Detalle de mermas']['!autofilter'].ref, 'A4:F7')
  const zip = await JSZip.loadAsync(archivo)
  assert.ok(zip.file('xl/media/image1.png'))
  assert.match(await zip.file('xl/worksheets/sheet1.xml').async('string'), /<drawing .*r:id="rId1"/)
  assert.ok(!Object.keys(zip.files).some((ruta) => ruta.includes('externalLink')))
})

test('el informe lee todas las páginas incluso si Supabase devuelve menos filas que el límite solicitado', async () => {
  const filtros = []
  const paginas = [[{ id: '1' }], [{ id: '2' }], []]
  const supabase = { from(tabla) {
    assert.equal(tabla, 'bodega_mermas')
    const consulta = { then(resolver) { resolver({ data: paginas.shift(), error: null }) } }
    for (const metodo of ['select', 'eq', 'gte', 'lt', 'order', 'limit', 'gt']) {
      consulta[metodo] = (...args) => { filtros.push([metodo, ...args]); return consulta }
    }
    return consulta
  } }
  const { mermas, error } = await cargarMermasParaInforme({ supabase, bodega: 'bayona', inicio: '2026-01-01', fin: '2027-01-01' })
  assert.equal(error, null)
  assert.deepEqual(mermas, [{ id: '1' }, { id: '2' }])
  assert.deepEqual(filtros.filter(([metodo]) => metodo === 'gt'), [['gt', 'id', '1'], ['gt', 'id', '2']])
  assert.ok(filtros.some(([metodo, columna, valor]) => metodo === 'lt' && columna === 'fecha' && valor === '2027-01-01'))
})

test('el historial permite avanzar más allá de los 100 registros sin repetir el cursor', async () => {
  const filtros = []
  const registros = Array.from({ length: 127 }, (_, i) => ({
    id: String(127 - i).padStart(3, '0'),
    fecha: i < 96 ? '2026-12-14' : '2026-12-13',
  }))
  const supabase = { from() {
    let inicio = 0
    let limite = 0
    const consulta = {
      then(resolver) { resolver({ data: registros.slice(inicio, inicio + limite), error: null }) },
      select() { return consulta },
      eq(columna, valor) { filtros.push([columna, valor]); return consulta },
      order(columna, config) { filtros.push([columna, config.ascending]); return consulta },
      limit(cantidad) { limite = cantidad; return consulta },
      or(filtro) {
        const id = /id\.lt\.(\d+)/.exec(filtro)[1]
        inicio = registros.findIndex((registro) => registro.id === id) + 1
        return consulta
      },
    }
    return consulta
  } }
  const primera = await cargarMermasInventarioBodega({ supabase, bodega: 'bayona' })
  const segunda = await cargarMermasInventarioBodega({ supabase, bodega: 'bayona', cursor: primera.siguiente })
  const tercera = await cargarMermasInventarioBodega({ supabase, bodega: 'bayona', cursor: segunda.siguiente })
  assert.deepEqual([primera.mermas.length, segunda.mermas.length, tercera.mermas.length], [50, 50, 27])
  assert.equal(tercera.siguiente, null)
  assert.deepEqual([...primera.mermas, ...segunda.mermas, ...tercera.mermas], registros)
  assert.deepEqual(filtros.slice(0, 3), [['bodega', 'bayona'], ['fecha', false], ['id', false]])
})
