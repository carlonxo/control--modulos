export function esErrorCargaVista(error) {
  return /failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed|loading chunk [^ ]+ failed|unable to preload css/i
    .test(String(error?.message || ''))
}

export function obtenerEntradaCompilada(documento, urlPagina) {
  const pagina = new URL(urlPagina)
  for (const script of documento.querySelectorAll('script[type="module"][src]')) {
    const entrada = new URL(script.getAttribute('src'), pagina)
    if (entrada.origin === pagina.origin && /\/assets\/index-[\w-]+\.js$/.test(entrada.pathname)) return entrada.pathname
  }
  return null
}

export async function comprobarNuevaVersion({ documento, url, solicitar, analizarHtml }) {
  try {
    const entradaActual = obtenerEntradaCompilada(documento, url)
    if (!entradaActual) return false
    const respuesta = await solicitar(url)
    if (!respuesta.ok || (respuesta.url && new URL(respuesta.url).origin !== new URL(url).origin)) return false
    const nuevaEntrada = obtenerEntradaCompilada(analizarHtml(await respuesta.text()), respuesta.url || url)
    return Boolean(nuevaEntrada && nuevaEntrada !== entradaActual)
  } catch {
    return false
  }
}
