// A brief focus loss is not enough to count the same label again.
export function crearFiltroLecturasCamara({ ausenciaMs = 1000, muestrasMinimas = 4 } = {}) {
  const registrados = new Set()
  let ausenciaDesde = null
  let muestrasSinCodigo = 0

  return function aceptarLectura(codigo, ahora, permitido = true) {
    if (!codigo) {
      ausenciaDesde ??= ahora
      muestrasSinCodigo += 1
      if (muestrasSinCodigo >= muestrasMinimas && ahora - ausenciaDesde >= ausenciaMs) {
        registrados.clear()
      }
      return false
    }

    ausenciaDesde = null
    muestrasSinCodigo = 0
    if (!permitido || registrados.has(codigo)) return false
    registrados.add(codigo)
    return true
  }
}
