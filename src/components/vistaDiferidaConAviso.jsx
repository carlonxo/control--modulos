import { lazy, useState } from 'react'
import { comprobarNuevaVersion, esErrorCargaVista } from '../utils/versionAplicacion'

function AvisoCargaVista({ nuevaVersion }) {
  const [visible, setVisible] = useState(true)
  if (!visible) return null

  return (
    <aside className="aviso-carga-vista" role="status" onClick={(e) => e.stopPropagation()}>
      <h2>{nuevaVersion ? 'Hay una nueva versión disponible' : 'No se pudo cargar esta vista'}</h2>
      <p>{nuevaVersion
        ? 'Actualiza para volver a abrir esta vista. Si tienes cambios sin guardar, guárdalos primero.'
        : 'Revisa tu conexión. Puedes seguir usando la app y recargar cuando estés listo.'}</p>
      <div className="aviso-carga-vista-acciones">
        <button type="button" className="aviso-carga-vista-primario" onClick={() => window.location.reload()}>
          {nuevaVersion ? 'Actualizar aplicación' : 'Recargar aplicación'}
        </button>
        <button type="button" onClick={() => setVisible(false)}>Ahora no</button>
      </div>
    </aside>
  )
}

export function vistaDiferidaConAviso(importar) {
  return lazy(async () => {
    try {
      return await importar()
    } catch (error) {
      if (!esErrorCargaVista(error)) throw error

      const nuevaVersion = await comprobarNuevaVersion({
        documento: document,
        url: window.location.href,
        solicitar: (url) => fetch(url, {
          cache: 'no-store',
          credentials: 'same-origin',
          signal: AbortSignal.timeout(4000),
        }),
        analizarHtml: (html) => new DOMParser().parseFromString(html, 'text/html'),
      })
      return { default: () => <AvisoCargaVista nuevaVersion={nuevaVersion} /> }
    }
  })
}
