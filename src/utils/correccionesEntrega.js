export function resumirCorreccionEntrega(antes = [], despues = []) {
  const materiales = new Map()

  function acumular(items, campo) {
    for (const item of items || []) {
      const codigo = String(item.codigo || '').trim()
      const material = String(item.material || '').trim()
      if (!codigo && !material) continue
      const clave = codigo ? `codigo:${codigo.toUpperCase()}` : `material:${material.toUpperCase()}`
      const cantidad = Number(item.cantidad)
      if (!Number.isFinite(cantidad)) continue
      const fila = materiales.get(clave) || { clave, codigo, material: '', antes: 0, despues: 0 }
      fila[campo] += cantidad
      if (material && (campo === 'despues' || !fila.material)) fila.material = material
      materiales.set(clave, fila)
    }
  }

  acumular(antes, 'antes')
  acumular(despues, 'despues')
  return [...materiales.values()]
    .filter((fila) => Math.abs(fila.antes - fila.despues) > Number.EPSILON * 4 * Math.max(Math.abs(fila.antes), Math.abs(fila.despues)))
    .map((fila) => ({ ...fila, material: fila.material || fila.codigo }))
    .sort((a, b) => a.material.localeCompare(b.material, 'es', { sensitivity: 'base' }))
}
