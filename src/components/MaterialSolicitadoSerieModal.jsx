import { useEffect, useEffectEvent, useId, useRef, useState } from 'react'
import { etiquetaNumeroValeBodega } from '../utils/numeroValeBodega'

const estados = {
  solicitado: 'Pendiente de aprobación',
  pendiente: 'Listo para retiro',
  entregado: 'Entregado',
  denegado: 'Denegado',
  anulado: 'Entrega anulada',
}
const cantidad = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 9 })

export default function MaterialSolicitadoSerieModal({ serie, onConsultar, onCerrar }) {
  const dialogo = useRef(null)
  const tituloId = useId()
  const [resultado, setResultado] = useState(null)
  const consultar = useEffectEvent(() => onConsultar())

  useEffect(() => {
    if (dialogo.current && !dialogo.current.open) dialogo.current.showModal()
  }, [])

  useEffect(() => {
    let vigente = true
    consultar().then((pedidos) => {
      if (vigente) setResultado({ pedidos })
    }).catch((error) => {
      if (vigente) setResultado({ error: error.message || 'No se pudo cargar el material solicitado.' })
    })
    return () => { vigente = false }
  }, [serie])

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={tituloId}
      onCancel={(e) => { e.preventDefault(); onCerrar() }}
      style={{ background: '#222', color: 'white', border: '1px solid #607580', borderRadius: '10px', padding: '16px', boxSizing: 'border-box', width: 'min(540px, calc(100% - 24px))', maxHeight: 'calc(100dvh - 24px)', overflowY: 'auto' }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
        <div>
          <h2 id={tituloId} style={{ margin: 0 }}>Material solicitado</h2>
          <p style={{ margin: '5px 0 12px', color: '#ccc' }}>Serie {serie} · Pedidos de este ingreso</p>
        </div>
        <button type="button" onClick={onCerrar} autoFocus>Cerrar</button>
      </div>
      {!resultado ? <p role="status">Cargando pedidos…</p>
        : resultado.error ? <p role="alert">{resultado.error}</p>
          : !resultado.pedidos.length ? <p>No hay pedidos asociados a este ingreso.</p>
            : resultado.pedidos.map((pedido) => (
              <section key={pedido.id} style={{ border: '1px solid #4d5e66', borderRadius: '8px', padding: '10px', marginBottom: '8px' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '6px' }}>
                  <strong>{etiquetaNumeroValeBodega(pedido.numero_vale) || 'Pedido'}{pedido.fecha ? ` · ${pedido.fecha.split('-').reverse().join('-')}` : ''}</strong>
                  <span>{estados[pedido.estado_bodega] || 'Estado no disponible'}</span>
                </div>
                {pedido.anterior_al_ingreso && <small style={{ display: 'block', marginTop: '4px', color: '#ffcc80' }}>Pedido antes del ingreso</small>}
                {pedido.items.length > 0 ? (
                  <ul style={{ margin: '8px 0 0', paddingInlineStart: '18px' }}>
                    {pedido.items.map((item) => (
                      <li key={item.id} style={{ overflowWrap: 'anywhere', marginBottom: '4px' }}>
                        {item.material_balance || 'Sin descripción'}
                        {' · '}<strong>{cantidad.format(Number(item.cantidad))}</strong>
                      </li>
                    ))}
                  </ul>
                ) : <p style={{ margin: '8px 0 0' }}>Sin detalle de materiales disponible.</p>}
              </section>
            ))}
    </dialog>
  )
}
