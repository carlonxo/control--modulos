import { useEffect, useEffectEvent, useRef, useState } from 'react'

function mensajeErrorCamara(error) {
  if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') {
    return 'No se concedió acceso a la cámara. Revisa los permisos del sitio o escribe el código.'
  }
  if (error?.name === 'NotFoundError' || error?.name === 'NotReadableError') {
    return 'La cámara no está disponible. Puedes escribir el código o usar el lector físico.'
  }
  return 'No se pudo iniciar la cámara. Cierra este recuadro y vuelve a intentar o escribe el código.'
}

export default function EscanerCamaraBodega({ onCodigo, onCerrar }) {
  const videoRef = useRef(null)
  const [estado, setEstado] = useState({ texto: 'Abriendo cámara…', error: false })
  const entregarCodigo = useEffectEvent(onCodigo)

  useEffect(() => {
    let activa = true
    let leido = false
    let stream
    let controles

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
        controles = await new BrowserMultiFormatReader().decodeFromStream(stream, videoRef.current, (resultado) => {
          if (!activa || leido || !resultado) return
          const codigo = resultado.getText().trim()
          if (!codigo) return
          leido = true
          detener()
          entregarCodigo(codigo)
        })
        if (!activa || leido) detener()
        else setEstado({ error: false, texto: 'Apunta al código de barras. Se registrará una sola lectura.' })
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
  }, [])

  return (
    <div className="bodega-escaner-camara">
      <p role={estado.error ? 'alert' : 'status'}>{estado.texto}</p>
      <video ref={videoRef} autoPlay playsInline muted hidden={estado.error} aria-label="Vista de la cámara" />
      <button type="button" onClick={onCerrar}>Cerrar cámara</button>
    </div>
  )
}
