const esObjeto = (valor) => valor !== null && typeof valor === 'object' && !Array.isArray(valor)

export function claveBorradorProtocolo(usuarioId, planta, origen, moduloId) {
  if (!usuarioId || !moduloId) return ''
  const destino = origen === 'manual' && String(moduloId).startsWith('manual-nuevo-') ? 'nuevo' : moduloId
  return `control-modulos:borrador-protocolo:v1:${JSON.stringify([usuarioId, planta, origen, destino])}`
}

export function cambiosBorradorProtocolo(base, datos) {
  const campos = Object.fromEntries(Object.entries(datos).filter(([campo, valor]) => (
    campo !== 'detalleMateriales' && (typeof valor === 'string' || typeof valor === 'boolean') && valor !== base[campo]
  )))
  const materiales = {}
  for (const [item, detalle] of Object.entries(datos.detalleMateriales || {})) {
    const cambios = Object.fromEntries(['mantencion', 'modificacion']
      .filter((tipo) => typeof detalle?.[tipo] === 'string' && detalle[tipo] !== (base.detalleMateriales?.[item]?.[tipo] ?? ''))
      .map((tipo) => [tipo, detalle[tipo]]))
    if (Object.keys(cambios).length) materiales[item] = cambios
  }
  return Object.keys(campos).length || Object.keys(materiales).length ? { campos, materiales } : null
}

export function leerBorradorProtocolo(almacen, clave) {
  const borrador = JSON.parse(almacen.getItem(clave))
  return esObjeto(borrador?.campos) && esObjeto(borrador?.materiales) ? borrador : null
}

export function recuperarBorradorProtocolo(base, borrador, {
  incluirMateriales = true,
  itemsPermitidos = Object.keys(base.detalleMateriales || {}),
} = {}) {
  const campos = Object.fromEntries(Object.entries(borrador.campos).filter(([campo, valor]) => (
    Object.hasOwn(base, campo) && (typeof valor === 'string' || typeof valor === 'boolean')
  )))
  const detalleMateriales = { ...base.detalleMateriales }
  if (incluirMateriales) {
    for (const [item, cambios] of Object.entries(borrador.materiales)) {
      if (!itemsPermitidos.includes(item) || !esObjeto(cambios)) continue
      detalleMateriales[item] = { ...detalleMateriales[item] }
      for (const tipo of ['mantencion', 'modificacion']) {
        if (typeof cambios[tipo] === 'string') detalleMateriales[item][tipo] = cambios[tipo]
      }
    }
  }
  return { ...base, ...campos, detalleMateriales }
}
