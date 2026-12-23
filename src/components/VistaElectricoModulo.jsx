import { useId } from 'react'

function VistaElectricoModulo({
  serieEditada,
  tipoEditado,
  proyectoEditado,
  notaEditada,
  setNotaEditada,
  onGuardarNota,
  children,
}) {
  const notaId = useId()

  return (
    <>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
          gap: '10px 18px',
          textAlign: 'left',
          marginBottom: '12px',
        }}
      >
        <div><strong>Serie:</strong> {serieEditada}</div>
        <div><strong>Tipo:</strong> {tipoEditado}</div>
        <div style={{ gridColumn: '1 / -1' }}>
          <strong>Proyecto:</strong> {proyectoEditado}
        </div>
      </div>

      <div style={{ marginBottom: '12px', textAlign: 'left' }}>
        <label htmlFor={notaId}><strong>Nota:</strong></label>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 44px', gap: '8px', alignItems: 'start', marginTop: '5px' }}>
          <textarea
            id={notaId}
            value={notaEditada}
            onChange={(e) => setNotaEditada(e.target.value)}
            rows={3}
            style={{ width: '100%', minWidth: 0, padding: '8px', resize: 'vertical', boxSizing: 'border-box' }}
          />
          <button
            type="button"
            onClick={onGuardarNota}
            aria-label="Guardar nota"
            title="Guardar nota"
            style={{ display: 'grid', placeItems: 'center', width: '44px', height: '44px', padding: 0, borderRadius: '6px', border: '1px solid #67a96c', background: '#2e7d32', color: 'white', cursor: 'pointer' }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12l4 4v12a2 2 0 0 1-2 2Z" />
              <path d="M7 3v6h9V3M7 21v-8h10v8" />
            </svg>
          </button>
        </div>
      </div>

      {children}
    </>
  )
}

export default VistaElectricoModulo
