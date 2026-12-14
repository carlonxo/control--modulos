export const cantidadEntrega = (valor) => {
  const numero = Number(valor)
  return Number.isFinite(numero) ? Math.round(numero * 1e9) / 1e9 : 0
}

export function agruparDetalleEntrega(items, obtenerClave) {
  const grupos = new Map()
  for (const item of items) {
    const clave = obtenerClave(item)
    if (!clave) continue
    const grupo = grupos.get(clave) || { clave, item, cantidad: 0 }
    grupo.cantidad = cantidadEntrega(grupo.cantidad + cantidadEntrega(item.cantidad))
    grupos.set(clave, grupo)
  }
  return [...grupos.values()]
}

// Una lectura es para el material, no para cada fila duplicada del mismo material.
export function distribuirConfirmacionesEntrega(items, obtenerClave, escaneos) {
  const disponibles = new Map(agruparDetalleEntrega(items, obtenerClave).map(({ clave, cantidad }) => {
    const escaneado = cantidadEntrega(escaneos[clave] || 0)
    if (escaneado < 0 || escaneado > cantidad) {
      throw new Error('Las cantidades escaneadas superan el pedido. Revisa las lecturas antes de entregar.')
    }
    return [clave, escaneado]
  }))

  return items.flatMap((item) => {
    const clave = obtenerClave(item)
    const restante = disponibles.get(clave)
    if (!restante || cantidadEntrega(item.cantidad) <= 0) return []
    const escaneado = Math.min(restante, cantidadEntrega(item.cantidad))
    disponibles.set(clave, cantidadEntrega(restante - escaneado))
    return [{ id: item.id, escaneado }]
  })
}
