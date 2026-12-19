import * as XLSX from 'xlsx'
import JSZip from 'jszip'

function textoFecha(fecha) {
  return String(fecha || '').split('-').reverse().join('-')
}

export function crearInformeMermasExcel(mermas, { bodega, planta, periodo, inicio, ultimoDia }) {
  const libro = XLSX.utils.book_new()
  const ordenar = (a, b) => a.localeCompare(b, 'es', { numeric: true })
  const detalle = [...mermas].sort((a, b) => b.fecha.localeCompare(a.fecha) || ordenar(a.codigo_bodega, b.codigo_bodega))
  const totales = new Map()
  for (const merma of detalle) {
    const codigo = merma.codigo_bodega
    const unidad = merma.unidad || ''
    const clave = JSON.stringify([codigo.trim().toUpperCase(), unidad.trim().toUpperCase()])
    const fila = totales.get(clave) || [codigo, merma.descripcion, unidad, 0]
    fila[3] += Number(merma.cantidad)
    totales.set(clave, fila)
  }
  const filas = [...totales.values()].sort((a, b) => ordenar(a[0], b[0]) || ordenar(a[2], b[2]))
  const resumen = XLSX.utils.aoa_to_sheet([
    [],
    ['INFORME DE MERMAS'],
    [],
    ['I C G . S A', 'PERÍODO', `${textoFecha(inicio)} AL ${textoFecha(ultimoDia)}`, 'REVISADO POR'],
    ['', 'PLANTA', planta || '', 'APROBADO POR'],
    ['', 'BODEGA', bodega],
    [],
    [],
    [],
    ['ITEM', 'CÓDIGO UNYSOFT', 'DESCRIPCIÓN DEL MATERIAL', 'UNIDAD / METROS', '', '', 'CANTIDAD'],
    ...filas.map(([codigo, descripcion, unidad, cantidad], indice) => [indice + 1, codigo, descripcion, unidad, '', '', cantidad]),
  ])
  const ultimaFila = 10 + filas.length
  resumen['!ref'] = `A2:G${ultimaFila}`
  resumen['!cols'] = [5, 20, 45, 12, 10, 24, 17].map((wch) => ({ wch }))
  resumen['!rows'] = [8, 24, 8.4, 14.4, 14.4, 14.4, 14.4, 8.4, 16.2, 34.2].map((hpt) => ({ hpt }))
  resumen['!merges'] = ['A2:G3', 'E9:G9', 'A4:A7', 'D4:E4', 'G4:G7', 'D5:E5', 'D6:E6', 'D7:E7'].map(XLSX.utils.decode_range)
  for (let r = 1; r < ultimaFila; r += 1) {
    for (let c = 0; c < 7; c += 1) {
      const celda = XLSX.utils.encode_cell({ r, c })
      resumen[celda] ??= { t: 's', v: '' }
    }
    if (r >= 10 && String(resumen[`C${r + 1}`].v).length > 45) {
      resumen['!rows'][r] = { hpt: 15 * Math.ceil(String(resumen[`C${r + 1}`].v).length / 45) }
    }
  }
  XLSX.utils.book_append_sheet(libro, resumen, 'Informe de mermas')
  libro.Workbook = { Names: [{ Sheet: 0, Name: '_xlnm.Print_Area', Ref: `'Informe de mermas'!$A$2:$G$${ultimaFila}` }] }
  const cabecera = [
    [`Informe ${periodo} de mermas`],
    [`${bodega} · ${textoFecha(inicio)} al ${textoFecha(ultimoDia)}`],
    [],
  ]
  function agregarHoja(nombre, titulos, datos, anchos) {
    const hoja = XLSX.utils.aoa_to_sheet([...cabecera, titulos, ...datos])
    const ultimaColumna = titulos.length - 1
    hoja['!cols'] = anchos.map((wch) => ({ wch }))
    hoja['!merges'] = [0, 1].map((r) => ({ s: { r, c: 0 }, e: { r, c: ultimaColumna } }))
    hoja['!autofilter'] = { ref: `A4:${XLSX.utils.encode_col(ultimaColumna)}${4 + datos.length}` }
    XLSX.utils.book_append_sheet(libro, hoja, nombre)
  }
  agregarHoja('Detalle de mermas', ['Fecha', 'Código', 'Descripción', 'Unidad', 'Cantidad', 'Motivo'], detalle.map((fila) => [
    fila.fecha,
    fila.codigo_bodega, fila.descripcion, fila.unidad || '', Number(fila.cantidad), fila.motivo || '',
  ]), [14, 20, 70, 13, 16, 32])
  return libro
}

const estilosPorFila = [
  [26, 26, 26, 26, 26, 26, 26],
  [27, 27, 27, 27, 27, 27, 27],
  [28, 4, 16, 11, 11, 5, 12],
  [29, 4, 19, 17, 17, 18, 13],
  [29, 4, 19, 17, 17, 19, 13],
  [30, 3, 20, 15, 15, 20, 14],
  [6, 6, 2, 6, 6, 6, 6],
  [6, 6, 6, 6, 21, 21, 21],
  [31, 22, 23, 24, 24, 24, 25],
]
const estiloFilaMaterial = [31, 8, 33, 9, 7, 7, 10]

export async function prepararInformeMermasExcel(mermas, opciones, plantilla) {
  const libro = crearInformeMermasExcel(mermas, opciones)
  const [zip, recursos] = await Promise.all([
    JSZip.loadAsync(XLSX.write(libro, { type: 'array', bookType: 'xlsx' })),
    JSZip.loadAsync(plantilla),
  ])
  const hoja = 'xl/worksheets/sheet1.xml'
  const ns = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const dibujo = 'xl/drawings/drawing1.xml'
  const [hojaXml, tiposXml, estilosXml] = await Promise.all([
    zip.file(hoja).async('string'),
    zip.file('[Content_Types].xml').async('string'),
    recursos.file('xl/styles.xml').async('string'),
  ])
  zip.file(hoja, hojaXml
    .replace(/<sheetView\b([^>]*)\/>/, '<sheetView$1 showGridLines="0"/>')
    .replace(/<c\b([^>]*\br="([A-G])(\d+)"[^>]*?)(\/?)>/g, (_, atributos, col, fila, cierre) => {
      const ids = estilosPorFila[Number(fila) - 2] || estiloFilaMaterial
      const estilo = ids[XLSX.utils.decode_col(col)]
      return `<c${atributos.replace(/\s+s="\d+"/, '')} s="${estilo}"${cierre}>`
    })
    .replace(/<ignoredErrors\b|<\/worksheet>/, (siguiente) => `<pageSetup scale="80" orientation="portrait"/>${siguiente}`)
    .replace('</worksheet>', `<drawing xmlns:r="${ns}" r:id="rId1"/></worksheet>`))
  // El estilo adicional permite mostrar descripciones largas sin truncarlas.
  const descripcion = '<xf numFmtId="0" fontId="0" fillId="0" borderId="7" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>'
  zip.file('xl/styles.xml', estilosXml.replace('<cellXfs count="33">', '<cellXfs count="34">').replace('</cellXfs>', `${descripcion}</cellXfs>`))
  zip.file('[Content_Types].xml', tiposXml
    .replace(/<Types\b[^>]*>/, (inicio) => /Extension="png"/.test(tiposXml) ? inicio : `${inicio}<Default Extension="png" ContentType="image/png"/>`)
    .replace('</Types>', `<Override PartName="/${dibujo}" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>`))
  zip.file('xl/worksheets/_rels/sheet1.xml.rels', `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/drawing" Target="../drawings/drawing1.xml"/></Relationships>`)
  for (const ruta of ['xl/theme/theme1.xml', dibujo, 'xl/drawings/_rels/drawing1.xml.rels', 'xl/media/image1.png']) {
    zip.file(ruta, await recursos.file(ruta).async('uint8array'))
  }
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
}

export async function descargarInformeMermasExcel(mermas, opciones) {
  const { default: plantillaUrl } = await import('../assets/mermas-recursos-plantilla.zip?url')
  const respuesta = await fetch(plantillaUrl)
  if (!respuesta.ok) throw new Error('No se pudo cargar la plantilla de mermas.')
  const datos = await prepararInformeMermasExcel(mermas, opciones, await respuesta.arrayBuffer())
  const bodega = opciones.bodega.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
  const url = URL.createObjectURL(new Blob([datos], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = `mermas_${bodega}_${opciones.periodo}_${opciones.inicio}.xlsx`
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
