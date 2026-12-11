import { useEffect, useRef } from 'react'

export default function ExportarInventarioDialogo({ inventario, onExportar, onCerrar }) {
  const dialogoRef = useRef(null)
  const items = inventario.items
  const conStock = items.filter((item) => Number(item.saldoFinal) > 0)

  useEffect(() => {
    const dialogo = dialogoRef.current
    dialogo.showModal()
    return () => dialogo.close()
  }, [])

  return (
    <dialog
      ref={dialogoRef}
      className="exportar-inventario-dialogo"
      aria-labelledby="exportar-inventario-titulo"
      aria-describedby="exportar-inventario-descripcion"
      onClick={(evento) => evento.stopPropagation()}
      onCancel={(evento) => {
        evento.preventDefault()
        onCerrar()
      }}
    >
      <h2 id="exportar-inventario-titulo">Exportar inventario</h2>
      <p id="exportar-inventario-descripcion">Elige qué materiales incluir en el Excel.</p>
      <div className="exportar-inventario-opciones">
        <button type="button" onClick={() => onExportar(inventario, false)}>
          Inventario completo <small>{items.length.toLocaleString('es-CL')} materiales</small>
        </button>
        <button
          type="button"
          disabled={conStock.length === 0}
          onClick={() => onExportar({ ...inventario, items: conStock }, true)}
        >
          Solo con stock <small>{conStock.length.toLocaleString('es-CL')} materiales con saldo mayor a 0</small>
        </button>
      </div>
      <button type="button" onClick={onCerrar}>Cancelar</button>
    </dialog>
  )
}
