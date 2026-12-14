function detalleEsperadoPedido(items = []) {
  return items.map((item) => ({
    id: item.id,
    cantidad: Number(item.cantidad || 0),
    material_vale: String(item.material_vale || ''),
    material_balance: String(item.material_balance || ''),
  }))
}

export async function ajustarCantidadesValePendiente({ supabase, vale, items }) {
  const { data, error } = await supabase.rpc('ajustar_cantidades_vale_pendiente', {
    p_vale_id: vale.id,
    p_items_esperados: detalleEsperadoPedido(vale.items),
    p_cantidades: items.map(({ id, cantidad }) => ({ id, cantidad })),
  })
  return { items: data, error }
}

export async function entregarPedidoBodegaTransaccional({
  supabase,
  valeId,
  inventarioId,
  confirmaciones = [],
  sinEscaneo = false,
  descontarTodo = false,
  itemsEsperados = [],
}) {
  if (!valeId) return { data: null, error: new Error('Falta el pedido que se debe entregar') }
  if (!inventarioId) return { data: null, error: new Error('Falta el inventario que se debe descontar') }

  const { data, error } = await supabase.rpc('entregar_vale_cantidades_confirmadas', {
    p_vale_id: valeId,
    p_inventario_id: inventarioId,
    p_confirmaciones: confirmaciones,
    p_sin_escaneo: sinEscaneo,
    p_descontar_todo: descontarTodo,
    p_items_esperados: detalleEsperadoPedido(itemsEsperados),
  })

  return { data, error }
}

export async function recepcionarDevolucionBodegaTransaccional({
  supabase,
  valeId,
  inventarioId,
  actualizaciones = [],
  itemsEsperados = [],
}) {
  if (!valeId) return { data: null, error: new Error('Falta la devolución que se debe recepcionar') }
  if (!inventarioId) return { data: null, error: new Error('Falta el inventario que debe recibir el material') }

  const ingresos = (actualizaciones || []).map((actualizacion) => ({
    inventario_item_id: actualizacion?.itemInventario?.id || actualizacion?.inventarioItemId || '',
    vale_item_ids: (actualizacion?.itemsVale || [])
      .map((item) => item?.id)
      .filter(Boolean),
  }))

  const detalleEsperado = (itemsEsperados || []).map((item) => ({
    id: item.id,
    cantidad: Number(item.cantidad || 0),
    material_vale: String(item.material_vale || ''),
    material_balance: String(item.material_balance || ''),
  }))

  const { data, error } = await supabase.rpc('recepcionar_devolucion_bodega', {
    p_vale_id: valeId,
    p_inventario_id: inventarioId,
    p_actualizaciones: ingresos,
    p_items_esperados: detalleEsperado,
  })

  return { data, error }
}

export async function cargarItemsValesBodegaPorRango({
  supabase,
  fechaInicio,
  fechaFin,
  bodega = 'bayona',
}) {
  const { vales, error: errorVales } = await cargarValesBodegaCabeceraPorRango({
    supabase,
    fechaInicio,
    fechaFin,
    bodega,
  })
  if (!errorVales && vales.length > 0) {
    const { items, error: errorItems } = await cargarItemsPorVales({
      supabase,
      vales: vales.filter((vale) => vale.estado_bodega !== 'anulado'
        && (!vale.vale_origen_id || vale.estado_bodega === 'entregado')),
    })
    if (!errorItems) {
      return {
        items,
        error: null,
      }
    }
  }

  let { data, error } = await supabase
    .from('vales_bodega_items')
    .select('id, vale_id, fecha, serie, material_vale, material_balance, cantidad, solicitante_id, solicitante_nombre, tipo_ingreso')
    .gte('fecha', fechaInicio)
    .lt('fecha', fechaFin)

  if (error?.message?.includes('serie')) {
    ;({ data, error } = await supabase
      .from('vales_bodega_items')
      .select('id, vale_id, fecha, material_vale, material_balance, cantidad, solicitante_id, solicitante_nombre, tipo_ingreso')
      .gte('fecha', fechaInicio)
      .lt('fecha', fechaFin))
  }

  if (error?.message?.includes('solicitante') || error?.message?.includes('tipo_ingreso')) {
    ;({ data, error } = await supabase
      .from('vales_bodega_items')
      .select('id, vale_id, fecha, material_vale, material_balance, cantidad')
      .gte('fecha', fechaInicio)
      .lt('fecha', fechaFin))
  }

  if (!error) {
    data = await completarDatosValeEnItems({ supabase, items: data || [] })
  }

  return {
    items: data || [],
    error,
  }
}

export async function cargarPedidosEntregadosBodegaPorRango({
  supabase,
  fechaInicio,
  fechaFin,
  bodega = 'bayona',
}) {
  const { data: vales, error } = await supabase
    .from('vales_bodega')
    .select('id, fecha, serie, bodega, solicitante_nombre, tipo_ingreso, observacion, estado_bodega, fecha_entrega_bodega')
    .eq('bodega', bodega)
    .eq('tipo_ingreso', 'pedido_app')
    .eq('estado_bodega', 'entregado')
    .gte('fecha', fechaInicio)
    .lt('fecha', fechaFin)
    .order('fecha', { ascending: true })

  if (error) return { pedidos: [], error }
  if (!vales?.length) return { pedidos: [], error: null }

  const { items, error: errorItems } = await cargarItemsPorVales({ supabase, vales })
  if (errorItems) return { pedidos: [], error: errorItems }

  const itemsPorVale = (items || []).reduce((mapa, item) => {
    mapa[item.vale_id] = [...(mapa[item.vale_id] || []), item]
    return mapa
  }, {})

  return {
    pedidos: vales.map((vale) => ({
      ...vale,
      items: deduplicarItemsValeBodega(itemsPorVale[vale.id] || []),
    })),
    error: null,
  }
}

export async function cargarItemsRetiradosBodegaPorSerie({
  supabase,
  serie,
}) {
  const serieLimpia = String(serie || '').trim()
  if (!serieLimpia) return { items: [], vales: [], error: null }

  const { data: vales, error } = await supabase
    .from('vales_bodega')
    .select('id, fecha, serie, bodega, solicitante_id, solicitante_nombre, tipo_ingreso, estado_bodega, fecha_entrega_bodega')
    .eq('serie', serieLimpia)
    .eq('tipo_ingreso', 'pedido_app')
    .eq('estado_bodega', 'entregado')
    .order('fecha_entrega_bodega', { ascending: true, nullsFirst: false })

  if (error) return { items: [], vales: [], error }
  if (!vales?.length) return { items: [], vales: [], error: null }

  const { items, error: errorItems } = await cargarItemsPorVales({ supabase, vales })
  return {
    items: errorItems ? [] : items,
    vales,
    error: errorItems,
  }
}

export async function cargarResumenOperacionalMensual({
  supabase,
  periodos = [],
  bodega = '',
}) {
  if (!periodos.length) return { resumen: [], error: null }

  let consulta = supabase
    .from('resumen_operacional_mensual')
    .select('periodo, bodega, categoria, codigo, descripcion, cantidad, actualizado_en')
    .in('periodo', periodos)
    .in('categoria', ['material', 'pedido'])
    .order('periodo', { ascending: true })
    .order('categoria', { ascending: true })
    .order('codigo', { ascending: true })

  if (bodega) consulta = consulta.in('bodega', [bodega, 'general'])
  const { data, error } = await consulta
  return { resumen: data || [], error }
}

async function cargarValesBodegaCabeceraPorRango({
  supabase,
  fechaInicio,
  fechaFin,
  bodega = 'bayona',
}) {
  let { data, error } = await supabase
    .from('vales_bodega')
    .select('id, fecha, serie, bodega, solicitante_id, solicitante_nombre, tipo_ingreso, estado_bodega, vale_origen_id')
    .eq('bodega', bodega)
    .gte('fecha', fechaInicio)
    .lt('fecha', fechaFin)

  if (error?.message?.includes('vale_origen_id') || error?.message?.includes('estado_bodega')) {
    ;({ data, error } = await supabase
      .from('vales_bodega')
      .select('id, fecha, serie, bodega, solicitante_id, solicitante_nombre, tipo_ingreso')
      .eq('bodega', bodega)
      .gte('fecha', fechaInicio)
      .lt('fecha', fechaFin))
  }

  if (error?.message?.includes('serie')) {
    ;({ data, error } = await supabase
      .from('vales_bodega')
      .select('id, fecha, solicitante_id, solicitante_nombre, tipo_ingreso')
      .eq('bodega', bodega)
      .gte('fecha', fechaInicio)
      .lt('fecha', fechaFin))
  }

  if (error?.message?.includes('solicitante') || error?.message?.includes('tipo_ingreso')) {
    ;({ data, error } = await supabase
      .from('vales_bodega')
      .select('id, fecha')
      .eq('bodega', bodega)
      .gte('fecha', fechaInicio)
      .lt('fecha', fechaFin))
  }

  return {
    vales: data || [],
    error,
  }
}

async function cargarItemsPorVales({
  supabase,
  vales = [],
}) {
  const ids = vales.map((vale) => vale.id).filter(Boolean)
  if (ids.length === 0) return { items: [], error: null }

  async function consultarPaginado(columnas) {
    const todos = []
    const tamanoGrupo = 100
    const tamanoPagina = 1000

    for (let inicioGrupo = 0; inicioGrupo < ids.length; inicioGrupo += tamanoGrupo) {
      const idsGrupo = ids.slice(inicioGrupo, inicioGrupo + tamanoGrupo)
      let desde = 0
      while (true) {
        const { data: pagina, error: errorPagina } = await supabase
          .from('vales_bodega_items')
          .select(columnas)
          .in('vale_id', idsGrupo)
          .order('id', { ascending: true })
          .range(desde, desde + tamanoPagina - 1)

        if (errorPagina) return { data: [], error: errorPagina }
        todos.push(...(pagina || []))
        if ((pagina || []).length < tamanoPagina) break
        desde += tamanoPagina
      }
    }

    return { data: todos, error: null }
  }

  let { data, error } = await consultarPaginado(
    'id, vale_id, fecha, serie, material_vale, material_balance, cantidad, solicitante_id, solicitante_nombre, tipo_ingreso'
  )

  if (error?.message?.includes('serie')) {
    ;({ data, error } = await consultarPaginado(
      'id, vale_id, fecha, material_vale, material_balance, cantidad, solicitante_id, solicitante_nombre, tipo_ingreso'
    ))
  }

  if (error?.message?.includes('solicitante') || error?.message?.includes('tipo_ingreso')) {
    ;({ data, error } = await consultarPaginado(
      'id, vale_id, fecha, material_vale, material_balance, cantidad'
    ))
  }

  if (error) return { items: [], error }

  const valesPorId = Object.fromEntries(vales.map((vale) => [vale.id, vale]))
  const items = (data || []).map((item) => {
    const vale = valesPorId[item.vale_id] || {}
    return {
      ...item,
      fecha: item.fecha || vale.fecha || '',
      serie: item.serie || vale.serie || '',
      solicitante_id: item.solicitante_id || vale.solicitante_id || null,
      solicitante_nombre: item.solicitante_nombre || vale.solicitante_nombre || '',
      tipo_ingreso: item.tipo_ingreso || vale.tipo_ingreso || '',
    }
  })

  return {
    items,
    error: null,
  }
}

const columnasDetalleVale = 'id, fecha, serie, bodega, archivo_nombre, usuario_nombre, solicitante_id, solicitante_nombre, tipo_ingreso, observacion, estado_bodega, fecha_entrega_bodega, entregado_por, created_at'

async function consultarValeConCorrelativo(consultar) {
  let resultado = await consultar(`${columnasDetalleVale}, numero_vale, vale_origen_id, entrega_registrada, tiene_devoluciones_vinculadas`)
  if (/vale_origen_id|entrega_registrada|tiene_devoluciones_vinculadas/.test(resultado.error?.message || '')) {
    resultado = await consultar(`${columnasDetalleVale}, numero_vale`)
  }
  if (resultado.error?.message?.includes('numero_vale')) return consultar(columnasDetalleVale)
  return resultado
}

export async function cargarValesBodegaDia({
  supabase,
  fecha,
  bodega = 'bayona',
}) {
  let { data: vales, error: errorVales } = await consultarValeConCorrelativo((columnas) => supabase
    .from('vales_bodega')
    .select(columnas)
    .eq('bodega', bodega)
    .eq('fecha', fecha)
    .order('created_at', { ascending: false }))

  if (errorVales?.message?.includes('estado_bodega') || errorVales?.message?.includes('fecha_entrega_bodega') || errorVales?.message?.includes('entregado_por')) {
    ;({ data: vales, error: errorVales } = await supabase
      .from('vales_bodega')
      .select('id, fecha, serie, archivo_nombre, usuario_nombre, solicitante_id, solicitante_nombre, tipo_ingreso, observacion, created_at')
      .eq('bodega', bodega)
      .eq('fecha', fecha)
      .order('created_at', { ascending: false }))
  }

  if (errorVales?.message?.includes('serie')) {
    ;({ data: vales, error: errorVales } = await supabase
      .from('vales_bodega')
      .select('id, fecha, archivo_nombre, usuario_nombre, solicitante_id, solicitante_nombre, tipo_ingreso, observacion, created_at')
      .eq('bodega', bodega)
      .eq('fecha', fecha)
      .order('created_at', { ascending: false }))
  }

  if (errorVales?.message?.includes('solicitante') || errorVales?.message?.includes('tipo_ingreso')) {
    ;({ data: vales, error: errorVales } = await supabase
      .from('vales_bodega')
      .select('id, fecha, archivo_nombre, usuario_nombre, observacion, created_at')
      .eq('bodega', bodega)
      .eq('fecha', fecha)
      .order('created_at', { ascending: false }))
  }

  if (errorVales?.message?.includes('observacion')) {
    ;({ data: vales, error: errorVales } = await supabase
      .from('vales_bodega')
      .select('id, fecha, archivo_nombre, usuario_nombre, created_at')
      .eq('bodega', bodega)
      .eq('fecha', fecha)
      .order('created_at', { ascending: false }))
  }

  if (errorVales) {
    return {
      vales: [],
      error: errorVales,
    }
  }

  const ids = (vales || []).map((vale) => vale.id)
  if (ids.length === 0) {
    return {
      vales: [],
      error: null,
    }
  }

  let { data: items, error: errorItems } = await supabase
    .from('vales_bodega_items')
    .select('id, vale_id, serie, material_vale, material_balance, cantidad, solicitante_id, solicitante_nombre, tipo_ingreso')
    .in('vale_id', ids)

  if (errorItems?.message?.includes('serie')) {
    ;({ data: items, error: errorItems } = await supabase
      .from('vales_bodega_items')
      .select('id, vale_id, material_vale, material_balance, cantidad, solicitante_id, solicitante_nombre, tipo_ingreso')
      .in('vale_id', ids))
  }

  if (errorItems?.message?.includes('solicitante') || errorItems?.message?.includes('tipo_ingreso')) {
    ;({ data: items, error: errorItems } = await supabase
      .from('vales_bodega_items')
      .select('id, vale_id, material_vale, material_balance, cantidad')
      .in('vale_id', ids))
  }

  if (errorItems) {
    return {
      vales: (vales || []).map((vale) => ({ ...vale, items: [] })),
      error: errorItems,
    }
  }

  const itemsPorVale = (items || []).reduce((mapa, item) => {
    mapa[item.vale_id] = [...(mapa[item.vale_id] || []), item]
    return mapa
  }, {})

  return {
    vales: (vales || []).map((vale) => ({
      ...vale,
      items: vale.vale_origen_id ? itemsPorVale[vale.id] || [] : deduplicarItemsValeBodega(itemsPorVale[vale.id] || []),
    })),
    error: null,
  }
}

export async function cargarValeBodegaPorId({ supabase, id, conservarDetalleOriginal = false }) {
  if (!id) return { vale: null, error: new Error('Falta el pedido') }

  const { data: vale, error: errorVale } = await consultarValeConCorrelativo((columnas) => supabase
    .from('vales_bodega')
    .select(columnas)
    .eq('id', id)
    .maybeSingle())

  if (errorVale || !vale) return { vale: null, error: errorVale }

  const { data: items, error: errorItems } = await supabase
    .from('vales_bodega_items')
    .select('id, vale_id, serie, material_vale, material_balance, cantidad, solicitante_id, solicitante_nombre, tipo_ingreso')
    .eq('vale_id', id)

  if (errorItems) return { vale: null, error: errorItems }
  return {
    vale: {
      ...vale,
      items: conservarDetalleOriginal || vale.vale_origen_id ? (items || []) : deduplicarItemsValeBodega(items || []),
    },
    error: null,
  }
}

export async function cargarDevolucionesVinculadasPendientes({ supabase, bodega }) {
  const { data: vales, error } = await supabase.from('vales_bodega')
    .select(`${columnasDetalleVale}, numero_vale, vale_origen_id`)
    .eq('bodega', bodega)
    .eq('tipo_ingreso', 'devolucion_app')
    .eq('estado_bodega', 'pendiente')
    .not('vale_origen_id', 'is', null)
    .order('created_at', { ascending: false })
    .limit(100)
  if (error || !vales?.length) return { vales: [], error }

  const { items, error: errorItems } = await cargarItemsPorVales({ supabase, vales })
  if (errorItems) return { vales: [], error: errorItems }
  return { vales: vales.map((vale) => ({ ...vale, items: items.filter((item) => item.vale_id === vale.id) })), error: null }
}

export async function cargarMisPedidosBodega({
  supabase,
  usuarioId,
  limite = 100,
}) {
  if (!usuarioId) return { pedidos: [], error: new Error('Falta el usuario para consultar sus pedidos') }

  const { data: vales, error } = await consultarValeConCorrelativo((columnas) => supabase
    .from('vales_bodega')
    .select(columnas)
    .eq('tipo_ingreso', 'pedido_app')
    .eq('solicitante_id', usuarioId)
    .order('created_at', { ascending: false })
    .limit(limite))

  if (error) return { pedidos: [], error }
  if (!vales?.length) return { pedidos: [], error: null }

  const { items, error: errorItems } = await cargarItemsPorVales({ supabase, vales })
  if (errorItems) return { pedidos: [], error: errorItems }

  const itemsPorVale = (items || []).reduce((mapa, item) => {
    mapa[item.vale_id] = [...(mapa[item.vale_id] || []), item]
    return mapa
  }, {})

  return {
    pedidos: vales.map((vale) => ({
      ...vale,
      items: deduplicarItemsValeBodega(itemsPorVale[vale.id] || []),
    })),
    error: null,
  }
}

export async function guardarValeBodega({
  supabase,
  fecha,
  archivoNombre,
  usuarioNombre,
  serie,
  solicitanteId,
  solicitanteNombre,
  tipoIngreso = 'archivo',
  observacion = '',
  estadoBodega = '',
  bodega = 'bayona',
  items,
}) {
  const { data: vale, error: errorVale } = await supabase
    .from('vales_bodega')
    .insert([{
      fecha,
      bodega,
      serie: serie || '',
      archivo_nombre: archivoNombre || '',
      usuario_nombre: usuarioNombre || '',
      solicitante_id: solicitanteId || null,
      solicitante_nombre: solicitanteNombre || '',
      tipo_ingreso: tipoIngreso || 'archivo',
      observacion: observacion || '',
      estado_bodega: estadoBodega || 'pendiente',
    }])
    .select('id')
    .single()

  if (errorVale) {
    return {
      vale: null,
      error: errorVale,
      etapa: 'vale',
    }
  }

  const { error: errorItems } = await supabase
    .from('vales_bodega_items')
    .insert(items.map((item) => ({
      vale_id: vale.id,
      fecha,
      serie: serie || '',
      solicitante_id: solicitanteId || null,
      solicitante_nombre: solicitanteNombre || '',
      tipo_ingreso: tipoIngreso || 'archivo',
      ...item,
    })))

  if (errorItems) {
    return {
      vale,
      error: errorItems,
      etapa: 'items',
    }
  }

  return {
    vale,
    error: null,
    etapa: null,
  }
}

function deduplicarItemsValeBodega(items = []) {
  const vistos = new Set()
  const resultado = []

  for (const item of items) {
    const materialVale = String(item.material_vale || '').trim()
    const materialBalance = String(item.material_balance || materialVale).trim()
    const cantidad = Number(item.cantidad || 0)
    const clave = [
      normalizarTextoValeBodega(materialVale),
      normalizarTextoValeBodega(materialBalance),
      cantidad,
    ].join('|')

    if (!materialBalance || cantidad <= 0 || vistos.has(clave)) continue
    vistos.add(clave)
    resultado.push(item)
  }

  return resultado
}

function consolidarItemsParaGuardar(items = []) {
  const agrupados = new Map()
  for (const item of items) {
    const codigo = String(item.material_vale || item.material_balance || '').trim()
    const descripcion = String(item.material_balance || item.material_vale || '').trim()
    const cantidad = Number(item.cantidad || 0)
    if (!descripcion || cantidad <= 0) continue

    const clave = normalizarTextoValeBodega(codigo || descripcion)
    const anterior = agrupados.get(clave)
    agrupados.set(clave, anterior
      ? { ...anterior, cantidad: Number(anterior.cantidad || 0) + cantidad }
      : { ...item, material_vale: codigo, material_balance: descripcion, cantidad })
  }
  return [...agrupados.values()]
}

function normalizarTextoValeBodega(valor = '') {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export async function actualizarItemsValeBodega({
  supabase,
  vale,
  items = [],
}) {
  if (!vale?.id) return { error: new Error('Falta el pedido para editar'), etapa: 'vale' }

  const filas = consolidarItemsParaGuardar(items)
    .map((item) => ({
      id: item.id || null,
      vale_id: vale.id,
      fecha: vale.fecha || item.fecha || '',
      serie: vale.serie || item.serie || '',
      solicitante_id: vale.solicitante_id || item.solicitante_id || null,
      solicitante_nombre: vale.solicitante_nombre || item.solicitante_nombre || '',
      tipo_ingreso: vale.tipo_ingreso || item.tipo_ingreso || 'pedido_app',
      material_vale: String(item.material_vale || item.material_balance || '').trim(),
      material_balance: String(item.material_balance || item.material_vale || '').trim(),
      cantidad: Number(item.cantidad || 0),
    }))
    .filter((item) => item.material_balance && item.cantidad > 0)

  if (filas.length === 0) {
    return { error: new Error('Debes dejar al menos un material con cantidad'), etapa: 'items' }
  }

  const { data: itemsActuales, error: errorConsultar } = await supabase
    .from('vales_bodega_items')
    .select('id')
    .eq('vale_id', vale.id)

  if (errorConsultar) {
    return { error: errorConsultar, etapa: 'consultar_items' }
  }

  const { data: itemsEliminados, error: errorEliminar } = await supabase
    .from('vales_bodega_items')
    .delete()
    .eq('vale_id', vale.id)
    .select('id')

  if (errorEliminar) {
    return { error: errorEliminar, etapa: 'eliminar_items' }
  }

  if ((itemsEliminados || []).length < (itemsActuales || []).length) {
    return {
      error: new Error('Supabase no eliminó los materiales anteriores del pedido. Revisa la política DELETE de vales_bodega_items para el rol bodega. No se insertaron filas nuevas para evitar duplicados.'),
      etapa: 'eliminar_items',
    }
  }

  const filasInsertar = filas.map(({ id, ...fila }) => fila)
  const { data: itemsGuardados, error: errorInsertar } = await supabase
    .from('vales_bodega_items')
    .insert(filasInsertar)
    .select('id, vale_id, fecha, serie, material_vale, material_balance, cantidad, solicitante_id, solicitante_nombre, tipo_ingreso')

  if (errorInsertar) {
    return { error: errorInsertar, etapa: 'insertar_items' }
  }

  return { error: null, etapa: null, items: itemsGuardados || filasInsertar }
}

export async function actualizarDatosValeBodega({
  supabase,
  valeId,
  serie,
  observacion,
}) {
  if (!valeId) return { vale: null, error: new Error('Falta el pedido para editar'), etapa: 'vale' }

  const { data, error } = await supabase.rpc('editar_datos_vale_bodega', {
    p_vale_id: valeId,
    p_serie: String(serie || '').trim(),
    p_observacion: String(observacion || '').trim(),
  })

  return {
    vale: data || null,
    error,
    etapa: error ? 'datos_vale' : null,
  }
}

async function completarDatosValeEnItems({
  supabase,
  items = [],
}) {
  const idsVale = [...new Set(items
    .filter((item) => item.vale_id && (!item.solicitante_nombre || !item.serie || !item.tipo_ingreso))
    .map((item) => item.vale_id))]

  if (idsVale.length === 0) return items

  let { data: vales, error } = await supabase
    .from('vales_bodega')
    .select('id, serie, solicitante_id, solicitante_nombre, tipo_ingreso')
    .in('id', idsVale)

  if (error?.message?.includes('serie')) {
    ;({ data: vales, error } = await supabase
      .from('vales_bodega')
      .select('id, solicitante_id, solicitante_nombre, tipo_ingreso')
      .in('id', idsVale))
  }

  if (error?.message?.includes('solicitante') || error?.message?.includes('tipo_ingreso')) {
    ;({ data: vales, error } = await supabase
      .from('vales_bodega')
      .select('id')
      .in('id', idsVale))
  }

  if (error) return items

  const valesPorId = Object.fromEntries((vales || []).map((vale) => [vale.id, vale]))

  return items.map((item) => {
    const vale = valesPorId[item.vale_id] || {}
    return {
      ...item,
      serie: item.serie || vale.serie || '',
      solicitante_id: item.solicitante_id || vale.solicitante_id || null,
      solicitante_nombre: item.solicitante_nombre || vale.solicitante_nombre || '',
      tipo_ingreso: item.tipo_ingreso || vale.tipo_ingreso || '',
    }
  })
}
