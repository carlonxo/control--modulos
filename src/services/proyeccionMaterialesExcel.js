import * as XLSX from 'xlsx'
import JSZip from 'jszip'

const tipoExcel = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const formatoCantidad = '#,##0.0'
const filaDetalle = 6
const filaResumen = 12
const estilo = { titulo: 1, datos: 2, banda: 3, encabezado: 4, texto: 5, centro: 6, cantidad: 7, compra: 8 }
const rolesFicha = ['marca', 'etiqueta', 'valor', 'logo']
const variantesFicha = ['inicio', 'interior', 'fin']
const combinacionesFicha = rolesFicha.flatMap((rol) => variantesFicha.map((variante) => ({ rol, variante })))
const mergesFicha = ['A2:A9', 'G2:G9', ...Array.from({ length: 8 }, (_, i) => `D${i + 2}:E${i + 2}`), 'E11:G11']

function numero(valor) {
  return Number.isFinite(Number(valor)) ? Number(valor) : 0
}

function nombrePeriodo(periodo) {
  const [anio, mes] = String(periodo || '').split('-').map(Number)
  if (!anio || !mes) return periodo || ''
  return new Intl.DateTimeFormat('es-CL', { month: 'long', year: 'numeric' }).format(new Date(anio, mes - 1, 1))
}

function crearHoja(filas, anchos, columnasNumericas, { resumen = false } = {}) {
  const filaEncabezados = resumen ? filaResumen : filaDetalle
  const hoja = XLSX.utils.aoa_to_sheet(filas)
  const ultimaColumna = anchos.length - 1
  hoja['!merges'] = resumen
    ? mergesFicha.map((rango) => XLSX.utils.decode_range(rango))
    : [0, 1, 2, 3, 4].map((r) => ({ s: { r, c: 0 }, e: { r, c: ultimaColumna } }))
  hoja['!cols'] = anchos.map((wch) => ({ wch }))
  hoja['!rows'] = resumen
    ? [{ hpt: 8 }, ...Array.from({ length: 8 }, () => ({ hpt: 17 })), { hpt: 9 }, { hpt: 20 }, { hpt: 34 }]
    : [{ hpt: 30 }, { hpt: 21 }, { hpt: 20 }, { hpt: 22 }, { hpt: 21 }, { hpt: 35 }]
  hoja['!autofilter'] = { ref: `A${filaEncabezados}:${XLSX.utils.encode_col(ultimaColumna)}${filas.length}` }

  for (let r = 0; r < filas.length; r += 1) {
    if (r >= filaEncabezados && (filas[r][resumen ? 2 : 1] || '').length > 55) {
      hoja['!rows'][r] = { hpt: 15 * Math.ceil(filas[r][resumen ? 2 : 1].length / 55) }
    }
    for (let c = 0; c <= ultimaColumna; c += 1) {
      const referencia = XLSX.utils.encode_cell({ r, c })
      // Materializar también las celdas combinadas y vacías para colorear toda la franja.
      hoja[referencia] ??= { t: 's', v: '' }
      if (r >= filaEncabezados && columnasNumericas.has(c)) hoja[referencia].z = formatoCantidad
    }
  }
  return hoja
}

function estilosExcel(xml) {
  const borde = ['left', 'right', 'top', 'bottom'].map((lado) => (
    `<${lado} style="thin"><color rgb="FFD6DEE8"/></${lado}>`
  )).join('')
  const fuentes = [
    '<sz val="11"/><color rgb="FF172B4D"/>',
    '<b/><sz val="16"/><color rgb="FFFFFFFF"/>',
    '<b/><sz val="11"/><color rgb="FFFFFFFF"/>',
    '<b/><sz val="11"/><color rgb="FF002060"/>',
  ].map((fuente) => `<font>${fuente}<name val="Calibri"/></font>`).join('')
  const rellenos = ['002060', 'EDF3F9', 'FFE7B7', 'E5F2E9', 'F0F0F0', 'FFFFFF'].map((color) => (
    `<fill><patternFill patternType="solid"><fgColor rgb="FF${color}"/><bgColor indexed="64"/></patternFill></fill>`
  )).join('')
  const xf = (fontId, fillId, borderId, horizontal, numerico = false, rotacion = 0) => (
    `<xf numFmtId="${numerico ? 164 : 0}" fontId="${fontId}" fillId="${fillId}" borderId="${borderId}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"${numerico ? ' applyNumberFormat="1"' : ''}><alignment horizontal="${horizontal}" vertical="center"${rotacion ? ` textRotation="${rotacion}"` : ''} wrapText="1"/></xf>`
  )
  const fichaBordes = combinacionesFicha.map(({ rol, variante }) => {
    const lados = ['left', 'right', 'top', 'bottom'].map((lado) => {
      const bordeLateral = ['marca', 'logo'].includes(rol) && ['left', 'right'].includes(lado)
      const exterior = bordeLateral || (variante === 'inicio' && lado === 'top') || (variante === 'fin' && lado === 'bottom')
      return exterior ? `<${lado} style="medium"><color rgb="FF000000"/></${lado}>` : `<${lado}/>`
    }).join('')
    return `<border>${lados}<diagonal/></border>`
  })
  const formatos = [
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>',
    xf(1, 2, 0, 'left'), xf(0, 3, 0, 'left'), xf(2, 2, 0, 'center'),
    xf(3, 4, 1, 'center'), xf(0, 0, 1, 'left'), xf(0, 0, 1, 'center'),
    xf(0, 0, 1, 'right', true), xf(3, 5, 1, 'right', true),
    ...combinacionesFicha.map(({ rol }, i) => {
      if (rol === 'marca') return xf(2, 2, i + 2, 'center', false, 90)
      if (rol === 'etiqueta') return xf(3, 6, i + 2, 'center')
      return xf(0, 7, i + 2, 'left')
    }),
  ]
  return xml
    .replace(/<numFmts\b[^>]*>[\s\S]*?<\/numFmts>/, `<numFmts count="1"><numFmt numFmtId="164" formatCode="${formatoCantidad}"/></numFmts>`)
    .replace(/<fonts\b[^>]*>[\s\S]*?<\/fonts>/, `<fonts count="4">${fuentes}</fonts>`)
    .replace(/<fills\b[^>]*>[\s\S]*?<\/fills>/, `<fills count="8"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${rellenos}</fills>`)
    .replace(/<borders\b[^>]*>[\s\S]*?<\/borders>/, `<borders count="${fichaBordes.length + 2}"><border><left/><right/><top/><bottom/><diagonal/></border><border>${borde}<diagonal/></border>${fichaBordes.join('')}</borders>`)
    .replace(/<cellXfs\b[^>]*>[\s\S]*?<\/cellXfs>/, `<cellXfs count="${formatos.length}">${formatos.join('')}</cellXfs>`)
}

function aplicarEstilosHoja(xml, resumen) {
  const filaEncabezados = resumen ? filaResumen : filaDetalle
  return xml
    .replace(/<sheetView\b([^>]*)\/>/, `<sheetView$1 showGridLines="0"><pane ySplit="${filaEncabezados}" topLeftCell="A${filaEncabezados + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${filaEncabezados + 1}" sqref="A${filaEncabezados + 1}"/></sheetView>`)
    .replace(/<c\b([^>]*\br="([A-Z]+)(\d+)"[^>]*?)(\/?)>/g, (_, atributos, columna, fila, cierre) => {
      const r = Number(fila)
      const c = XLSX.utils.decode_col(columna)
      let id = estilo.texto
      if (resumen && r >= 2 && r <= 9) {
        const rol = c === 0 ? 'marca' : c === 6 ? 'logo' : [1, 3, 4].includes(c) ? 'etiqueta' : 'valor'
        const variante = r === 2 ? 'inicio' : r === 9 ? 'fin' : 'interior'
        id = estilo.compra + 1 + combinacionesFicha.findIndex((item) => item.rol === rol && item.variante === variante)
      } else if (resumen && r < filaResumen) id = r === 11 && c >= 4 ? estilo.banda : 0
      else if (r === 1) id = estilo.titulo
      else if (r <= 4) id = estilo.datos
      else if (r === 5) id = estilo.banda
      else if (r === filaEncabezados) id = estilo.encabezado
      else if (resumen && c === 6) id = estilo.compra
      else if (resumen ? c >= 4 : c >= 2) id = estilo.cantidad
      else if (resumen && (c === 0 || c === 3)) id = estilo.centro
      return `<c${atributos.replace(/\s+s="\d+"/, '')} s="${id}"${cierre}>`
    })
}

async function insertarLogo(zip, logo) {
  const nsRel = 'http://schemas.openxmlformats.org/package/2006/relationships'
  const nsOficina = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  const relaciones = (tipo, destino) => `${xml}<Relationships xmlns="${nsRel}"><Relationship Id="rId1" Type="${nsOficina}/${tipo}" Target="${destino}"/></Relationships>`
  const rutaHoja = 'xl/worksheets/sheet1.xml'
  const [hoja, tipos] = await Promise.all([
    zip.file(rutaHoja).async('string'),
    zip.file('[Content_Types].xml').async('string'),
  ])
  zip.file(rutaHoja, hoja.replace('</worksheet>', `<drawing xmlns:r="${nsOficina}" r:id="rId1"/></worksheet>`))
  zip.file('[Content_Types].xml', tipos
    .replace(/<Types\b[^>]*>/, (inicio) => /Extension="png"/.test(tipos) ? inicio : `${inicio}<Default Extension="png" ContentType="image/png"/>`)
    .replace('</Types>', '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>'))
  zip.file('xl/worksheets/_rels/sheet1.xml.rels', relaciones('drawing', '../drawings/drawing1.xml'))
  zip.file('xl/drawings/_rels/drawing1.xml.rels', relaciones('image', '../media/proyeccion-logo-icg.png'))
  zip.file('xl/media/proyeccion-logo-icg.png', logo)
  // Anclar el logo dentro de G2:G9, con las proporciones de la imagen original.
  const ancho = 1104900
  const alto = 839381
  zip.file('xl/drawings/drawing1.xml', `${xml}
    <xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing"
      xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${nsOficina}">
      <xdr:oneCellAnchor>
        <xdr:from><xdr:col>6</xdr:col><xdr:colOff>152400</xdr:colOff><xdr:row>1</xdr:row><xdr:rowOff>438150</xdr:rowOff></xdr:from>
        <xdr:ext cx="${ancho}" cy="${alto}"/>
        <xdr:pic>
          <xdr:nvPicPr><xdr:cNvPr id="1" name="Logo ICG"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>
          <xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>
          <xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${ancho}" cy="${alto}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr>
        </xdr:pic>
        <xdr:clientData/>
      </xdr:oneCellAnchor>
    </xdr:wsDr>`)
}

export async function crearProyeccionMaterialesExcel(filas, periodos, periodosFuturos, { bodega, fecha, planta, logo } = {}) {
  const periodo = periodosFuturos.map(nombrePeriodo).join(' · ') || 'Sin período definido'
  const extremos = periodosFuturos.length > 1 ? [periodosFuturos[0], periodosFuturos.at(-1)] : periodosFuturos
  const periodoFicha = extremos.map(nombrePeriodo).join(' – ') || periodo
  const datosInforme = `Bodega: ${bodega || 'Sin identificar'}   |   Fecha de elaboración: ${fecha || '—'}`
  const resumen = [
    [],
    ['I C G . S A', 'N° FOLIO', '', 'PREPARADO POR'],
    ['', 'FECHA ELABORACIÓN', fecha || '', 'REVISADO POR'],
    ['', 'NOM. EDIFICIO', `PROYECCIÓN (${periodoFicha.toLocaleUpperCase('es-CL')})`, 'SOLICITADO POR'],
    ['', 'PLANTA', planta || '', 'INGRESADO POR'],
    ['', 'UNID. NEGOCIO', '', 'CÓDIGO UNI. NEGOCIO'],
    ['', 'CENTRO COSTO', '', 'CÓDIGO CENTR.COSTO'],
    ['', 'PRESUPUESTO', '', 'CÓDIGO PRESUPUESTO'],
    ['', 'ESPECIFICACIONES', bodega || ''],
    [],
    ['', '', '', '', 'C U B I C A C I Ó N'],
    ['Ítem', 'Código bodega', 'Descripción del material', 'Unidad', 'Proyección 3 meses', 'Inventario', 'Total por comprar'],
    ...filas.map((fila, indice) => {
      const proyeccion = numero(fila.estimadoTresMeses)
      const stock = Number.isFinite(fila.stock) ? fila.stock : null
      const r = indice + filaResumen + 1
      return [
        indice + 1, fila.codigo || '', fila.material || '', fila.unidad || '', proyeccion,
        stock ?? 'Sin dato',
        stock === null ? '' : { t: 'n', f: `MAX(0,E${r}-F${r})`, v: Math.max(0, proyeccion - stock) },
      ]
    }),
  ]
  const detalle = [
    ['DETALLE MENSUAL DE LA PROYECCIÓN'],
    [`Período proyectado: ${periodo}`],
    [datosInforme],
    ['Basado en pedidos entregados. Si no hay dato de inventario, no se sugiere una cantidad de compra.'],
    ['CONSUMO Y PROYECCIÓN MENSUAL'],
    [
      'Código bodega', 'Descripción del material',
      ...periodos.map((mes, i) => {
        if (i === 0 && periodos[1]) return `${nombrePeriodo(mes)} (base ${nombrePeriodo(periodos[1])} si no hay datos)`
        return i === 2 ? `Estimado ${nombrePeriodo(mes)}` : nombrePeriodo(mes)
      }),
      'Promedio', ...periodosFuturos.map((mes) => `Estimado ${nombrePeriodo(mes)}`), 'Proyección 3 meses',
    ],
    ...filas.map((fila) => [
      fila.codigo || '', fila.material || '',
      ...periodos.map((_, i) => numero(fila.meses?.[i])), numero(fila.promedio),
      ...periodosFuturos.map(() => numero(fila.estimadoMensual)), numero(fila.estimadoTresMeses),
    ]),
  ]

  const libro = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(libro, crearHoja(resumen, [8, 24, 64, 12, 20, 17, 22], new Set([4, 5, 6]), { resumen: true }), 'Proyección')
  const anchosDetalle = [21, 62, ...detalle[5].slice(2).map((_, i) => i === 0 ? 31 : 20)]
  const columnasDetalle = new Set(anchosDetalle.map((_, i) => i).slice(2))
  XLSX.utils.book_append_sheet(libro, crearHoja(detalle, anchosDetalle, columnasDetalle), 'Detalle mensual')

  // SheetJS escribe los datos; JSZip permite decorar el XLSX sin añadir otra dependencia.
  const zip = await JSZip.loadAsync(XLSX.write(libro, { type: 'array', bookType: 'xlsx' }))
  const partes = [
    ['xl/styles.xml', estilosExcel],
    ['xl/worksheets/sheet1.xml', (xml) => aplicarEstilosHoja(xml, true)],
    ['xl/worksheets/sheet2.xml', (xml) => aplicarEstilosHoja(xml, false)],
  ]
  await Promise.all(partes.map(async ([ruta, transformar]) => {
    zip.file(ruta, transformar(await zip.file(ruta).async('string')))
  }))
  if (logo) await insertarLogo(zip, logo)
  return zip.generateAsync({ type: 'blob', mimeType: tipoExcel, compression: 'DEFLATE' })
}
