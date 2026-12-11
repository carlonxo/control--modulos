import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { crearFiltroLecturasCamara } from '../utils/lecturasCamaraBodega'

function mensajeErrorCamara(error) {
  if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') {
    return 'No se concedió acceso a la cámara. Revisa los permisos del sitio o escribe el código.'
  }
  if (error?.name === 'NotFoundError' || error?.name === 'NotReadableError') {
    return 'La cámara no está disponible. Puedes escribir el código o usar el lector físico.'
  }
  return 'No se pudo iniciar la cámara. Cierra este recuadro y vuelve a intentar o escribe el código.'
}

export default function EscanerCamaraBodega({ onCodigo, onCerrar, continuo = false, pausado = false }) {
  const videoRef = useRef(null)
  const [estado, setEstado] = useState({ texto: 'Abriendo cámara…', error: false })
  const entregarCodigo = useEffectEvent(onCodigo)
  const puedeLeer = useEffectEvent(() => !pausado)

  useEffect(() => {
    let activa = true
    let leido = false
    let procesando = false
    let stream
    let controles
    const aceptarLectura = crearFiltroLecturasCamara()

    function detener() {
      try {
        controles?.stop()
      } finally {
        stream?.getTracks().forEach((track) => track.stop())
      }
    }

    async function iniciar() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setEstado({ error: true, texto: 'Este navegador no permite usar la cámara aquí. Puedes ingresar el código manualmente.' })
        return
      }

      try {
        const { BrowserMultiFormatReader } = await import('@zxing/browser')
        if (!activa) return
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' } },
        })
        if (!activa) {
          detener()
          return
        }
        const lector = new BrowserMultiFormatReader(undefined, continuo
          ? { delayBetweenScanAttempts: 150, delayBetweenScanSuccess: 150 }
          : undefined)
        controles = await lector.decodeFromStream(stream, videoRef.current, (resultado, errorLectura) => {
          if (!activa || leido) return
          const codigo = resultado?.getText().trim() || ''
          if (continuo) {
            // Un código mal leído no equivale a un encuadre vacío.
            if (!codigo && errorLectura?.getKind?.() !== 'NotFoundException') {
              aceptarLectura(Symbol(), performance.now(), false)
              return
            }
            if (!aceptarLectura(codigo, performance.now(), !procesando && puedeLeer())) return
          } else {
            if (!codigo) return
            leido = true
            detener()
          }
          procesando = true
          void (async () => {
            try {
              await entregarCodigo(codigo)
            } catch (error) {
              console.error('No se pudo usar el código de la cámara', error)
            } finally {
              procesando = false
            }
          })()
        })
        if (!activa || leido) detener()
        else setEstado({
          error: false,
          texto: continuo
            ? 'Apunta a los códigos uno a uno. Para repetir un código, deja el encuadre sin etiquetas durante un segundo.'
            : 'Apunta al código de barras. Se registrará una sola lectura.',
        })
      } catch (error) {
        detener()
        if (activa && !leido) setEstado({ error: true, texto: mensajeErrorCamara(error) })
      }
    }

    iniciar()
    return () => {
      activa = false
      detener()
    }
  }, [continuo])

  return (
    <div className="bodega-escaner-camara">
      <p role={estado.error ? 'alert' : 'status'}>
        {!estado.error && pausado ? 'Lectura en pausa mientras se resuelve el ajuste del pedido.' : estado.texto}
      </p>
      <video ref={videoRef} autoPlay playsInline muted hidden={estado.error} aria-label="Vista de la cámara" />
      <button type="button" onClick={onCerrar}>Cerrar cámara</button>
    </div>
  )
}
