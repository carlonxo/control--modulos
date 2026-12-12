import { useEffect, useEffectEvent, useState } from 'react'
import { etiquetaNumeroValeBodega } from '../utils/numeroValeBodega'

const fmt = (valor) => Number(valor || 0).toLocaleString('es-CL')
const fechaRecepcion = (valor) => valor
  ? new Date(valor).toLocaleString('es-CL', { timeZone: 'America/Santiago', dateStyle: 'short', timeStyle: 'short' })
  : ''

export function PanelAnulacionesPendientes({ onGestionar, onAbrirVale, revision }) {
  const [solicitudes, setSolicitudes] = useState(null)
  const [error, setError] = useState('')
  const consultar = useEffectEvent(() => onGestionar('listarAnulaciones'))

  useEffect(() => {
    let vigente = true
    consultar().then((filas) => {
      if (vigente) { setSolicitudes(filas); setError('') }
    }).catch((e) => { if (vigente) setError(e.message) })
    return () => { vigente = false }
  }, [revision])

  return (
    <section className="gestion-entrega-vale">
      <h3>Anulaciones pendientes</h3>
      {error ? <p role="alert">{error}</p> : !solicitudes ? <p>Cargando solicitudes…</p> :
        !solicitudes.length ? <p>No hay anulaciones pendientes.</p> :
          solicitudes.map((solicitud) => (
            <button type="button" className="gestion-vale-solicitud" key={solicitud.id} onClick={() => onAbrirVale(solicitud.vale_id)}>
              <strong>{etiquetaNumeroValeBodega(solicitud.numero_vale) || 'Vale'} · {solicitud.serie || 'Sin serie'} · {solicitud.bodega}</strong>
              <span>{solicitud.solicitante}: {solicitud.motivo}</span>
            </button>
          ))}
    </section>
  )
}

export default function GestionEntregaVale({ valeId, puedeDevolver, puedeSolicitarAnulacion, puedeResolver, onGestionar, onAnulado, onRevision }) {
  const [gestion, setGestion] = useState(null)
  const [modo, setModo] = useState('')
  const [motivo, setMotivo] = useState('')
  const [cantidades, setCantidades] = useState({})
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const consultar = useEffectEvent(() => onGestionar('consultar', { valeId }))

  useEffect(() => {
    let vigente = true
    consultar().then((datos) => {
      if (vigente) setGestion(datos)
    }).catch((e) => { if (vigente) setError(e.message) })
    return () => { vigente = false }
  }, [valeId])

  async function guardar(evento) {
    evento.preventDefault()
    if (guardando || motivo.trim().length < 3) return
    const items = disponibles.flatMap((item) => {
      const cantidad = Number(cantidades[item.item_id] || 0)
      return cantidad > 0 ? [{ item_id: item.item_id, cantidad }] : []
    })
    if (modo === 'devolver' && !items.length) {
      setError('Ingresa la cantidad de al menos un material.')
      return
    }
    setGuardando(true)
    setError('')
    try {
      const accion = modo === 'devolver' ? 'devolver' : modo === 'anular' ? 'solicitarAnulacion' : 'resolverAnulacion'
      const aprobar = modo === 'aprobar'
      await onGestionar(accion, { valeId, motivo: motivo.trim(), items, solicitudId: anulacion?.id, aprobar })
      setModo('')
      setMotivo('')
      setCantidades({})
      onRevision?.()
      if (aprobar) onAnulado?.()
      setGestion(await onGestionar('consultar', { valeId }))
    } catch (e) {
      setError(e.message)
    } finally {
      setGuardando(false)
    }
  }

  const anulacion = gestion?.anulacion
  const pendiente = anulacion?.estado === 'pendiente'
  const entregado = gestion?.estado_bodega === 'entregado'
  const items = gestion?.items || []
  const disponibles = items.filter((item) => Number(item.disponible) > 0)
  const devoluciones = gestion?.devoluciones || []
  const recibido = items.some((item) => Number(item.recibido) > 0)
  const recibidoTotal = items.length > 0 && items.every((item) => Number(item.recibido) >= Number(item.entregado))
  const abrir = (opcion) => { setError(''); setMotivo(''); setCantidades({}); setModo(opcion) }

  return (
    <section className="gestion-entrega-vale">
      <h4>Devoluciones y anulación</h4>
      {!gestion && !error && <p>Cargando información del vale…</p>}
      {error && <p className="gestion-vale-error" role="alert">{error}</p>}
      {recibido && <p><strong>{recibidoTotal ? 'Devolución total recibida' : 'Devolución parcial recibida'}</strong></p>}
      {devoluciones.map((devolucion) => (
        <p key={devolucion.id}>
          Devolución {etiquetaNumeroValeBodega(devolucion.numero_vale)} · {devolucion.fecha} ·{' '}
          {devolucion.estado === 'entregado' ? `Recibida por ${devolucion.recibido_por || 'Bodega'}` : 'Pendiente de recepción'}
          {devolucion.estado === 'entregado' && devolucion.recibido_en ? ` · ${fechaRecepcion(devolucion.recibido_en)}` : ''}
        </p>
      ))}
      {anulacion && (
        <p>
          Anulación {pendiente ? 'pendiente de aprobación' : anulacion.estado}: {anulacion.motivo} · {anulacion.solicitante_nombre}
          {anulacion.responsable_nombre ? ` · Resolvió: ${anulacion.responsable_nombre} (${anulacion.motivo_resolucion || ''})` : ''}
        </p>
      )}
      {!modo && (
        <div className="gestion-vale-acciones">
          {puedeDevolver && entregado && !pendiente && disponibles.length > 0 &&
            <button type="button" onClick={() => abrir('devolver')}>Registrar devolución</button>}
          {puedeSolicitarAnulacion && entregado && !pendiente && !devoluciones.length &&
            (gestion.entrega_registrada
              ? <button type="button" onClick={() => abrir('anular')}>Solicitar anulación de entrega</button>
              : <p>Este vale histórico no tiene un registro exacto del descuento. No se puede anular automáticamente.</p>)}
          {puedeResolver && pendiente && <>
            <button type="button" onClick={() => abrir('aprobar')}>Aprobar anulación</button>
            <button type="button" onClick={() => abrir('rechazar')}>Rechazar anulación</button>
          </>}
        </div>
      )}
      {modo && (
        <form onSubmit={guardar}>
          {modo === 'devolver' ? (
            <>
              <p>Indica lo que devolverás. El stock solo cambia cuando Bodega confirme la recepción.</p>
              <button type="button" disabled={guardando} onClick={() => setCantidades(Object.fromEntries(disponibles.map((item) => [item.item_id, item.disponible])))}>
                Devolver todo lo disponible
              </button>
              {disponibles.map((item) => (
                <label key={item.item_id} className="gestion-vale-material">
                  <span>{item.material || item.codigo} <small>Disponible: {fmt(item.disponible)}</small></span>
                  <input type="number" step="any" min="0" max={item.disponible} inputMode="decimal" value={cantidades[item.item_id] ?? ''}
                    disabled={guardando} onChange={(e) => setCantidades((actual) => ({ ...actual, [item.item_id]: e.target.value }))} placeholder="0" />
                </label>
              ))}
            </>
          ) : modo === 'anular' || modo === 'aprobar' ? (
            <p>{modo === 'aprobar'
              ? 'Aprueba solo si el material nunca salió y no se repuso por otra vía. Se revertirá el descuento registrado.'
              : 'Usa esta opción solo si el material nunca salió. La solicitud no modifica el inventario hasta que un administrador la apruebe.'}</p>
          ) : <p>El rechazo deja la entrega y el stock como están.</p>}
          <label className="gestion-vale-motivo">
            Motivo
            <textarea required minLength={3} maxLength={500} rows={2} disabled={guardando} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          </label>
          <div className="gestion-vale-acciones">
            <button type="button" disabled={guardando} onClick={() => abrir('')}>Cancelar</button>
            <button type="submit" disabled={guardando || motivo.trim().length < 3}>{guardando ? 'Guardando…' :
              modo === 'devolver' ? 'Solicitar devolución' : modo === 'anular' ? 'Enviar a aprobación' :
                modo === 'aprobar' ? 'Confirmar anulación' : 'Confirmar rechazo'}</button>
          </div>
        </form>
      )}
    </section>
  )
}
