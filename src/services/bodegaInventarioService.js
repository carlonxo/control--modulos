export async function cargarInventariosBodega({ supabase, bodega = 'bayona', limite = 1 }) {
  const bodegaNormalizada = normalizarBodegaInventario(bodega) || 'bayona'
  const { data: resultadoSeguro, error: errorSeguro } = await supabase.rpc(
    'cargar_inventario_bodega_asignada',
    {
      p_bodega: bodegaNormalizada,
      p_limite: limite,
    }
  )

  if (!errorSeguro) {
    const inventariosSeguros = Array.isArray(resultadoSeguro?.inventarios)
      ? resultadoSeguro.inventarios
      : []
    return {
      inventarios: inventariosSeguros.map(normalizarInventarioBodegaDesdeSupabase),
      error: null,
    }
  }

  // Compatibilidad mientras se instala la función segura en Supabase.
  if (errorSeguro.code !== 'PGRST202' && !String(errorSeguro.message || '').includes('cargar_inventario_bodega_asignada')) {
    return { inventarios: [], error: errorSeguro }
  }

  let consulta = supabase
    .from('bodega_inventarios')
    .select('*')
    .order('fecha', { ascending: false })
    .limit(limite)
  if (bodega) consulta = consulta.eq('bodega', bodegaNormalizada)
  const { data: inventarios, error } = await consulta

  if (error) return { inventarios: [], error }

  const ids = (inventarios || []).map((item) => item.id).filter(Boolean)
  if (ids.length === 0) return { inventarios: [], error: null }

  const { data: items, error: errorItems } = await seleccionarTodoPaginado({
    supabase,
    tabla: 'bodega_inventario_items',
    columnas: '*',
    filtro: (consulta) => consulta.in('inventario_id', ids),
    ordenar: (consulta) => consulta.order('descripcion', { ascending: true }),
  })

  if (errorItems) return { inventarios: [], error: errorItems }

  const { data: movimientos, error: errorMovimientos } = await seleccionarTodoPaginado({
    supabase,
    tabla: 'bodega_movimientos_excel',
    columnas: 'inventario_id, codigo_bodega',
    filtro: (consulta) => consulta.in('inventario_id', ids),
  })

  if (errorMovimientos) return { inventarios: [], error: errorMovimientos }

  const movimientosPorInventario = (movimientos || []).reduce((mapa, movimiento) => {
    mapa[movimiento.inventario_id] = (mapa[movimiento.inventario_id] || 0) + 1
    return mapa
  }, {})

  const itemsPorInventario = (items || []).reduce((mapa, item) => {
    if (!mapa[item.inventario_id]) mapa[item.inventario_id] = []
    mapa[item.inventario_id].push(item)
    return mapa
  }, {})

  return {
    inventarios: (inventarios || []).map((inventario) => normalizarInventarioBodegaDesdeSupabase({
      ...inventario,
      items: itemsPorInventario[inventario.id] || [],
      movimientos: movimientosPorInventario[inventario.id] || 0,
    })),
    error: null,
  }
}

export async function buscarMaterialesInventarioBodega({
  supabase,
  inventarioId,
  bodega = 'bayona',
  texto = '',
  soloConStock = false,
  limite = 100,
}) {
  const busqueda = String(texto || '').trim()
  if (!inventarioId || busqueda.length < 2) return { items: [], error: null }

  const patron = busqueda.replace(/[,%()]/g, ' ').trim()
  if (!patron) return { items: [], error: null }

  const consultaCodigos = supabase
    .from('bodega_codigos_barra')
    .select('codigo_bodega')
    .eq('bodega', normalizarBodegaInventario(bodega) || 'bayona')
    .ilike('codigo_barra', `%${patron}%`)
    .limit(limite)

  let consultaDirecta = supabase
    .from('bodega_inventario_items')
    .select('*')
    .eq('inventario_id', inventarioId)
    .or(`codigo_bodega.ilike.%${patron}%,descripcion.ilike.%${patron}%,unidad.ilike.%${patron}%`)
    .order('descripcion', { ascending: true })
    .limit(limite)
  if (soloConStock) consultaDirecta = consultaDirecta.gt('saldo_final', 0)

  const [respuestaDirecta, respuestaCodigos] = await Promise.all([consultaDirecta, consultaCodigos])
  if (respuestaDirecta.error) return { items: [], error: respuestaDirecta.error }

  const codigos = [...new Set((respuestaCodigos.data || []).map((item) => item.codigo_bodega).filter(Boolean))]
  let itemsCodigo = []
  if (codigos.length > 0) {
    let consultaPorCodigo = supabase
      .from('bodega_inventario_items')
      .select('*')
      .eq('inventario_id', inventarioId)
      .in('codigo_bodega', codigos)
      .limit(limite)
    if (soloConStock) consultaPorCodigo = consultaPorCodigo.gt('saldo_final', 0)
    const respuestaPorCodigo = await consultaPorCodigo
    if (!respuestaPorCodigo.error) itemsCodigo = respuestaPorCodigo.data || []
  }

  const unicos = new Map()
  ;[...(respuestaDirecta.data || []), ...itemsCodigo].forEach((item) => unicos.set(item.id, item))
  return {
    items: [...unicos.values()].slice(0, limite).map(normalizarItemBodegaDesdeSupabase),
    error: null,
  }
}

export async function cargarItemsInventarioBodega({
  supabase,
  inventarioId,
  ids = [],
  codigos = [],
}) {
  if (!inventarioId || (ids.length === 0 && codigos.length === 0)) return { items: [], error: null }

  let consulta = supabase
    .from('bodega_inventario_items')
    .select('*')
    .eq('inventario_id', inventarioId)

  const idsLimpios = [...new Set(ids.filter(Boolean))]
  const codigosLimpios = [...new Set(codigos.map((codigo) => String(codigo || '').trim()).filter(Boolean))]
  if (idsLimpios.length > 0 && codigosLimpios.length > 0) {
    consulta = consulta.or(`id.in.(${idsLimpios.join(',')}),codigo_bodega.in.(${codigosLimpios.join(',')})`)
  } else if (idsLimpios.length > 0) {
    consulta = consulta.in('id', idsLimpios)
  } else {
    consulta = consulta.in('codigo_bodega', codigosLimpios)
  }

  const { data, error } = await consulta
  return { items: (data || []).map(normalizarItemBodegaDesdeSupabase), error }
}

export async function corregirInventarioBodega({
  supabase,
  itemId,
  nuevoSaldo,
  nuevoCodigo,
  nuevaDescripcion,
  motivo,
}) {
  const { data, error } = await supabase.rpc('corregir_item_inventario_bodega', {
    p_item_id: itemId,
    p_nuevo_saldo: Number(nuevoSaldo),
    p_nuevo_codigo: String(nuevoCodigo || '').trim(),
    p_nueva_descripcion: String(nuevaDescripcion || '').trim(),
    p_motivo: String(motivo || '').trim(),
  })

  return { data, error }
}

export async function cargarHistorialCorreccionesInventarioBodega({
  supabase,
  bodega,
  limite = 200,
}) {
  let consulta = supabase
    .from('bodega_correcciones_inventario')
    .select('*')
    .order('creado_en', { ascending: false })
    .limit(limite)

  if (bodega) consulta = consulta.eq('bodega', normalizarBodegaInventario(bodega) || 'bayona')
  const { data, error } = await consulta
  return { correcciones: data || [], error }
}

export async function actualizarDatosItemInventarioBodega({
  supabase,
  itemId,
  codigo,
  descripcion,
}) {
  const { data, error } = await supabase
    .from('bodega_inventario_items')
    .update({
      codigo_bodega: String(codigo || '').trim(),
      descripcion: String(descripcion || '').trim(),
    })
    .eq('id', itemId)
    .select('id, codigo_bodega, descripcion')
    .maybeSingle()

  return { data, error }
}

export async function eliminarItemInventarioBodega({ supabase, itemId }) {
  const { data, error } = await supabase
    .from('bodega_inventario_items')
    .delete()
    .eq('id', itemId)
    .select('id, codigo_bodega, descripcion')
    .maybeSingle()

  return { data, error }
}

export async function registrarMermaInventarioBodega({
  supabase,
  itemId,
  cantidad,
  motivo,
  observacion = '',
}) {
  const { data, error } = await supabase.rpc('registrar_merma_inventario_bodega', {
    p_item_id: itemId,
    p_cantidad: Number(cantidad),
    p_motivo: String(motivo || '').trim(),
    p_observacion: String(observacion || '').trim(),
  })

  return { data, error }
}

export async function registrarMermasInventarioBodega({
  supabase,
  items = [],
  fecha,
  motivo,
  observacion = '',
}) {
  const { data, error } = await supabase.rpc('registrar_mermas_inventario_bodega', {
    p_items: items,
    p_fecha: fecha,
    p_motivo: String(motivo || '').trim(),
    p_observacion: String(observacion || '').trim(),
  })

  return { data, error }
}

export async function cargarProximoNumeroMermaBodega({ supabase }) {
  const { data, error } = await supabase.rpc('proximo_numero_documento_merma_bodega')
  if (!error && data) return { numero: data, error: null }

  const { data: mermas, error: errorRespaldo } = await supabase
    .from('bodega_mermas')
    .select('numero_documento')
    .not('numero_documento', 'is', null)
    .limit(5000)

  if (errorRespaldo) return { numero: '', error: error || errorRespaldo }

  const maximo = (mermas || []).reduce((mayor, merma) => {
    const texto = String(merma.numero_documento || '').trim()
    if (!/^\d+$/.test(texto)) return mayor
    return Math.max(mayor, Number(texto))
  }, 0)

  return {
    numero: String(maximo + 1).padStart(6, '0'),
    error: null,
  }
}

export async function cargarMermasInventarioBodega({
  supabase,
  bodega,
  cursor = null,
}) {
  const tamanoPagina = 50
  let consulta = supabase
    .from('bodega_mermas')
    .select('*')
    .eq('bodega', normalizarBodegaInventario(bodega) || 'bayona')
    .order('fecha', { ascending: false })
    .order('id', { ascending: false })
    .limit(tamanoPagina + 1)

  if (cursor) {
    consulta = consulta.or(`fecha.lt.${cursor.fecha},and(fecha.eq.${cursor.fecha},id.lt.${cursor.id})`)
  }
  const { data, error } = await consulta
  const mermas = (data || []).slice(0, tamanoPagina)
  const ultima = mermas.at(-1)
  const siguiente = data?.length > tamanoPagina ? { id: ultima.id, fecha: ultima.fecha } : null
  return { mermas, siguiente, error }
}

export async function cargarMermasParaInforme({ supabase, bodega, inicio, fin }) {
  const bodegaNormalizada = normalizarBodegaInventario(bodega)
  if (!bodegaNormalizada || !inicio || !fin || inicio >= fin) {
    return { mermas: [], error: new Error('Selecciona una bodega y un período válidos.') }
  }
  const mermas = []
  let ultimoId
  // El informe consulta todo el período, independientemente de la página visible.
  while (true) {
    let consulta = supabase.from('bodega_mermas')
      .select('id, fecha, codigo_bodega, descripcion, unidad, cantidad, motivo')
      .eq('bodega', bodegaNormalizada)
      .gte('fecha', inicio)
      .lt('fecha', fin)
      .order('id', { ascending: true })
      .limit(500)
    if (ultimoId) consulta = consulta.gt('id', ultimoId)
    const { data, error } = await consulta
    if (error) return { mermas: [], error }
    if (!data?.length) return { mermas, error: null }
    mermas.push(...data)
    ultimoId = data.at(-1).id
  }
}

function normalizarInventarioBodegaDesdeSupabase(inventario = {}) {
  const itemsInventario = (inventario.items || []).map(normalizarItemBodegaDesdeSupabase)
  return {
    id: inventario.id,
    fecha: inventario.fecha,
    hoja: inventario.hoja_nombre,
    bodega: normalizarBodegaInventario(inventario.bodega || inventario.archivo_nombre || inventario.hoja_nombre),
    archivoNombre: inventario.archivo_nombre || '',
    cargadoPor: inventario.cargado_por || '',
    creadoEn: inventario.creado_en,
    totalItems: itemsInventario.length,
    movimientos: Number(inventario.movimientos || 0),
    resumen: calcularResumenItemsBodega(itemsInventario),
    items: itemsInventario,
  }
}

async function seleccionarTodoPaginado({
  supabase,
  tabla,
  columnas = '*',
  filtro = (consulta) => consulta,
  ordenar = (consulta) => consulta,
  tamanoPagina = 1000,
}) {
  const datos = []

  for (let desde = 0; ; desde += tamanoPagina) {
    const hasta = desde + tamanoPagina - 1
    const consultaBase = supabase
      .from(tabla)
      .select(columnas)
      .range(desde, hasta)

    const consultaFiltrada = filtro(consultaBase)
    const consultaOrdenada = ordenar(consultaFiltrada)
    const { data, error } = await consultaOrdenada

    if (error) return { data: datos, error }

    const filas = data || []
    datos.push(...filas)

    if (filas.length < tamanoPagina) {
      return { data: datos, error: null }
    }
  }
}

export async function guardarInventariosBodega({
  supabase,
  inventarios = [],
  archivoNombre = '',
  cargadoPor = '',
  bodega = 'bayona',
}) {
  const inventariosPreparados = []
  const duplicadosDepurados = []

  for (const inventario of inventarios) {
    const resultado = depurarItemsDuplicadosInventario(inventario.items || [])
    if (resultado.error) {
      return { error: resultado.error, etapa: 'duplicados' }
    }
    inventariosPreparados.push({ ...inventario, items: resultado.items })
    duplicadosDepurados.push(...resultado.duplicados)
  }

  for (const inventario of inventariosPreparados) {
    const { data: inventarioGuardado, error } = await supabase
      .from('bodega_inventarios')
      .upsert({
        fecha: inventario.fecha,
        bodega: normalizarBodegaInventario(bodega) || 'bayona',
        archivo_nombre: archivoNombre,
        hoja_nombre: inventario.hoja,
        cargado_por: cargadoPor,
      }, {
        onConflict: 'bodega,fecha,hoja_nombre',
      })
      .select()
      .single()

    if (error) return { error, etapa: 'inventario' }

    const inventarioId = inventarioGuardado.id

    const { error: errorEliminarItems } = await supabase
      .from('bodega_inventario_items')
      .delete()
      .eq('inventario_id', inventarioId)

    if (errorEliminarItems) return { error: errorEliminarItems, etapa: 'items' }

    const { error: errorEliminarMovimientos } = await supabase
      .from('bodega_movimientos_excel')
      .delete()
      .eq('inventario_id', inventarioId)

    if (errorEliminarMovimientos) return { error: errorEliminarMovimientos, etapa: 'movimientos' }

    const items = (inventario.items || []).map((item) => ({
      inventario_id: inventarioId,
      codigo_bodega: item.codigo,
      descripcion: item.descripcion,
      unidad: item.unidad || '',
      entradas: item.entradas || 0,
      salidas: item.salidas || 0,
      saldo_inicial: item.saldoInicial || 0,
      stock_container: item.stockContainer || 0,
      saldo_final: item.saldoFinal || 0,
      fila_excel: item.filaExcel || null,
    }))

    const { error: errorInsertItems } = await insertarPorLotes({
      supabase,
      tabla: 'bodega_inventario_items',
      filas: items,
    })

    if (errorInsertItems) return { error: errorInsertItems, etapa: 'items' }

    const movimientos = (inventario.items || []).flatMap((item) => (
      (item.movimientos || []).map((movimiento) => ({
        inventario_id: inventarioId,
        codigo_bodega: item.codigo,
        fecha: movimiento.fecha || inventario.fecha,
        tipo: movimiento.tipo || '',
        documento: movimiento.documento || '',
        contexto: movimiento.contexto || '',
        cantidad: movimiento.cantidad || 0,
      }))
    ))

    const { error: errorInsertMovimientos } = await insertarPorLotes({
      supabase,
      tabla: 'bodega_movimientos_excel',
      filas: movimientos,
    })

    if (errorInsertMovimientos) return { error: errorInsertMovimientos, etapa: 'movimientos' }
  }

  return {
    error: null,
    etapa: '',
    inventarios: inventariosPreparados,
    duplicados: duplicadosDepurados,
  }
}

function depurarItemsDuplicadosInventario(items = []) {
  const grupos = new Map()

  for (const item of items) {
    const codigo = String(item?.codigo || '').trim()
    const clave = codigo ? codigo.toUpperCase() : '__SIN_CODIGO__'
    grupos.set(clave, [...(grupos.get(clave) || []), { ...item, codigo }])
  }

  const depurados = []
  const conflictos = []
  const duplicados = []

  for (const [codigo, repetidos] of grupos) {
    if (repetidos.length === 1) {
      depurados.push(repetidos[0])
      continue
    }

    const conValores = repetidos.filter(tieneValoresInventario)
    if (conValores.length > 1) {
      conflictos.push({
        codigo: codigo === '__SIN_CODIGO__' ? 'SIN CODIGO' : codigo,
        filas: conValores.map((item) => item.filaExcel || '?').join(', '),
      })
      continue
    }

    depurados.push(conValores[0] || repetidos[0])
    duplicados.push({
      codigo: codigo === '__SIN_CODIGO__' ? 'SIN CODIGO' : codigo,
      filasOmitidas: repetidos.length - 1,
    })
  }

  if (conflictos.length > 0) {
    const detalle = conflictos
      .slice(0, 8)
      .map((item) => `${item.codigo} (filas ${item.filas})`)
      .join('; ')
    const restantes = conflictos.length > 8 ? `; y ${conflictos.length - 8} mas` : ''
    const error = new Error(
      `El archivo contiene ${conflictos.length} codigo(s) duplicado(s) con cantidades en mas de una fila: ` +
      `${detalle}${restantes}. Corrige esas filas en el Excel para evitar perder cantidades.`
    )
    error.codigo = 'CODIGOS_DUPLICADOS_CON_CANTIDAD'
    error.totalCodigos = conflictos.length
    error.codigos = conflictos.map((item) => item.codigo)
    return { items: [], duplicados: [], error }
  }

  return { items: depurados, duplicados, error: null }
}

function tieneValoresInventario(item = {}) {
  return [
    item.entradas,
    item.salidas,
    item.saldoInicial,
    item.stockContainer,
    item.saldoFinal,
  ].some((valor) => Number(valor || 0) !== 0)
}

export async function cargarEquivalenciasBodega({ supabase }) {
  const { data, error } = await supabase
    .from('bodega_equivalencias_materiales')
    .select('*')
    .order('material_bodega', { ascending: true })

  if (error) return { equivalencias: {}, error }

  return {
    equivalencias: (data || []).reduce((mapa, item) => {
      mapa[item.codigo_bodega] = {
        id: item.id,
        codigoBodega: item.codigo_bodega || '',
        materialBodega: item.material_bodega || '',
        idArt: item.id_art || '',
        materialCatalogo: item.material_catalogo || '',
      }
      return mapa
    }, {}),
    error: null,
  }
}

export async function guardarEquivalenciaBodega({
  supabase,
  itemBodega,
  materialCatalogo = '',
  catalogo = [],
  creadoPor = '',
}) {
  const codigoBodega = String(itemBodega?.codigo || '').trim()
  if (!codigoBodega) {
    return { error: new Error('El material de bodega no tiene código.') }
  }

  if (!materialCatalogo) {
    const { error } = await supabase
      .from('bodega_equivalencias_materiales')
      .delete()
      .eq('codigo_bodega', codigoBodega)

    return { error }
  }

  const itemCatalogo = catalogo.find((item) => item.material === materialCatalogo) || {}
  const idArt = itemCatalogo.idArtVisible || itemCatalogo.idArt || itemCatalogo.idArtInterno || ''

  const { error } = await supabase
    .from('bodega_equivalencias_materiales')
    .upsert({
      codigo_bodega: codigoBodega,
      material_bodega: itemBodega?.descripcion || '',
      id_art: String(idArt || ''),
      material_catalogo: materialCatalogo,
      creado_por: creadoPor,
      actualizado_en: new Date().toISOString(),
    }, {
      onConflict: 'codigo_bodega',
    })

  return { error }
}

async function insertarPorLotes({ supabase, tabla, filas = [], tamanoLote = 150 }) {
  for (let inicio = 0; inicio < filas.length; inicio += tamanoLote) {
    const lote = filas.slice(inicio, inicio + tamanoLote)
    if (lote.length === 0) continue
    const { error } = await supabase.from(tabla).insert(lote)
    if (error) {
      const resultadoIndividual = await insertarFilasUnaPorUna({
        supabase,
        tabla,
        filas: lote,
        inicio,
        errorLote: error,
      })
      if (resultadoIndividual.error) return resultadoIndividual
    }
  }

  return { error: null }
}

async function insertarFilasUnaPorUna({ supabase, tabla, filas = [], inicio = 0, errorLote = null }) {
  const errores = []

  for (let indice = 0; indice < filas.length; indice += 1) {
    const fila = filas[indice]
    const { error } = await supabase.from(tabla).insert(fila)
    if (error) {
      errores.push({
        indice: inicio + indice + 1,
        filaExcel: fila.fila_excel || null,
        codigo: fila.codigo_bodega || '',
        mensaje: error.message,
      })
    }
  }

  if (errores.length === 0) return { error: null }

  const detalle = errores
    .slice(0, 8)
    .map((item) => {
      const ubicacion = item.filaExcel ? `fila Excel ${item.filaExcel}` : `ítem ${item.indice}`
      return `${ubicacion}${item.codigo ? ` (${item.codigo})` : ''}: ${item.mensaje}`
    })
    .join(' | ')
  const restantes = errores.length > 8 ? ` | y ${errores.length - 8} más` : ''

  return {
    error: new Error(
      `No se pudieron insertar ${errores.length} fila(s) en ${tabla}. ` +
      `Error del lote: ${errorLote?.message || 'sin detalle'}. ` +
      `Detalle: ${detalle}${restantes}`
    ),
    errores,
  }
}

function normalizarItemBodegaDesdeSupabase(item) {
  return {
    id: item.id,
    filaExcel: item.fila_excel,
    codigo: item.codigo_bodega || '',
    descripcion: item.descripcion || '',
    unidad: item.unidad || '',
    entradas: Number(item.entradas || 0),
    salidas: Number(item.salidas || 0),
    saldoInicial: Number(item.saldo_inicial || 0),
    stockContainer: Number(item.stock_container || 0),
    saldoFinal: Number(item.saldo_final || 0),
    movimientos: [],
  }
}

function normalizarBodegaInventario(valor) {
  const texto = normalizarTextoSimple(valor)
    .replace(/^bodega\s+/, '')
    .trim()
  if (!texto) return ''
  return texto === 'montana' ? 'montaña' : texto
}

function normalizarTextoSimple(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function calcularResumenItemsBodega(items = []) {
  return items.reduce((total, item) => ({
    entradas: total.entradas + Number(item.entradas || 0),
    salidas: total.salidas + Number(item.salidas || 0),
    saldoInicial: total.saldoInicial + Number(item.saldoInicial || 0),
    saldoFinal: total.saldoFinal + Number(item.saldoFinal || 0),
  }), {
    entradas: 0,
    salidas: 0,
    saldoInicial: 0,
    saldoFinal: 0,
  })
}
