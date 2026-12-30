import { useEffect, useEffectEvent, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import EscanerCamaraBodega from './EscanerCamaraBodega'
import GestionEntregaVale, { PanelAnulacionesPendientes } from './GestionEntregaVale'
import { resumirCorreccionEntrega } from '../utils/correccionesEntrega'
import { agruparDetalleEntrega, cantidadEntrega, distribuirConfirmacionesEntrega } from '../utils/entregaConfirmada'
import { etiquetaNumeroValeBodega } from '../utils/numeroValeBodega'
import { fechaActualParaInformeMermas, obtenerRangoInformeMermas } from '../utils/periodosInformeMermas'

let contadorFilasEdicionPedido = 0

function IconoCamaraBodega() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M4 6h4l1.5-2h5L16 6h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  )
}

function crearIdFilaEdicionPedido(prefijo = 'fila') {
  contadorFilasEdicionPedido += 1
  return `${prefijo}-${Date.now()}-${contadorFilasEdicionPedido}`
}

const filaMovimientoVacia = {
  codigo: '',
  descripcion: '',
  unidad: '',
  stock: '',
  cantidad: '',
}

function BodegaModal({
  modoSoloBodega,
  puedeOperarBodega = false,
  puedeAdministrar,
  puedeVerPedidosHoy,
  puedeEditarPedidos,
  puedeEditarPedidosEntregados,
  puedeEditarDatosVale = false,
  puedeGestionarPedidos,
  puedeEntregarPedidos,
  puedeAprobarPedidos,
  puedeCrearPedido = false,
  bodegaActiva = 'bayona',
  nombreBodegaActiva = 'Bodega Bayona',
  puedeSeleccionarBodega = false,
  bodegasDisponibles = [],
  archivo,
  inventarios = [],
  solicitantes = [],
  inventarioSeleccionadoId,
  cargandoInventarios,
  errorInventarios = '',
  leyendo,
  guardandoPedido,
  guardandoDevolucion,
  guardandoRecepcion,
  proximoNumeroRecepcion = '',
  cargandoProximoNumeroRecepcion = false,
  guardandoCorreccionInventario = false,
  historialCorreccionesInventario = [],
  cargandoHistorialCorreccionesInventario = false,
  guardandoMermaInventario = false,
  proximoNumeroMerma = '',
  cargandoProximoNumeroMerma = false,
  guardandoSalida,
  proximoNumeroDespacho = '',
  cargandoProximoNumeroDespacho = false,
  entregandoSolicitudBodega,
  recepcionandoDevolucionBodega,
  recepcionandoTraspasoBodega,
  puedeExportarInventario,
  puedeConsultarMermas,
  alertasBodega = [],
  alertaInicialId = '',
  pedidosBodegaHoy = [],
  mostrarPedidosBodegaHoy,
  devolucionesBodegaHoy = [],
  mostrarDevolucionesBodegaHoy,
  historialValesBodega = [],
  misPedidosBodega = [],
  cargandoMisPedidosBodega = false,
  errorMisPedidosBodega = '',
  mostrarHistorialValesBodega,
  fechaHistorialValesBodega = fechaActualInput(),
  cargandoHistorialValesBodega = false,
  recepcionesBodega = [],
  mostrarRecepcionesBodega,
  rangoRecepcionesBodega = 'mes',
  fechaRecepcionesBodega = '',
  despachosBodega = [],
  mostrarDespachosBodega,
  rangoDespachosBodega = 'mes',
  fechaDespachosBodega = '',
  codigosBarraBodega = [],
  modulos = [],
  cargandoCodigosBarraBodega = false,
  guardandoCodigoBarraBodega = false,
  solicitudMaterialInicial = null,
  seccionInicial = null,
  soloSolicitarMaterial = false,
  usuarioActual = null,
  onCambiarBodegaActiva,
  onCrearBodegaObra,
  onEliminarBodegaObra,
  onCambiarArchivo,
  onLeerArchivo,
  onGuardarPedido,
  onGuardarDevolucion,
  onGuardarRecepcion,
  onActualizarProximoNumeroRecepcion,
  onCorregirInventario,
  onActualizarHistorialCorreccionesInventario,
  onEliminarItemInventario,
  onCargarPaginaMermas,
  onVolverABodega,
  onDescargarInformeMermas,
  onRegistrarMermaInventario,
  onActualizarProximoNumeroMerma,
  onGuardarSalida,
  onActualizarProximoNumeroDespacho,
  onEntregarSolicitudBodega,
  onRecepcionarDevolucionBodega,
  onGestionarVale,
  onRecepcionarTraspasoBodega,
  onAprobarSolicitudBodega,
  onDenegarSolicitudBodega,
  onEditarSolicitudBodega,
  onImprimirPedidos,
  onImprimirPedidosGeneral,
  onImprimirHistorialVales,
  onImprimirHistorialValesGeneral,
  onTogglePedidosBodegaHoy,
  onToggleDevolucionesBodegaHoy,
  onToggleHistorialValesBodega,
  onCambiarFechaHistorialValesBodega,
  onActualizarHistorialValesBodega,
  onActualizarMisPedidosBodega,
  onToggleRecepcionesBodega,
  onCambiarRangoRecepcionesBodega,
  onCambiarFechaRecepcionesBodega,
  onActualizarRecepcionesBodega,
  onToggleDespachosBodega,
  onCambiarRangoDespachosBodega,
  onCambiarFechaDespachosBodega,
  onActualizarDespachosBodega,
  onActualizarCodigosBarraBodega,
  onCerrarCodigosBarraBodega,
  onGuardarCodigoBarraBodega,
  onEliminarCodigoBarraBodega,
  onActualizarAlertasBodega,
  onConsumirAlertaInicial,
  onActualizarPedidoBodega,
  onBuscarMateriales,
  onSeleccionarInventario,
  onCerrar,
  onClickFondo,
}) {
  const [busqueda, setBusqueda] = useState('')
  const [mostrarAnulaciones, setMostrarAnulaciones] = useState(false)
  const [revisionAnulaciones, setRevisionAnulaciones] = useState(0)
  const [errorAbrirAnulacion, setErrorAbrirAnulacion] = useState('')
  const idBusquedaMaterial = useId()
  const [mostrarCamaraBusqueda, setMostrarCamaraBusqueda] = useState(false)
  const [ocultarSinStock, setOcultarSinStock] = useState(false)
  const [paginaInventario, setPaginaInventario] = useState(1)
  const [mostrarCrearBodegaObra, setMostrarCrearBodegaObra] = useState(false)
  const [nombreNuevaBodegaObra, setNombreNuevaBodegaObra] = useState('')
  const [creandoBodegaObra, setCreandoBodegaObra] = useState(false)
  const [eliminandoBodegaObra, setEliminandoBodegaObra] = useState(false)
  const [busquedaRemota, setBusquedaRemota] = useState(null)
  const [cargandoBusquedaRemota, setCargandoBusquedaRemota] = useState(false)
  const [falloBusquedaRemota, setFalloBusquedaRemota] = useState(false)
  const [mostrarCargaExcel, setMostrarCargaExcel] = useState(false)
  const [mostrarIngresoProveedor, setMostrarIngresoProveedor] = useState(false)
  const [mostrarSalidaMaterial, setMostrarSalidaMaterial] = useState(false)
  const [mostrarCrearPedido, setMostrarCrearPedido] = useState(false)
  const [mostrarCrearDevolucion, setMostrarCrearDevolucion] = useState(false)
  const [mostrarRecepcionarMaterial, setMostrarRecepcionarMaterial] = useState(false)
  const [mostrarCorreccionInventario, setMostrarCorreccionInventario] = useState(false)
  const [mostrarHistorialCorrecciones, setMostrarHistorialCorrecciones] = useState(false)
  const [mostrarMisPedidos, setMostrarMisPedidos] = useState(false)
  const [mostrarMisPedidosSoloHoy, setMostrarMisPedidosSoloHoy] = useState(false)
  const [itemCorreccionInventario, setItemCorreccionInventario] = useState(null)
  const [mostrarMermaInventario, setMostrarMermaInventario] = useState(false)
  const [mermaInventario, setMermaInventario] = useState({
    fecha: fechaActualInput(),
    motivo: 'Daño durante traslado',
    observacion: '',
  })
  const [mostrarCodigosBarra, setMostrarCodigosBarra] = useState(false)
  const [alertaBodegaSeleccionada, setAlertaBodegaSeleccionada] = useState(null)
  const actualizarPedidoBodegaRef = useRef(onActualizarPedidoBodega)
  const buscarMaterialesRef = useRef(onBuscarMateriales)
  const [recepcionSeleccionada, setRecepcionSeleccionada] = useState(null)
  const vistaBodegaRef = useRef(null)
  const [despachoSeleccionado, setDespachoSeleccionado] = useState(null)
  const [facturaIngreso, setFacturaIngreso] = useState({
    fecha: fechaActualInput(),
    factura: '',
    proveedor: '',
    observacion: '',
  })
  const [salidaMaterial, setSalidaMaterial] = useState({
    fecha: fechaActualInput(),
    tipoDocumento: 'vale',
    documento: '',
    solicitante: '',
    destino: 'obra',
    nombreObra: '',
    observacion: '',
  })

  useEffect(() => {
    const overflowBodyAnterior = document.body.style.overflow
    const overflowHtmlAnterior = document.documentElement.style.overflow
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = overflowBodyAnterior
      document.documentElement.style.overflow = overflowHtmlAnterior
    }
  }, [])

  useEffect(() => {
    if (!seccionInicial?.id) return

    const seccion = seccionInicial.nombre
    setMostrarCargaExcel(seccion === 'cargar-inventario')
    setMostrarCodigosBarra(seccion === 'codigos-barra')
    const abrirMisPedidos = seccion === 'mis-pedidos'
    setMostrarMisPedidos(abrirMisPedidos)
    if (abrirMisPedidos) setMostrarMisPedidosSoloHoy(false)
    if (abrirMisPedidos) {
      setMostrarCrearPedido(false)
      setMostrarCrearDevolucion(false)
      setMostrarRecepcionarMaterial(false)
      setMostrarIngresoProveedor(false)
      setMostrarSalidaMaterial(false)
      onActualizarMisPedidosBodega?.()
    }
    const abrirHistorialCorrecciones = seccion === 'historial-correcciones'
    setMostrarHistorialCorrecciones(abrirHistorialCorrecciones)
    if (abrirHistorialCorrecciones) {
      setMostrarCorreccionInventario(false)
      setItemCorreccionInventario(null)
      setMostrarMermaInventario(false)
      setMostrarCrearPedido(false)
      setMostrarCrearDevolucion(false)
      setMostrarIngresoProveedor(false)
      setMostrarSalidaMaterial(false)
      setMostrarRecepcionarMaterial(false)
      onActualizarHistorialCorreccionesInventario?.()
    }
    if (seccion === 'mermas') setMostrarMermaInventario(false)
    if (puedeAdministrar && ['recepcionar-material', 'material-recepcionado', 'despachar-material', 'material-despachado'].includes(seccion)) {
      if (vistaBodegaRef.current) vistaBodegaRef.current.scrollTop = 0
      setRecepcionSeleccionada(null)
      setDespachoSeleccionado(null)
      setMostrarRecepcionarMaterial(false)
      setMostrarSalidaMaterial(false)
      if (seccion === 'recepcionar-material') onActualizarProximoNumeroRecepcion?.()
      if (seccion === 'despachar-material') onActualizarProximoNumeroDespacho?.()
    }

    const abrirHistorial = seccion === 'historial-vales'
    if (Boolean(mostrarHistorialValesBodega) !== abrirHistorial) {
      onToggleHistorialValesBodega?.()
    }

    if (seccion === 'codigos-barra') {
      onActualizarCodigosBarraBodega?.()
    }
  }, [seccionInicial?.id])
  const [pedidoMaterial, setPedidoMaterial] = useState({
    fecha: fechaActualInput(),
    proyecto: solicitudMaterialInicial?.proyecto || '',
    tipoModulo: solicitudMaterialInicial?.tipoModulo || '',
    serie: solicitudMaterialInicial?.serie || '',
    bodega: bodegaActiva,
    retira: '',
    retiraOtro: '',
  })
  const [devolucionMaterial, setDevolucionMaterial] = useState({
    fecha: fechaActualInput(),
    bodega: bodegaActiva,
    motivo: '',
  })
  const [recepcionMaterial, setRecepcionMaterial] = useState({
    fecha: fechaActualInput(),
    ordenCompra: '',
    factura: '',
    recepcion: '',
  })
  const [materialesIngreso, setMaterialesIngreso] = useState([{ ...filaMovimientoVacia }])
  const [materialesSalida, setMaterialesSalida] = useState([{ ...filaMovimientoVacia }])
  const [materialesPedido, setMaterialesPedido] = useState([{ ...filaMovimientoVacia }])
  const [materialesDevolucion, setMaterialesDevolucion] = useState([{ ...filaMovimientoVacia }])
  const [materialesRecepcion, setMaterialesRecepcion] = useState([{ ...filaMovimientoVacia }])
  const [materialesMerma, setMaterialesMerma] = useState([{ ...filaMovimientoVacia }])
  const inventarioSeleccionado = inventarios.find((item) => item.id === inventarioSeleccionadoId) || inventarios[0]
  const itemsInventarioSeleccionado = inventarioSeleccionado?.items
  const materialesInventario = itemsInventarioSeleccionado || []
  const traspasosPendientes = alertasBodega.filter((alerta) => alerta.tipo_ingreso === 'traspaso_bodega')
  const mostrarPedidosHoy = Boolean(puedeVerPedidosHoy)
  const puedeVerHistorialVales = Boolean(puedeAdministrar || modoSoloBodega || puedeVerPedidosHoy)
  const fechaHoy = fechaActualInput()
  const misPedidosHoy = misPedidosBodega.filter((pedido) => String(pedido.fecha || '').slice(0, 10) === fechaHoy)
  const misPedidosVisibles = mostrarMisPedidosSoloHoy ? misPedidosHoy : misPedidosBodega

  useEffect(() => {
    actualizarPedidoBodegaRef.current = onActualizarPedidoBodega
  }, [onActualizarPedidoBodega])

  useEffect(() => {
    buscarMaterialesRef.current = onBuscarMateriales
  }, [onBuscarMateriales])

  useEffect(() => {
    const texto = busqueda.trim()
    if (texto.length < 2 || !buscarMaterialesRef.current) {
      setBusquedaRemota(null)
      setCargandoBusquedaRemota(false)
      setFalloBusquedaRemota(false)
      return undefined
    }

    let vigente = true
    setCargandoBusquedaRemota(true)
    setFalloBusquedaRemota(false)
    const temporizador = setTimeout(async () => {
      try {
        const items = await buscarMaterialesRef.current(texto, ocultarSinStock)
        if (!vigente) return
        setBusquedaRemota({
          texto,
          items: items || [],
          inventarioId: inventarioSeleccionadoId,
          itemsInventario: itemsInventarioSeleccionado,
          soloConStock: ocultarSinStock,
        })
      } catch (error) {
        console.error('No se pudo buscar el material en bodega', error)
        if (vigente) setFalloBusquedaRemota(true)
      } finally {
        if (vigente) setCargandoBusquedaRemota(false)
      }
    }, 250)

    return () => {
      vigente = false
      clearTimeout(temporizador)
    }
  }, [busqueda, ocultarSinStock, inventarioSeleccionadoId, itemsInventarioSeleccionado])

  useEffect(() => {
    if (!alertaInicialId) return
    const alerta = alertasBodega.find((item) => String(item.id) === String(alertaInicialId))
    if (!alerta) return
    setAlertaBodegaSeleccionada(alerta)
    onConsumirAlertaInicial?.()
  }, [alertaInicialId, alertasBodega, onConsumirAlertaInicial])

  useEffect(() => {
    if (!alertaBodegaSeleccionada?.id) return undefined
    if (alertaBodegaSeleccionada.tipo_ingreso === 'traspaso_bodega') return undefined
    let activo = true
    let consultando = false
    const id = alertaBodegaSeleccionada.id

    async function actualizarPedidoAbierto() {
      if (consultando) return
      consultando = true
      try {
        const pedido = await actualizarPedidoBodegaRef.current?.(id)
        if (activo && pedido?.id === id && pedido.items?.length) {
          if (['entregado', 'denegado'].includes(String(pedido.estado_bodega || '').toLowerCase())) {
            limpiarEscaneosPedido(id)
          }
          setAlertaBodegaSeleccionada((actual) => (
            actual?.id === id && JSON.stringify(actual) !== JSON.stringify(pedido) ? pedido : actual
          ))
        }
      } catch (error) {
        console.error('No se pudo actualizar el pedido abierto', error)
      } finally {
        consultando = false
      }
    }

    actualizarPedidoAbierto()
    const intervalo = setInterval(actualizarPedidoAbierto, 15000)
    return () => {
      activo = false
      clearInterval(intervalo)
    }
  }, [alertaBodegaSeleccionada?.id])

  useEffect(() => {
    if (!solicitudMaterialInicial) return
    setMostrarCrearPedido(true)
    setMostrarCrearDevolucion(false)
    setMostrarRecepcionarMaterial(false)
    setMostrarSalidaMaterial(false)
    setMostrarIngresoProveedor(false)
    setMostrarCargaExcel(false)
    setMostrarCodigosBarra(false)
  }, [solicitudMaterialInicial])

  const electricosDisponibles = useMemo(() => (
    (solicitantes || [])
      .filter((item) => normalizarBusqueda(item.rol).includes('electrico'))
      .sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || ''), 'es'))
  ), [solicitantes])

  const codigosBarraPorMaterial = useMemo(() => {
    const mapa = new Map()

    codigosBarraBodega.forEach((asociacion) => {
      const codigoBodega = normalizarBusqueda(asociacion.codigoBodega)
      const codigoBarra = normalizarBusqueda(asociacion.codigoBarra)
      if (!codigoBodega || !codigoBarra) return
      const codigosActuales = mapa.get(codigoBodega) || []
      codigosActuales.push(codigoBarra)
      mapa.set(codigoBodega, codigosActuales)
    })

    return mapa
  }, [codigosBarraBodega])

  const itemsFiltrados = useMemo(() => {
    const texto = normalizarBusqueda(busqueda)
    // Si el inventario cambió, usa sus filas vigentes mientras se repite la búsqueda.
    const coincideBusquedaRemota = busquedaRemota
      && busquedaRemota.texto === busqueda.trim()
      && busquedaRemota.inventarioId === inventarioSeleccionadoId
      && busquedaRemota.itemsInventario === itemsInventarioSeleccionado
      && busquedaRemota.soloConStock === ocultarSinStock
    if (coincideBusquedaRemota && !falloBusquedaRemota) return busquedaRemota.items
    return materialesInventario.filter((item) => {
      if (ocultarSinStock && Number(item.saldoFinal || 0) <= 0) return false
      if (!texto) return true
      const codigoBodega = normalizarBusqueda(item.codigo)
      const codigosBarraAsociados = codigosBarraPorMaterial.get(codigoBodega) || []
      return (
        codigoBodega.includes(texto) ||
        codigosBarraAsociados.some((codigoBarra) => codigoBarra.includes(texto)) ||
        normalizarBusqueda(item.descripcion).includes(texto) ||
        normalizarBusqueda(item.unidad).includes(texto)
      )
    })
  }, [busqueda, busquedaRemota, codigosBarraPorMaterial, falloBusquedaRemota, inventarioSeleccionadoId, itemsInventarioSeleccionado, materialesInventario, ocultarSinStock])
  const tamanoPaginaInventario = 100
  const totalPaginasInventario = Math.max(1, Math.ceil(itemsFiltrados.length / tamanoPaginaInventario))
  const paginaInventarioSegura = Math.min(paginaInventario, totalPaginasInventario)
  const itemsPaginaInventario = useMemo(() => {
    const inicio = (paginaInventarioSegura - 1) * tamanoPaginaInventario
    return itemsFiltrados.slice(inicio, inicio + tamanoPaginaInventario)
  }, [itemsFiltrados, paginaInventarioSegura])

  function cerrarPanelesResumenBodega() {
    if (mostrarPedidosBodegaHoy) onTogglePedidosBodegaHoy?.()
    if (mostrarDevolucionesBodegaHoy) onToggleDevolucionesBodegaHoy?.()
    if (mostrarRecepcionesBodega) onToggleRecepcionesBodega?.()
    if (mostrarDespachosBodega) onToggleDespachosBodega?.()
  }

  async function crearBodegaObraActual(evento) {
    evento.preventDefault()
    if (!nombreNuevaBodegaObra.trim() || creandoBodegaObra) return
    setCreandoBodegaObra(true)
    const creada = await onCrearBodegaObra?.(nombreNuevaBodegaObra)
    setCreandoBodegaObra(false)
    if (!creada) return
    setNombreNuevaBodegaObra('')
    setMostrarCrearBodegaObra(false)
  }

  async function eliminarBodegaObraActual() {
    const bodega = bodegasDisponibles.find((item) => item.valor === bodegaActiva)
    if (!bodega || bodega.tipo !== 'obra' || eliminandoBodegaObra) return
    const confirmada = window.confirm(
      `¿Eliminar ${bodega.etiqueta}?\n\nSolo será posible si no tiene inventario, movimientos ni usuarios asignados.`
    )
    if (!confirmada) return

    setEliminandoBodegaObra(true)
    await onEliminarBodegaObra?.(bodega.valor)
    setEliminandoBodegaObra(false)
  }

  function cambiarFacturaIngreso(campo, valor) {
    setFacturaIngreso((actual) => ({ ...actual, [campo]: valor }))
  }

  function cambiarSalidaMaterial(campo, valor) {
    setSalidaMaterial((actual) => ({ ...actual, [campo]: valor }))
  }

  function cambiarPedidoMaterial(campo, valor) {
    setPedidoMaterial((actual) => {
      if (campo !== 'serie') return { ...actual, [campo]: valor }

      const moduloEncontrado = modulos.find((modulo) => (
        normalizarBusqueda(modulo?.serie) === normalizarBusqueda(valor)
      ))
      const moduloAnterior = modulos.find((modulo) => (
        normalizarBusqueda(modulo?.serie) === normalizarBusqueda(actual.serie)
      ))

      if (moduloEncontrado) {
        return {
          ...actual,
          serie: valor,
          tipoModulo: moduloEncontrado.tipo || '',
          proyecto: moduloEncontrado.proyecto || '',
        }
      }

      return {
        ...actual,
        serie: valor,
        ...(moduloAnterior ? { tipoModulo: '', proyecto: '' } : {}),
      }
    })
  }

  function cambiarDevolucionMaterial(campo, valor) {
    setDevolucionMaterial((actual) => ({ ...actual, [campo]: valor }))
  }

  function cambiarRecepcionMaterial(campo, valor) {
    setRecepcionMaterial((actual) => ({ ...actual, [campo]: valor }))
  }

  function cambiarMermaInventario(campo, valor) {
    setMermaInventario((actual) => ({ ...actual, [campo]: valor }))
  }

  function completarDatosMaterial(fila, campo, valor) {
    const actualizada = { ...fila, [campo]: valor }
    if (campo === 'descripcion') {
      const material = materialesInventario.find(
        (item) => normalizarBusqueda(item.descripcion) === normalizarBusqueda(valor)
      )
      if (material) {
        actualizada.codigo = material.codigo || actualizada.codigo
        actualizada.unidad = material.unidad || actualizada.unidad
        actualizada.stock = material.saldoFinal ?? actualizada.stock
      }
    }
    return actualizada
  }

  function cambiarMaterialIngreso(indice, campo, valor) {
    setMaterialesIngreso((actuales) => actuales.map((fila, i) => (
      i === indice ? completarDatosMaterial(fila, campo, valor) : fila
    )))
  }

  function cambiarMaterialSalida(indice, campo, valor) {
    setMaterialesSalida((actuales) => actuales.map((fila, i) => (
      i === indice ? completarDatosMaterial(fila, campo, valor) : fila
    )))
  }

  function cambiarMaterialPedido(indice, campo, valor) {
    setMaterialesPedido((actuales) => actuales.map((fila, i) => (
      i === indice ? completarDatosMaterial(fila, campo, valor) : fila
    )))
  }

  function cambiarMaterialDevolucion(indice, campo, valor) {
    setMaterialesDevolucion((actuales) => actuales.map((fila, i) => (
      i === indice ? completarDatosMaterial(fila, campo, valor) : fila
    )))
  }

  function cambiarMaterialRecepcion(indice, campo, valor) {
    setMaterialesRecepcion((actuales) => actuales.map((fila, i) => (
      i === indice ? completarDatosMaterial(fila, campo, valor) : fila
    )))
  }

  function cambiarMaterialMerma(indice, campo, valor) {
    setMaterialesMerma((actuales) => actuales.map((fila, i) => (
      i === indice ? completarDatosMaterial(fila, campo, valor) : fila
    )))
  }

  function agregarMaterialIngreso() {
    setMaterialesIngreso((actuales) => [...actuales, { ...filaMovimientoVacia }])
  }

  function agregarMaterialSalida() {
    setMaterialesSalida((actuales) => [...actuales, { ...filaMovimientoVacia }])
  }

  function agregarMaterialPedido() {
    setMaterialesPedido((actuales) => [...actuales, { ...filaMovimientoVacia }])
  }

  function agregarMaterialDevolucion() {
    setMaterialesDevolucion((actuales) => [...actuales, { ...filaMovimientoVacia }])
  }

  function agregarMaterialRecepcion() {
    setMaterialesRecepcion((actuales) => [...actuales, { ...filaMovimientoVacia }])
  }

  function agregarMaterialMerma() {
    setMaterialesMerma((actuales) => [...actuales, { ...filaMovimientoVacia }])
  }

  function quitarMaterialIngreso(indice) {
    setMaterialesIngreso((actuales) => (
      actuales.length <= 1 ? [{ ...filaMovimientoVacia }] : actuales.filter((_, i) => i !== indice)
    ))
  }

  function quitarMaterialSalida(indice) {
    setMaterialesSalida((actuales) => (
      actuales.length <= 1 ? [{ ...filaMovimientoVacia }] : actuales.filter((_, i) => i !== indice)
    ))
  }

  function quitarMaterialPedido(indice) {
    setMaterialesPedido((actuales) => (
      actuales.length <= 1 ? [{ ...filaMovimientoVacia }] : actuales.filter((_, i) => i !== indice)
    ))
  }

  function quitarMaterialDevolucion(indice) {
    setMaterialesDevolucion((actuales) => (
      actuales.length <= 1 ? [{ ...filaMovimientoVacia }] : actuales.filter((_, i) => i !== indice)
    ))
  }

  function quitarMaterialRecepcion(indice) {
    setMaterialesRecepcion((actuales) => (
      actuales.length <= 1 ? [{ ...filaMovimientoVacia }] : actuales.filter((_, i) => i !== indice)
    ))
  }

  function quitarMaterialMerma(indice) {
    setMaterialesMerma((actuales) => (
      actuales.length <= 1 ? [{ ...filaMovimientoVacia }] : actuales.filter((_, i) => i !== indice)
    ))
  }

  async function guardarPedidoActual() {
    const guardado = await onGuardarPedido?.(pedidoMaterial, materialesPedido)
    if (!guardado) return

    setPedidoMaterial({
      fecha: fechaActualInput(),
      proyecto: '',
      tipoModulo: '',
      serie: '',
      bodega: bodegaActiva,
      retira: '',
      retiraOtro: '',
    })
    setMaterialesPedido([{ ...filaMovimientoVacia }])
    setMostrarCrearPedido(false)
  }

  async function guardarDevolucionActual() {
    const guardado = await onGuardarDevolucion?.(devolucionMaterial, materialesDevolucion)
    if (!guardado) return

    setDevolucionMaterial({
      fecha: fechaActualInput(),
      bodega: bodegaActiva,
      motivo: '',
    })
    setMaterialesDevolucion([{ ...filaMovimientoVacia }])
    setMostrarCrearDevolucion(false)
  }

  async function guardarRecepcionActual() {
    const guardado = await onGuardarRecepcion?.(recepcionMaterial, materialesRecepcion)
    if (!guardado) return

    setRecepcionMaterial({
      fecha: fechaActualInput(),
      ordenCompra: '',
      factura: '',
      recepcion: '',
    })
    setMaterialesRecepcion([{ ...filaMovimientoVacia }])
    setMostrarRecepcionarMaterial(false)
    if (seccionInicial?.nombre === 'recepcionar-material') onVolverABodega?.()
  }

  async function guardarSalidaActual() {
    const guardado = await onGuardarSalida?.(salidaMaterial, materialesSalida)
    if (!guardado) return

    setSalidaMaterial({
      fecha: fechaActualInput(),
      tipoDocumento: 'vale',
      documento: '',
      solicitante: '',
      destino: 'obra',
      nombreObra: '',
      observacion: '',
    })
    setMaterialesSalida([{ ...filaMovimientoVacia }])
    setMostrarSalidaMaterial(false)
    if (seccionInicial?.nombre === 'despachar-material') onVolverABodega?.()
  }

  async function guardarMermaActual() {
    const guardado = await onRegistrarMermaInventario?.(mermaInventario, materialesMerma)
    if (!guardado) return

    setMermaInventario({
      fecha: fechaActualInput(),
      motivo: 'Daño durante traslado',
      observacion: '',
    })
    setMaterialesMerma([{ ...filaMovimientoVacia }])
  }

  const mostrarVistaMermas = seccionInicial?.nombre === 'mermas' && puedeConsultarMermas
  const vistaMovimientoAdmin = puedeAdministrar && ['recepcionar-material', 'material-recepcionado', 'despachar-material', 'material-despachado'].includes(seccionInicial?.nombre)
    ? seccionInicial.nombre
    : null

  function formularioRecepcion(onCerrarFormulario) {
    return (
      <PanelRecepcionarMaterial
        recepcion={recepcionMaterial}
        materialesRecepcion={materialesRecepcion}
        materialesInventario={materialesInventario}
        onCambiarRecepcion={cambiarRecepcionMaterial}
        onCambiarMaterial={cambiarMaterialRecepcion}
        onAgregarMaterial={agregarMaterialRecepcion}
        onQuitarMaterial={quitarMaterialRecepcion}
        onGuardar={guardarRecepcionActual}
        guardando={guardandoRecepcion}
        proximoNumero={proximoNumeroRecepcion}
        cargandoProximoNumero={cargandoProximoNumeroRecepcion}
        onActualizarProximoNumero={onActualizarProximoNumeroRecepcion}
        onCerrar={onCerrarFormulario}
      />
    )
  }

  function historialRecepciones() {
    return (
      <PanelRecepcionesBodega
        recepciones={recepcionesBodega}
        rango={rangoRecepcionesBodega}
        fecha={fechaRecepcionesBodega}
        onCambiarRango={onCambiarRangoRecepcionesBodega}
        onCambiarFecha={onCambiarFechaRecepcionesBodega}
        onActualizar={onActualizarRecepcionesBodega}
        onSeleccionar={setRecepcionSeleccionada}
      />
    )
  }

  function formularioDespacho(onCerrarFormulario) {
    return (
      <PanelSalidaMaterial
        salidaMaterial={salidaMaterial}
        materialesSalida={materialesSalida}
        materialesInventario={materialesInventario}
        bodegaActiva={bodegaActiva}
        bodegasDisponibles={bodegasDisponibles}
        onCambiarSalida={cambiarSalidaMaterial}
        onCambiarMaterial={cambiarMaterialSalida}
        onAgregarMaterial={agregarMaterialSalida}
        onQuitarMaterial={quitarMaterialSalida}
        onGuardar={guardarSalidaActual}
        guardando={guardandoSalida}
        proximoNumero={proximoNumeroDespacho}
        cargandoProximoNumero={cargandoProximoNumeroDespacho}
        onActualizarProximoNumero={onActualizarProximoNumeroDespacho}
        onCerrar={onCerrarFormulario}
      />
    )
  }

  function historialDespachos() {
    return (
      <PanelDespachosBodega
        despachos={despachosBodega}
        rango={rangoDespachosBodega}
        fecha={fechaDespachosBodega}
        onCambiarRango={onCambiarRangoDespachosBodega}
        onCambiarFecha={onCambiarFechaDespachosBodega}
        onActualizar={onActualizarDespachosBodega}
        onSeleccionar={setDespachoSeleccionado}
      />
    )
  }

  return (
    <div
      className="bodega-modal-overlay bodega-modal-overlay-con-menu"
      onClick={(e) => {
        e.stopPropagation()
        onClickFondo?.()
      }}
      style={{
        position: 'fixed',
        inset: 0,
        overflow: 'hidden',
        boxSizing: 'border-box',
        background: '#111318',
        border: 'none',
        borderRadius: 0,
        zIndex: 1450,
        color: 'white',
        textAlign: 'left',
      }}
    >
      <div
        className="bodega-modal"
        ref={vistaBodegaRef}
        style={{
          width: '100%',
          height: '100%',
          overflowY: 'scroll',
          overflowX: 'hidden',
          overscrollBehavior: 'contain',
          WebkitOverflowScrolling: 'touch',
          scrollbarGutter: 'stable',
          boxSizing: 'border-box',
          padding: '24px',
        }}
      >
      {!mostrarVistaMermas && (!vistaMovimientoAdmin || vistaMovimientoAdmin === 'material-recepcionado') && recepcionSeleccionada && createPortal(
        <DetalleRecepcionBodega
          recepcion={recepcionSeleccionada}
          onCerrar={() => setRecepcionSeleccionada(null)}
        />,
        document.body
      )}
      {!mostrarVistaMermas && (!vistaMovimientoAdmin || vistaMovimientoAdmin === 'material-despachado') && despachoSeleccionado && createPortal(
        <DetalleDespachoBodega
          despacho={despachoSeleccionado}
          onCerrar={() => setDespachoSeleccionado(null)}
        />,
        document.body
      )}
      {mostrarVistaMermas ? (
        <PanelHistorialMermas
          nombreBodega={nombreBodegaActiva}
          onCargarPagina={onCargarPaginaMermas}
          onDescargarInforme={onDescargarInformeMermas}
          onCerrar={onVolverABodega}
        />
      ) : vistaMovimientoAdmin ? (
        <section aria-label={vistaMovimientoAdmin.includes('despach') ? 'Despachos de bodega' : 'Recepciones de bodega'}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '14px' }}>
            <strong>{nombreBodegaActiva}</strong>
            <button type="button" onClick={onVolverABodega} style={botonMiniGris}>Volver a bodega</button>
          </div>
          {vistaMovimientoAdmin === 'material-recepcionado' ? historialRecepciones()
            : vistaMovimientoAdmin === 'material-despachado' ? historialDespachos()
              : cargandoInventarios ? <p role="status">Cargando inventario de la bodega…</p>
                : errorInventarios ? <p role="alert">{errorInventarios}</p>
                  : !inventarioSeleccionado ? <p>No hay inventario disponible para registrar movimientos en esta bodega.</p>
                    : vistaMovimientoAdmin === 'despachar-material' ? formularioDespacho(onVolverABodega) : formularioRecepcion(onVolverABodega)}
        </section>
      ) : (
      <>
      {(puedeSeleccionarBodega || !modoSoloBodega) && (
        <div style={{ display: 'flex', justifyContent: puedeSeleccionarBodega ? 'space-between' : 'flex-end', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-end', marginBottom: '18px' }}>
          {puedeSeleccionarBodega && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <label style={{ display: 'grid', gap: '6px', minWidth: '220px', fontWeight: 800, color: '#b8d4df' }}>
                Bodega activa
                <select
                  value={bodegaActiva}
                  onChange={(evento) => onCambiarBodegaActiva?.(evento.target.value)}
                  style={{ ...inputStyle, minWidth: '220px', cursor: 'pointer' }}
                >
                  {bodegasDisponibles.map((bodega) => (
                    <option key={bodega.valor} value={bodega.valor}>{bodega.etiqueta}</option>
                  ))}
                </select>
              </label>
              <button type="button" onClick={() => setMostrarCrearBodegaObra((actual) => !actual)} style={botonMiniAzul}>
                + Bodega de obra
              </button>
              <button type="button" onClick={() => setMostrarAnulaciones((actual) => !actual)} aria-expanded={mostrarAnulaciones} style={botonMiniAzul}>
                Anulaciones pendientes
              </button>
              {bodegasDisponibles.find((bodega) => bodega.valor === bodegaActiva)?.tipo === 'obra' && (
                <button
                  type="button"
                  disabled={eliminandoBodegaObra}
                  onClick={eliminarBodegaObraActual}
                  style={{ ...botonRojo, padding: '8px 12px', opacity: eliminandoBodegaObra ? 0.65 : 1 }}
                >
                  {eliminandoBodegaObra ? 'Eliminando…' : 'Eliminar bodega'}
                </button>
              )}
            </div>
          )}
          {!modoSoloBodega && (
          <button type="button" onClick={onCerrar} style={botonGris}>
            Volver a módulos
          </button>
          )}
        </div>
      )}

      {puedeSeleccionarBodega && mostrarCrearBodegaObra && (
        <form onSubmit={crearBodegaObraActual} style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', flexWrap: 'wrap', margin: '-6px 0 18px', padding: '12px', border: '1px solid #3b7187', borderRadius: '9px', background: '#102630' }}>
          <label style={{ display: 'grid', gap: '5px', flex: '1 1 280px' }}>
            <strong>Nombre de la obra</strong>
            <input
              value={nombreNuevaBodegaObra}
              onChange={(evento) => setNombreNuevaBodegaObra(evento.target.value)}
              placeholder="Ej: Proyecto ENAP Concón"
              disabled={creandoBodegaObra}
              autoFocus
              style={inputStyle}
            />
          </label>
          <button type="submit" disabled={creandoBodegaObra || nombreNuevaBodegaObra.trim().length < 3} style={botonVerde}>
            {creandoBodegaObra ? 'Creando…' : 'Crear bodega'}
          </button>
          <button type="button" disabled={creandoBodegaObra} onClick={() => setMostrarCrearBodegaObra(false)} style={botonGris}>Cancelar</button>
        </form>
      )}

      {puedeSeleccionarBodega && mostrarAnulaciones && (
        <>
          <PanelAnulacionesPendientes
            onGestionar={onGestionarVale}
            revision={revisionAnulaciones}
            onAbrirVale={async (id) => {
              setErrorAbrirAnulacion('')
              const vale = await onActualizarPedidoBodega?.(id)
              if (vale) setAlertaBodegaSeleccionada(vale)
              else setErrorAbrirAnulacion('No se pudo abrir el vale. Vuelve a intentar.')
            }}
          />
          {errorAbrirAnulacion && <p role="alert">{errorAbrirAnulacion}</p>}
        </>
      )}

      {alertaBodegaSeleccionada?.tipo_ingreso === 'traspaso_bodega' && createPortal(
        <DetalleTraspasoBodega
          traspaso={alertaBodegaSeleccionada}
          recepcionando={recepcionandoTraspasoBodega}
          onRecepcionar={async () => {
            const ok = await onRecepcionarTraspasoBodega?.(alertaBodegaSeleccionada)
            if (!ok) return
            setAlertaBodegaSeleccionada(null)
            onActualizarAlertasBodega?.()
          }}
          onCerrar={() => setAlertaBodegaSeleccionada(null)}
        />,
        document.body
      )}

      {alertaBodegaSeleccionada && alertaBodegaSeleccionada.tipo_ingreso !== 'traspaso_bodega' && createPortal(
        <DetalleSolicitudBodega
          alerta={alertaBodegaSeleccionada}
          entregando={entregandoSolicitudBodega}
          recepcionandoDevolucion={recepcionandoDevolucionBodega}
          materialesInventario={materialesInventario}
          codigosBarraBodega={codigosBarraBodega}
          puedeEditar={puedeEditarPedidos}
          puedeEditarEntregados={puedeEditarPedidosEntregados}
          puedeEditarDatosVale={puedeEditarDatosVale}
          puedeGestionar={puedeGestionarPedidos}
          puedeEntregar={puedeEntregarPedidos}
          puedeAprobar={puedeAprobarPedidos}
          puedeDevolverDesdeVale={soloSolicitarMaterial}
          puedeSolicitarAnulacion={puedeOperarBodega}
          puedeResolverAnulacion={puedeSeleccionarBodega}
          onGestionarVale={onGestionarVale}
          onEntregaCorregida={(items) => setAlertaBodegaSeleccionada((actual) => (
            actual?.id === alertaBodegaSeleccionada.id ? { ...actual, items } : actual
          ))}
          onRevisionAnulacion={() => setRevisionAnulaciones((actual) => actual + 1)}
          onValeAnulado={() => setAlertaBodegaSeleccionada((actual) => actual ? { ...actual, estado_bodega: 'anulado' } : actual)}
          onEditar={async (itemsEditados, datosValeEditados) => {
            const resultado = await onEditarSolicitudBodega?.(alertaBodegaSeleccionada, itemsEditados, datosValeEditados)
            if (!resultado || resultado.error) {
              return { ok: false, error: resultado?.error || 'No se pudo guardar la modificación.' }
            }
            if (resultado?.items) {
              setAlertaBodegaSeleccionada((actual) => ({ ...actual, ...resultado }))
            }
            onActualizarAlertasBodega?.()
            return { ok: true }
          }}
          onActualizarPedido={async () => {
            const pedido = await onActualizarPedidoBodega?.(alertaBodegaSeleccionada.id)
            if (pedido?.id === alertaBodegaSeleccionada.id && pedido.items?.length) {
              setAlertaBodegaSeleccionada(pedido)
            }
            return pedido
          }}
          onEntregar={async (opcionesEntrega = {}) => {
            const ok = await onEntregarSolicitudBodega?.(alertaBodegaSeleccionada, opcionesEntrega)
            if (!ok) return
            limpiarEscaneosPedido(alertaBodegaSeleccionada.id)
            setAlertaBodegaSeleccionada(null)
            onActualizarAlertasBodega?.()
          }}
          onRecepcionarDevolucion={async () => {
            const ok = await onRecepcionarDevolucionBodega?.(alertaBodegaSeleccionada)
            if (!ok) return
            setAlertaBodegaSeleccionada(null)
            onActualizarAlertasBodega?.()
          }}
          onAprobar={async () => {
            const ok = await onAprobarSolicitudBodega?.(alertaBodegaSeleccionada)
            if (!ok) return
            setAlertaBodegaSeleccionada(null)
            onActualizarAlertasBodega?.()
          }}
          onDenegar={async () => {
            const ok = await onDenegarSolicitudBodega?.(alertaBodegaSeleccionada)
            if (!ok) return
            limpiarEscaneosPedido(alertaBodegaSeleccionada.id)
            setAlertaBodegaSeleccionada(null)
            onActualizarAlertasBodega?.()
          }}
          onCerrar={() => setAlertaBodegaSeleccionada(null)}
        />,
        document.body
      )}

      {puedeVerHistorialVales ? (
        <>
          {mostrarCargaExcel && (
            <div style={panelMovimientoStyle}>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: '10px', alignItems: 'end' }}>
                <label style={{ display: 'grid', gap: '5px' }}>
                  <strong>Archivo de bodega</strong>
                  <input
                    type="file"
                    accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    onChange={(e) => onCambiarArchivo(e.target.files?.[0] || null)}
                    style={{ padding: '8px', border: '1px solid #555', borderRadius: '6px' }}
                  />
                  {archivo && <small style={{ color: '#bbb' }}>{archivo.name}</small>}
                </label>
                <button
                  type="button"
                  onClick={onLeerArchivo}
                  disabled={!archivo || leyendo}
                  style={{
                    ...botonAzul,
                    cursor: !archivo || leyendo ? 'not-allowed' : 'pointer',
                    opacity: !archivo || leyendo ? 0.7 : 1,
                  }}
                >
                  {leyendo ? 'Leyendo...' : 'Leer inventario'}
                </button>
              </div>
              <p style={{ color: '#aaa', margin: '8px 0 0', fontSize: '13px' }}>
                La app detectará las hojas con fecha en el nombre, leerá el inventario y lo guardará en Supabase.
              </p>
            </div>
          )}

          {mostrarHistorialValesBodega && (
            <PanelHistorialValesBodega
              pedidos={historialValesBodega}
              fecha={fechaHistorialValesBodega}
              cargando={cargandoHistorialValesBodega}
              onCambiarFecha={onCambiarFechaHistorialValesBodega}
              onActualizar={onActualizarHistorialValesBodega}
              onSeleccionar={setAlertaBodegaSeleccionada}
              onImprimir={onImprimirHistorialVales}
              onImprimirGeneral={onImprimirHistorialValesGeneral}
            />
          )}

          {mostrarCodigosBarra && puedeExportarInventario && (
            <PanelCodigosBarraBodega
              codigos={codigosBarraBodega}
              materialesInventario={materialesInventario}
              cargando={cargandoCodigosBarraBodega}
              guardando={guardandoCodigoBarraBodega}
              onGuardar={onGuardarCodigoBarraBodega}
              onEliminar={onEliminarCodigoBarraBodega}
              onActualizar={onActualizarCodigosBarraBodega}
              onCerrar={onCerrarCodigosBarraBodega}
            />
          )}
        </>
      ) : null}

      {cargandoInventarios ? (
        <p style={{ color: '#ccc' }}>Cargando inventarios guardados...</p>
      ) : errorInventarios ? (
        <div style={{ padding: '14px 16px', borderRadius: '9px', border: '1px solid #ef5350', background: '#3b1517', color: '#ffcdd2' }}>
          <strong>No fue posible consultar el inventario.</strong>
          <div style={{ marginTop: '5px' }}>{errorInventarios}</div>
        </div>
      ) : inventarios.length === 0 ? (
        <p style={{ color: '#ccc' }}>
          Aún no hay inventarios guardados. Un admin debe adjuntar el Excel de bodega para cargarlo.
        </p>
      ) : (
        <>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'end', flexWrap: 'wrap', marginBottom: '12px' }}>
            <div className="bodega-buscar-material">
              <label htmlFor={idBusquedaMaterial}><strong>Buscar material</strong></label>
              <div className="bodega-buscar-material-campo">
                <input
                  id={idBusquedaMaterial}
                  type="text"
                  value={busqueda}
                  onChange={(e) => {
                    setBusqueda(e.target.value)
                    setPaginaInventario(1)
                  }}
                  placeholder="Código, descripción o unidad"
                  style={{ ...inputStyle, paddingInlineEnd: '50px' }}
                />
                <button
                  className="bodega-buscar-material-camara"
                  type="button"
                  onClick={() => setMostrarCamaraBusqueda((actual) => !actual)}
                  aria-label={mostrarCamaraBusqueda ? 'Cerrar cámara' : 'Escanear código de barras con cámara'}
                  aria-expanded={mostrarCamaraBusqueda}
                  title={mostrarCamaraBusqueda ? 'Cerrar cámara' : 'Escanear código de barras'}
                >
                  <IconoCamaraBodega />
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setOcultarSinStock((valor) => !valor)
                setPaginaInventario(1)
              }}
              style={{
                ...botonFiltroStock,
                background: ocultarSinStock ? '#0d47a1' : '#555',
                borderColor: ocultarSinStock ? '#64b5f6' : '#777',
              }}
            >
              {ocultarSinStock ? 'Mostrar material sin stock' : 'Ocultar material sin stock'}
            </button>
            {mostrarCamaraBusqueda && (
              <EscanerCamaraBodega
                onCerrar={() => setMostrarCamaraBusqueda(false)}
                onCodigo={(codigo) => {
                  setMostrarCamaraBusqueda(false)
                  setBusqueda(codigo)
                  setPaginaInventario(1)
                }}
              />
            )}
          </div>
          {busqueda.trim().length >= 2 && (
            <small style={{ display: 'block', margin: '-6px 0 10px', color: falloBusquedaRemota ? '#ffcc80' : '#90caf9' }}>
              {cargandoBusquedaRemota
                ? 'Buscando en el inventario…'
                : falloBusquedaRemota
                  ? 'Se usó la búsqueda local porque no respondió el servidor.'
                  : `${itemsFiltrados.length} coincidencia(s)`}
            </small>
          )}

          <div className="bodega-resumen-acciones" style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'stretch', gap: '12px', flexWrap: 'wrap', marginBottom: '12px' }}>
            <div className="bodega-resumen-tarjeta" style={{ minWidth: '180px', maxWidth: '240px', flex: '1 1 180px' }}>
              <Tarjeta titulo="Materiales" valor={inventarioSeleccionado?.totalItems || 0} />
            </div>

            {soloSolicitarMaterial && (
              <div className="bodega-resumen-tarjeta" style={{ minWidth: '180px', maxWidth: '240px', flex: '1 1 180px' }}>
                <Tarjeta
                  titulo="Mis pedidos hoy"
                  valor={misPedidosHoy.length}
                  onClick={() => {
                    setMostrarMisPedidos(true)
                    setMostrarMisPedidosSoloHoy(true)
                    setMostrarCrearPedido(false)
                    onActualizarMisPedidosBodega?.()
                  }}
                />
              </div>
            )}

            {mostrarPedidosHoy && (
              <div className="bodega-resumen-tarjeta" style={{ minWidth: '180px', maxWidth: '240px', flex: '1 1 180px' }}>
                <Tarjeta
                  titulo="Pedidos hoy"
                  valor={pedidosBodegaHoy.length}
                  onClick={onTogglePedidosBodegaHoy}
                />
              </div>
            )}

            {puedeOperarBodega && (
              <div className="bodega-resumen-tarjeta" style={{ minWidth: '180px', maxWidth: '240px', flex: '1 1 180px' }}>
                <Tarjeta
                  titulo="Traspasos por recibir"
                  valor={traspasosPendientes.length}
                  onClick={() => {
                    if (traspasosPendientes[0]) setAlertaBodegaSeleccionada(traspasosPendientes[0])
                  }}
                />
              </div>
            )}

            {mostrarPedidosHoy && (
              <div className="bodega-resumen-tarjeta" style={{ minWidth: '180px', maxWidth: '240px', flex: '1 1 180px' }}>
                <Tarjeta
                  titulo="Devoluciones hoy"
                  valor={devolucionesBodegaHoy.length}
                  onClick={onToggleDevolucionesBodegaHoy}
                />
              </div>
            )}

            {puedeOperarBodega && (
              <div className="bodega-resumen-tarjeta" style={{ minWidth: '180px', maxWidth: '240px', flex: '1 1 180px' }}>
                <Tarjeta
                  titulo="Material recepcionado"
                  valor={recepcionesBodega.length}
                  onClick={onToggleRecepcionesBodega}
                />
              </div>
            )}

            {puedeOperarBodega && (
              <div className="bodega-resumen-tarjeta" style={{ minWidth: '180px', maxWidth: '240px', flex: '1 1 180px' }}>
                <Tarjeta
                  titulo="Material despachado"
                  valor={despachosBodega.length}
                  onClick={onToggleDespachosBodega}
                />
              </div>
            )}

            {puedeExportarInventario && puedeOperarBodega && (
              <div className="bodega-resumen-grupo-acciones" style={{ display: 'flex', gap: '10px', alignItems: 'stretch', marginLeft: 'auto' }}>
                <button
                  className="bodega-resumen-boton"
                  type="button"
                  onClick={() => {
                    const abrir = !mostrarSalidaMaterial
                    setMostrarSalidaMaterial(abrir)
                    if (abrir) onActualizarProximoNumeroDespacho?.()
                    setMostrarRecepcionarMaterial(false)
                    setMostrarCrearPedido(false)
                    setMostrarCrearDevolucion(false)
                    setMostrarIngresoProveedor(false)
                  }}
                  style={{
                    ...botonAccionInventarioCompacto,
                    background: '#5d4037',
                    borderColor: '#a1887f',
                  }}
                >
                  <span>Despachar</span>
                  <span>material</span>
                </button>
                <button
                  className="bodega-resumen-boton"
                  type="button"
                  onClick={() => {
                    const abrir = !mostrarRecepcionarMaterial
                    setMostrarRecepcionarMaterial(abrir)
                    if (abrir) onActualizarProximoNumeroRecepcion?.()
                    setMostrarCrearPedido(false)
                    setMostrarCrearDevolucion(false)
                    setMostrarIngresoProveedor(false)
                    setMostrarSalidaMaterial(false)
                  }}
                  style={{
                    ...botonAccionInventarioCompacto,
                    background: '#1b5e20',
                    borderColor: '#66bb6a',
                  }}
                >
                  <span>Recepcionar</span>
                  <span>material</span>
                </button>
              </div>
            )}

            {(puedeAdministrar || puedeOperarBodega) && (
              <div className="bodega-resumen-grupo-acciones" style={{ display: 'flex', gap: '10px', alignItems: 'stretch' }}>
                <button
                  className="bodega-resumen-boton"
                  type="button"
                  onClick={() => {
                    const abrir = !mostrarMermaInventario
                    setMostrarMermaInventario(abrir)
                    setMostrarCorreccionInventario(false)
                    setItemCorreccionInventario(null)
                    setMostrarCrearPedido(false)
                    setMostrarCrearDevolucion(false)
                    setMostrarIngresoProveedor(false)
                    setMostrarSalidaMaterial(false)
                    setMostrarRecepcionarMaterial(false)
                    cerrarPanelesResumenBodega()
                    if (abrir) {
                      onActualizarProximoNumeroMerma?.()
                    }
                  }}
                  style={{
                    ...botonAccionInventarioCompacto,
                    width: '128px',
                    background: mostrarMermaInventario ? '#9a3412' : '#6d321d',
                    borderColor: '#ff8a65',
                  }}
                >
                  <span>{mostrarMermaInventario ? 'Cerrar registro' : 'Registrar'}</span>
                  <span>{mostrarMermaInventario ? 'de mermas' : 'merma'}</span>
                </button>
              </div>
            )}

            {puedeAdministrar && (
              <div className="bodega-resumen-grupo-acciones" style={{ display: 'flex', gap: '10px', alignItems: 'center', marginLeft: 'auto' }}>
                <button
                  className="bodega-resumen-boton"
                  type="button"
                  onClick={() => {
                    setMostrarCorreccionInventario((actual) => {
                      if (actual) setItemCorreccionInventario(null)
                      return !actual
                    })
                    setMostrarHistorialCorrecciones(false)
                    setMostrarMermaInventario(false)
                    setMostrarCrearPedido(false)
                    setMostrarCrearDevolucion(false)
                    setMostrarIngresoProveedor(false)
                    setMostrarSalidaMaterial(false)
                    setMostrarRecepcionarMaterial(false)
                    cerrarPanelesResumenBodega()
                  }}
                  style={{
                    ...botonAzul,
                    background: mostrarCorreccionInventario ? '#8a5a00' : '#5d430f',
                    borderColor: '#ffb74d',
                  }}
                >
                  {mostrarCorreccionInventario ? 'Cancelar corrección' : 'Corregir inventario'}
                </button>
                <button
                  className="bodega-resumen-boton"
                  type="button"
                  onClick={() => {
                    setMostrarCrearPedido((actual) => !actual)
                    setMostrarCrearDevolucion(false)
                    setMostrarIngresoProveedor(false)
                    setMostrarSalidaMaterial(false)
                    setMostrarRecepcionarMaterial(false)
                    cerrarPanelesResumenBodega()
                  }}
                  style={botonAzul}
                >
                  Crear pedido
                </button>
                <button
                  className="bodega-resumen-boton"
                  type="button"
                  onClick={() => {
                    setMostrarCrearDevolucion((actual) => !actual)
                    setMostrarCrearPedido(false)
                    setMostrarIngresoProveedor(false)
                    setMostrarSalidaMaterial(false)
                    setMostrarRecepcionarMaterial(false)
                    cerrarPanelesResumenBodega()
                  }}
                  style={botonAzul}
                >
                  Crear devolución
                </button>
              </div>
            )}
            {!puedeAdministrar && !modoSoloBodega && puedeCrearPedido && (
              <div className="bodega-resumen-grupo-acciones" style={{ display: 'flex', gap: '10px', alignItems: 'center', marginLeft: 'auto' }}>
                <button
                  className="bodega-resumen-boton"
                  type="button"
                  onClick={() => {
                    setMostrarCrearPedido((actual) => !actual)
                    setMostrarCrearDevolucion(false)
                    setMostrarRecepcionarMaterial(false)
                  }}
                  style={botonAzul}
                >
                  {soloSolicitarMaterial ? 'Solicitar material' : 'Crear pedido'}
                </button>
                {!soloSolicitarMaterial && (
                  <button
                    className="bodega-resumen-boton"
                    type="button"
                    onClick={() => {
                      setMostrarCrearDevolucion((actual) => !actual)
                      setMostrarCrearPedido(false)
                      setMostrarRecepcionarMaterial(false)
                    }}
                    style={botonAzul}
                  >
                    Crear devolución
                  </button>
                )}
              </div>
            )}
          </div>

          {puedeOperarBodega && traspasosPendientes.length > 0 && (
            <div style={{ display: 'grid', gap: '8px', padding: '12px', marginBottom: '12px', border: '1px solid #43a047', borderRadius: '10px', background: '#122d1a' }}>
              <strong style={{ color: '#81c784', fontSize: '1.05rem' }}>Material pendiente de recepción</strong>
              {traspasosPendientes.map((traspaso) => (
                <button
                  key={traspaso.id}
                  type="button"
                  onClick={() => setAlertaBodegaSeleccionada(traspaso)}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', padding: '11px 13px', border: '1px solid #4f7658', borderRadius: '8px', background: '#1c3b24', color: 'white', textAlign: 'left', cursor: 'pointer' }}
                >
                  <span>
                    <strong>{formatearNombreBodega(traspaso.bodega)}</strong>
                    {' · Documento '}{traspaso.documento || '-'}
                    {' · '}{(traspaso.items || []).length} material(es)
                  </span>
                  <strong style={{ color: '#a5d6a7' }}>Ver y recepcionar</strong>
                </button>
              ))}
            </div>
          )}

          {mostrarPedidosHoy && mostrarPedidosBodegaHoy && (
            <PanelPedidosBodegaHoy
              pedidos={pedidosBodegaHoy}
              onSeleccionar={setAlertaBodegaSeleccionada}
              onImprimir={onImprimirPedidos}
              onImprimirGeneral={onImprimirPedidosGeneral}
            />
          )}

          {soloSolicitarMaterial && mostrarMisPedidos && (
            <PanelMisPedidosBodega
              pedidos={misPedidosVisibles}
              cargando={cargandoMisPedidosBodega}
              error={errorMisPedidosBodega}
              onActualizar={onActualizarMisPedidosBodega}
              onSeleccionar={setAlertaBodegaSeleccionada}
              titulo={mostrarMisPedidosSoloHoy ? 'Mis pedidos de hoy' : 'Mis pedidos'}
            />
          )}

          {mostrarPedidosHoy && mostrarDevolucionesBodegaHoy && (
            <PanelDevolucionesBodegaHoy
              devoluciones={devolucionesBodegaHoy}
              onSeleccionar={setAlertaBodegaSeleccionada}
            />
          )}

          {puedeOperarBodega && mostrarRecepcionesBodega && historialRecepciones()}

          {puedeOperarBodega && mostrarDespachosBodega && historialDespachos()}

          {mostrarRecepcionarMaterial && puedeExportarInventario && formularioRecepcion(() => setMostrarRecepcionarMaterial(false))}

          {mostrarCrearPedido && (puedeAdministrar || puedeCrearPedido) && (
            <PanelCrearPedido
              pedido={pedidoMaterial}
              nombreBodega={nombreBodegaActiva}
              electricos={electricosDisponibles}
              solicitanteFijo={soloSolicitarMaterial ? usuarioActual?.nombre : ''}
              materialesPedido={materialesPedido}
              materialesInventario={materialesInventario}
              guardando={guardandoPedido}
              onCambiarPedido={cambiarPedidoMaterial}
              onCambiarMaterial={cambiarMaterialPedido}
              onAgregarMaterial={agregarMaterialPedido}
              onQuitarMaterial={quitarMaterialPedido}
              onGuardar={guardarPedidoActual}
              onCerrar={() => setMostrarCrearPedido(false)}
            />
          )}

          {mostrarCrearDevolucion && (
            <PanelCrearDevolucion
              devolucion={devolucionMaterial}
              nombreBodega={nombreBodegaActiva}
              materialesDevolucion={materialesDevolucion}
              materialesInventario={materialesInventario}
              guardando={guardandoDevolucion}
              onCambiarDevolucion={cambiarDevolucionMaterial}
              onCambiarMaterial={cambiarMaterialDevolucion}
              onAgregarMaterial={agregarMaterialDevolucion}
              onQuitarMaterial={quitarMaterialDevolucion}
              onGuardar={guardarDevolucionActual}
              onCerrar={() => setMostrarCrearDevolucion(false)}
            />
          )}

          {mostrarIngresoProveedor && puedeAdministrar && (
            <PanelIngresoProveedor
              facturaIngreso={facturaIngreso}
              materialesIngreso={materialesIngreso}
              materialesInventario={materialesInventario}
              onCambiarFactura={cambiarFacturaIngreso}
              onCambiarMaterial={cambiarMaterialIngreso}
              onAgregarMaterial={agregarMaterialIngreso}
              onQuitarMaterial={quitarMaterialIngreso}
              onCerrar={() => setMostrarIngresoProveedor(false)}
            />
          )}

          {mostrarSalidaMaterial && (puedeAdministrar || puedeOperarBodega) && formularioDespacho(() => setMostrarSalidaMaterial(false))}

          {mostrarCorreccionInventario && puedeAdministrar && itemCorreccionInventario && (
            <PanelCorreccionInventario
              key={itemCorreccionInventario.id}
              item={itemCorreccionInventario}
              guardando={guardandoCorreccionInventario}
              onGuardar={async (datos) => {
                const guardado = await onCorregirInventario?.(datos)
                if (guardado) {
                  setItemCorreccionInventario(null)
                  setMostrarCorreccionInventario(false)
                }
              }}
              onCerrar={() => setItemCorreccionInventario(null)}
            />
          )}

          {mostrarCorreccionInventario && puedeAdministrar && !itemCorreccionInventario && (
            <div style={{ marginBottom: '12px', padding: '11px 14px', border: '1px solid #b27b25', borderRadius: '8px', background: '#2b220f', color: '#ffd180' }}>
              Selecciona <strong>Corregir</strong> junto al material que deseas ajustar.
            </div>
          )}

          {mostrarHistorialCorrecciones && puedeAdministrar && (
            <PanelHistorialCorreccionesInventario
              correcciones={historialCorreccionesInventario}
              cargando={cargandoHistorialCorreccionesInventario}
              onActualizar={onActualizarHistorialCorreccionesInventario}
            />
          )}

          {mostrarMermaInventario && (puedeAdministrar || puedeOperarBodega) && (
            <PanelMermaInventario
              merma={mermaInventario}
              materialesMerma={materialesMerma}
              materialesInventario={materialesInventario}
              guardando={guardandoMermaInventario}
              proximoNumero={proximoNumeroMerma}
              cargandoProximoNumero={cargandoProximoNumeroMerma}
              onActualizarProximoNumero={onActualizarProximoNumeroMerma}
              onCambiarMerma={cambiarMermaInventario}
              onCambiarMaterial={cambiarMaterialMerma}
              onAgregarMaterial={agregarMaterialMerma}
              onQuitarMaterial={quitarMaterialMerma}
              onGuardar={guardarMermaActual}
              onCerrar={() => setMostrarMermaInventario(false)}
            />
          )}

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: mostrarCorreccionInventario ? '850px' : '760px' }}>
              <thead>
                <tr style={{ background: '#333' }}>
                  <th style={thStyle}>Código bodega</th>
                  <th style={thStyle}>Descripción</th>
                  <th style={thStyle}>Unidad</th>
                  <th style={{ ...thStyle, textAlign: 'right' }}>Entradas</th>
                  <th style={{ ...thStyle, textAlign: 'right' }}>Salidas</th>
                  <th style={{ ...thStyle, textAlign: 'right' }}>Saldo final</th>
                  {mostrarCorreccionInventario && puedeAdministrar && (
                    <th style={{ ...thStyle, textAlign: 'center' }}>Acción</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {itemsPaginaInventario.map((item) => (
                  <tr key={`${item.codigo}-${item.filaExcel}`}>
                    <td style={tdStyle}>{item.codigo}</td>
                    <td style={tdStyle}>{item.descripcion}</td>
                    <td style={tdStyle}>{item.unidad}</td>
                    <td style={{ ...tdStyle, textAlign: 'right' }}>{formatearNumero(item.entradas)}</td>
                    <td style={{ ...tdStyle, textAlign: 'right' }}>{formatearNumero(item.salidas)}</td>
                    <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 900 }}>{formatearNumero(item.saldoFinal)}</td>
                    {mostrarCorreccionInventario && puedeAdministrar && (
                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        {mostrarCorreccionInventario && puedeAdministrar && (
                          <div style={{ display: 'flex', justifyContent: 'center', gap: '7px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => setItemCorreccionInventario(item)}
                            disabled={guardandoCorreccionInventario}
                            style={{
                              padding: '7px 12px',
                              border: '1px solid #ffb74d',
                              borderRadius: '7px',
                              background: '#5d430f',
                              color: '#fff3e0',
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            Corregir
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const eliminado = await onEliminarItemInventario?.(item)
                              if (eliminado && itemCorreccionInventario?.id === item.id) {
                                setItemCorreccionInventario(null)
                              }
                            }}
                            disabled={guardandoCorreccionInventario}
                            title={Number(item.saldoFinal || 0) === 0
                              ? 'Eliminar material descontinuado'
                              : 'Para eliminarlo, primero debe quedar con saldo 0'}
                            style={{
                              padding: '7px 12px',
                              border: '1px solid #ef5350',
                              borderRadius: '7px',
                              background: '#7f1d1d',
                              color: '#ffebee',
                              fontWeight: 800,
                              cursor: guardandoCorreccionInventario ? 'wait' : 'pointer',
                              opacity: guardandoCorreccionInventario ? 0.65 : 1,
                            }}
                          >
                            Eliminar
                          </button>
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {itemsFiltrados.length > tamanoPaginaInventario && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '12px' }}>
              <button type="button" onClick={() => setPaginaInventario(1)} disabled={paginaInventarioSegura === 1} style={botonGris}>« Primera</button>
              <button type="button" onClick={() => setPaginaInventario(Math.max(1, paginaInventarioSegura - 1))} disabled={paginaInventarioSegura === 1} style={botonGris}>‹ Anterior</button>
              <strong style={{ color: '#b8d4df' }}>Página {paginaInventarioSegura} de {totalPaginasInventario} · {itemsFiltrados.length} materiales</strong>
              <button type="button" onClick={() => setPaginaInventario(Math.min(totalPaginasInventario, paginaInventarioSegura + 1))} disabled={paginaInventarioSegura === totalPaginasInventario} style={botonGris}>Siguiente ›</button>
              <button type="button" onClick={() => setPaginaInventario(totalPaginasInventario)} disabled={paginaInventarioSegura === totalPaginasInventario} style={botonGris}>Última »</button>
            </div>
          )}
        </>
      )}
      </>
      )}
      </div>
    </div>
  )
}

function PanelCorreccionInventario({
  item,
  guardando,
  onGuardar,
  onCerrar,
}) {
  const [nuevoSaldo, setNuevoSaldo] = useState(String(item?.saldoFinal ?? ''))
  const [nuevoCodigo, setNuevoCodigo] = useState(String(item?.codigo || ''))
  const [nuevaDescripcion, setNuevaDescripcion] = useState(String(item?.descripcion || ''))
  const [motivo, setMotivo] = useState('')

  async function guardar(evento) {
    evento.preventDefault()
    await onGuardar?.({ item, nuevoSaldo, nuevoCodigo, nuevaDescripcion, motivo })
  }

  return (
    <form
      onSubmit={guardar}
      style={{
        display: 'grid',
        gap: '13px',
        marginBottom: '14px',
        padding: '16px',
        border: '1px solid #b27b25',
        borderRadius: '10px',
        background: '#241d10',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <strong style={{ display: 'block', color: '#ffd180', fontSize: '1.08rem' }}>Corrección administrativa de inventario</strong>
          <span style={{ color: '#eee' }}>{item?.codigo} · {item?.descripcion}</span>
        </div>
        <button type="button" onClick={onCerrar} disabled={guardando} style={botonGris}>Cerrar</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '12px' }}>
        <label style={labelStyle}>
          Código del material
          <input
            value={nuevoCodigo}
            minLength={2}
            required
            placeholder="Código bodega"
            onChange={(evento) => setNuevoCodigo(evento.target.value)}
            style={inputStyle}
          />
        </label>
        <label style={{ ...labelStyle, gridColumn: 'span 2' }}>
          Descripción
          <input
            value={nuevaDescripcion}
            minLength={3}
            required
            placeholder="Descripción del material"
            onChange={(evento) => setNuevaDescripcion(evento.target.value)}
            style={inputStyle}
          />
        </label>
        <label style={labelStyle}>
          Saldo actual
          <input value={formatearNumero(item?.saldoFinal)} readOnly style={{ ...inputStyle, opacity: 0.78 }} />
        </label>
        <label style={labelStyle}>
          Saldo físico corregido
          <input
            type="number"
            min="0"
            step="any"
            required
            value={nuevoSaldo}
            onChange={(evento) => setNuevoSaldo(evento.target.value)}
            style={inputStyle}
          />
        </label>
        <label style={labelStyle}>
          Motivo de la corrección
          <input
            value={motivo}
            minLength={5}
            required
            placeholder="Ej.: diferencia detectada en conteo físico"
            onChange={(evento) => setMotivo(evento.target.value)}
            style={inputStyle}
          />
        </label>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="submit"
          disabled={guardando}
          style={{ ...botonAzul, background: '#8a5a00', borderColor: '#ffb74d' }}
        >
          {guardando ? 'Guardando corrección...' : 'Guardar corrección'}
        </button>
      </div>
    </form>
  )
}

function PanelHistorialCorreccionesInventario({ correcciones = [], cargando, onActualizar }) {
  return (
    <div style={{ ...panelMovimientoStyle, borderColor: '#78909c', background: '#172229' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap' }}>
        <div>
          <h3 style={{ margin: 0, color: '#cfd8dc' }}>Historial de correcciones</h3>
          <p style={{ margin: '4px 0 0', color: '#b0bec5', fontSize: '13px' }}>
            Últimas correcciones administrativas de la bodega activa.
          </p>
        </div>
        <button type="button" onClick={onActualizar} disabled={cargando} style={botonMiniGris}>
          {cargando ? 'Actualizando...' : 'Actualizar historial'}
        </button>
      </div>

      {cargando ? (
        <p style={{ color: '#ccc' }}>Cargando correcciones...</p>
      ) : correcciones.length === 0 ? (
        <p style={{ color: '#bbb', marginBottom: 0 }}>Aún no existen correcciones registradas para esta bodega.</p>
      ) : (
        <div style={{ overflowX: 'auto', maxHeight: '380px', overflowY: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1180px' }}>
            <thead>
              <tr style={{ background: '#263238' }}>
                <th style={thStyle}>Fecha y hora</th>
                <th style={thStyle}>Código</th>
                <th style={thStyle}>Descripción</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Saldo</th>
                <th style={thStyle}>Motivo</th>
                <th style={thStyle}>Realizado por</th>
              </tr>
            </thead>
            <tbody>
              {correcciones.map((correccion) => (
                <tr key={correccion.id}>
                  <td style={tdStyle}>{formatearFechaHoraCorreccion(correccion.creado_en)}</td>
                  <td style={tdStyle}>{formatearCambioCorreccion(correccion.codigo_anterior, correccion.codigo_nuevo)}</td>
                  <td style={tdStyle}>{formatearCambioCorreccion(correccion.descripcion_anterior, correccion.descripcion_nueva)}</td>
                  <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 900 }}>
                    {formatearCambioCorreccion(
                      formatearNumero(correccion.saldo_anterior),
                      formatearNumero(correccion.saldo_nuevo),
                    )}
                  </td>
                  <td style={tdStyle}>{correccion.motivo || '-'}</td>
                  <td style={tdStyle}>
                    <strong>{correccion.usuario_nombre || '-'}</strong>
                    {correccion.usuario_rol ? <small style={{ display: 'block', color: '#b0bec5' }}>{correccion.usuario_rol}</small> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function formatearCambioCorreccion(anterior, nuevo) {
  const valorAnterior = String(anterior ?? '').trim() || '-'
  const valorNuevo = String(nuevo ?? '').trim() || '-'
  return valorAnterior === valorNuevo ? valorNuevo : `${valorAnterior} → ${valorNuevo}`
}

function formatearFechaHoraCorreccion(valor) {
  if (!valor) return '-'
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return String(valor)
  return fecha.toLocaleString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function PanelMermaInventario({
  merma,
  materialesMerma,
  materialesInventario,
  guardando,
  proximoNumero,
  cargandoProximoNumero,
  onActualizarProximoNumero,
  onCambiarMerma,
  onCambiarMaterial,
  onAgregarMaterial,
  onQuitarMaterial,
  onGuardar,
  onCerrar,
}) {
  return (
    <div style={{ ...panelMovimientoStyle, borderColor: '#bf5a39', background: '#2b1711' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'center', marginBottom: '12px' }}>
        <h3 style={{ margin: 0, color: '#ffccbc' }}>Registrar merma de materiales</h3>
        <button type="button" onClick={onCerrar} disabled={guardando} style={botonGris}>Cerrar</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px', marginBottom: '12px' }}>
        <CampoTexto
          label="Fecha"
          type="date"
          value={merma.fecha}
          onChange={(valor) => onCambiarMerma('fecha', valor)}
        />
        <label style={labelStyle}>
          N° documento
          <input
            type="text"
            value={cargandoProximoNumero ? '...' : (proximoNumero || '—')}
            readOnly
            aria-readonly="true"
            onFocus={() => {
              if (!proximoNumero && !cargandoProximoNumero) onActualizarProximoNumero?.()
            }}
            style={{ ...inputStyle, color: '#a5d6a7', fontWeight: 800, cursor: 'default' }}
          />
        </label>
        <label style={labelStyle}>
          Motivo
          <select value={merma.motivo} onChange={(evento) => onCambiarMerma('motivo', evento.target.value)} style={inputStyle}>
            <option>Daño durante traslado</option>
            <option>Daño durante almacenamiento</option>
            <option>Deterioro o vencimiento</option>
            <option>Pérdida o extravío</option>
            <option>Error de manipulación</option>
            <option>Otro</option>
          </select>
        </label>
        <label style={labelStyle}>
          Observación
          <input
            value={merma.observacion}
            placeholder="Detalle del daño, traslado, responsable, etc."
            onChange={(evento) => onCambiarMerma('observacion', evento.target.value)}
            style={inputStyle}
          />
        </label>
      </div>

      <h4 style={{ margin: '14px 0 8px' }}>Material dañado, perdido o deteriorado</h4>
      <TablaMovimientoMateriales
        datalistId="materiales-bodega-merma"
        materialesInventario={materialesInventario}
        filas={materialesMerma}
        mostrarStock
        onCambiarMaterial={onCambiarMaterial}
        onQuitarMaterial={onQuitarMaterial}
      />

      <div style={accionesPanelStyle}>
        <button type="button" onClick={onAgregarMaterial} disabled={guardando} style={botonGris}>
          + Agregar material
        </button>
        <button
          type="button"
          onClick={onGuardar}
          disabled={guardando}
          style={{ ...botonAzul, background: '#9a3412', borderColor: '#ff8a65' }}
        >
          {guardando ? 'Registrando merma...' : 'Registrar y descontar merma'}
        </button>
      </div>
    </div>
  )
}

function PanelHistorialMermas({ nombreBodega, onCargarPagina, onDescargarInforme, onCerrar }) {
  const [cursores, setCursores] = useState([null])
  const [revision, setRevision] = useState(0)
  const [resultado, setResultado] = useState({ mermas: [], siguiente: null, cargando: true, error: '' })
  const { mermas, siguiente, cargando, error } = resultado
  const cargarPagina = useEffectEvent((cursor) => onCargarPagina(cursor))
  const cursor = cursores.at(-1)
  useEffect(() => {
    let vigente = true
    cargarPagina(cursor).then((pagina) => {
      if (vigente) setResultado({ ...pagina, cargando: false, error: '' })
    }).catch(() => {
      if (vigente) setResultado({ mermas: [], siguiente: null, cargando: false, error: 'No se pudo cargar el historial de mermas.' })
    })
    return () => { vigente = false }
  }, [cursor, revision])

  function cambiarPagina(nuevosCursores) {
    setResultado({ mermas: [], siguiente: null, cargando: true, error: '' })
    setCursores(nuevosCursores)
    setRevision((actual) => actual + 1)
  }

  const [periodo, setPeriodo] = useState('semanal')
  const [valores, setValores] = useState(() => {
    const hoy = fechaActualParaInformeMermas()
    return { semanal: hoy, mensual: hoy.slice(0, 7), anual: hoy.slice(0, 4) }
  })
  const [descargando, setDescargando] = useState(false)
  const [mensajeInforme, setMensajeInforme] = useState('')
  const [errorInforme, setErrorInforme] = useState('')
  const rango = obtenerRangoInformeMermas(periodo, valores[periodo])

  async function descargar(evento) {
    evento.preventDefault()
    if (!rango || descargando) return
    setErrorInforme('')
    setMensajeInforme('')
    setDescargando(true)
    try {
      const descargado = await onDescargarInforme(periodo, rango)
      if (!descargado) setMensajeInforme('No hay mermas registradas en este período.')
    } catch {
      setErrorInforme('No se pudo descargar el informe. Vuelve a intentarlo.')
    } finally {
      setDescargando(false)
    }
  }

  return (
    <section style={{ marginBottom: '14px', padding: '16px', border: '1px solid #694033', borderRadius: '9px', background: '#211713' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'flex-start', gap: '12px' }}>
        <div>
          <h2 style={{ color: '#ffab91', margin: 0 }}>Historial de mermas</h2>
          <p style={{ color: '#ddd', margin: '5px 0 0' }}>{nombreBodega}</p>
        </div>
        <button type="button" onClick={onCerrar} style={botonMiniGris}>Volver a bodega</button>
      </div>
      {onDescargarInforme && (
        <form onSubmit={descargar} style={{ marginTop: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', flexWrap: 'wrap', gap: '8px' }}>
            <label style={{ display: 'grid', gap: '4px' }}>
              Informe
              <select value={periodo} disabled={descargando} style={inputStyle} onChange={(evento) => {
                setPeriodo(evento.target.value)
                setMensajeInforme('')
                setErrorInforme('')
              }}>
                <option value="semanal">Semanal</option>
                <option value="mensual">Mensual</option>
                <option value="anual">Anual</option>
              </select>
            </label>
            <label style={{ display: 'grid', gap: '4px' }}>
              {periodo === 'semanal' ? 'Fecha dentro de la semana' : periodo === 'mensual' ? 'Mes' : 'Año'}
              <input
                key={periodo}
                type={periodo === 'semanal' ? 'date' : periodo === 'mensual' ? 'month' : 'number'}
                min={periodo === 'anual' ? 1000 : undefined}
                max={periodo === 'anual' ? 9998 : undefined}
                value={valores[periodo]}
                disabled={descargando}
                required
                style={inputStyle}
                onChange={(evento) => {
                  setValores({ ...valores, [periodo]: evento.target.value })
                  setMensajeInforme('')
                  setErrorInforme('')
                }}
              />
            </label>
            <button type="submit" disabled={descargando || !rango} style={botonMiniAzul}>
              {descargando ? 'Preparando informe…' : 'Descargar informe Excel'}
            </button>
          </div>
          {rango && <small>{formatearFechaMerma(rango.inicio)} al {formatearFechaMerma(rango.ultimoDia)}</small>}
          {mensajeInforme && <p role="status">{mensajeInforme}</p>}
          {errorInforme && <p role="alert" style={{ color: '#ffab91' }}>{errorInforme}</p>}
        </form>
      )}
      <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '10px 0' }}>
        <button type="button" onClick={() => cambiarPagina([null])} disabled={cargando} style={botonMiniGris}>
          {cargando ? 'Actualizando...' : 'Actualizar historial'}
        </button>
      </div>
      {cargando ? (
        <p role="status" style={{ color: '#ccc' }}>Cargando mermas...</p>
      ) : error ? (
        <p role="alert" style={{ color: '#ffab91' }}>{error}</p>
      ) : mermas.length === 0 ? (
        <p style={{ color: '#bbb', marginBottom: 0 }}>{cursores.length === 1
          ? 'Aún no existen mermas registradas para esta bodega.'
          : 'No hay más registros. Puedes volver a la página anterior.'}</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
            <thead>
              <tr style={{ background: '#3a2923' }}>
                <th style={thStyle}>N° documento</th>
                <th style={thStyle}>Fecha</th>
                <th style={thStyle}>Código</th>
                <th style={thStyle}>Material</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Cantidad</th>
                <th style={thStyle}>Motivo</th>
                <th style={thStyle}>Observación</th>
                <th style={thStyle}>Registrado por</th>
              </tr>
            </thead>
            <tbody>
              {mermas.map((merma) => (
                <tr key={merma.id}>
                  <td style={{ ...tdStyle, fontWeight: 900 }}>{merma.numero_documento || '-'}</td>
                  <td style={tdStyle}>{formatearFechaMerma(merma.fecha, merma.creado_en)}</td>
                  <td style={tdStyle}>{merma.codigo_bodega}</td>
                  <td style={tdStyle}>{merma.descripcion}</td>
                  <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 900 }}>{formatearNumero(merma.cantidad)} {merma.unidad || ''}</td>
                  <td style={tdStyle}>{merma.motivo}</td>
                  <td style={tdStyle}>{merma.observacion || '-'}</td>
                  <td style={tdStyle}>{merma.registrado_por_nombre || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {(cursores.length > 1 || siguiente) && (
        <nav aria-label="Páginas del historial de mermas" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '12px' }}>
          <button type="button" onClick={() => cambiarPagina(cursores.slice(0, -1))} disabled={cargando || cursores.length === 1} style={botonMiniGris}>‹ Anterior</button>
          <span>Página {cursores.length}</span>
          <button type="button" onClick={() => cambiarPagina([...cursores, siguiente])} disabled={cargando || !siguiente} style={botonMiniGris}>Siguiente ›</button>
        </nav>
      )}
    </section>
  )
}

function formatearFechaMerma(fechaMerma, creadoEn) {
  const fechaTexto = String(fechaMerma || '')
  const coincidencia = fechaTexto.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (coincidencia) return `${coincidencia[3]}-${coincidencia[2]}-${coincidencia[1]}`

  if (!creadoEn) return '-'
  const fecha = new Date(creadoEn)
  if (Number.isNaN(fecha.getTime())) return String(creadoEn)
  return fecha.toLocaleDateString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function PanelIngresoProveedor({
  facturaIngreso,
  materialesIngreso,
  materialesInventario,
  onCambiarFactura,
  onCambiarMaterial,
  onAgregarMaterial,
  onQuitarMaterial,
  onGuardar,
  guardando,
  onCerrar,
}) {
  return (
    <div style={panelMovimientoStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'center', marginBottom: '10px' }}>
        <h3 style={{ margin: 0 }}>Ingreso por factura de proveedor</h3>
        <button type="button" onClick={onCerrar} style={botonMiniGris}>
          Cerrar
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(150px, 1fr))', gap: '10px', marginBottom: '12px' }}>
        <CampoTexto label="Fecha" type="date" value={facturaIngreso.fecha} onChange={(valor) => onCambiarFactura('fecha', valor)} />
        <CampoTexto label="Factura" value={facturaIngreso.factura} onChange={(valor) => onCambiarFactura('factura', valor)} placeholder="N° factura" />
        <CampoTexto label="Proveedor" value={facturaIngreso.proveedor} onChange={(valor) => onCambiarFactura('proveedor', valor)} placeholder="Nombre proveedor" />
      </div>

      <TablaMovimientoMateriales
        datalistId="materiales-bodega-ingreso"
        materialesInventario={materialesInventario}
        filas={materialesIngreso}
        onCambiarMaterial={onCambiarMaterial}
        onQuitarMaterial={onQuitarMaterial}
      />

      <CampoObservacion
        value={facturaIngreso.observacion}
        onChange={(valor) => onCambiarFactura('observacion', valor)}
      />

      <div style={accionesPanelStyle}>
        <button type="button" onClick={onAgregarMaterial} style={botonGris}>
          + Agregar material
        </button>
        <button type="button" style={botonVerde}>
          Guardar ingreso
        </button>
      </div>
    </div>
  )
}

function PanelRecepcionarMaterial({
  recepcion,
  materialesRecepcion,
  materialesInventario,
  onCambiarRecepcion,
  onCambiarMaterial,
  onAgregarMaterial,
  onQuitarMaterial,
  onGuardar,
  guardando,
  proximoNumero,
  cargandoProximoNumero,
  onActualizarProximoNumero,
  onCerrar,
}) {
  return (
    <div style={panelMovimientoStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'center', marginBottom: '10px' }}>
        <h3 style={{ margin: 0 }}>Recepcionar material</h3>
        <button type="button" onClick={onCerrar} style={botonMiniGris}>
          Cerrar
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px', marginBottom: '12px' }}>
        <CampoTexto
          label="Fecha"
          type="date"
          value={recepcion.fecha}
          onChange={(valor) => onCambiarRecepcion('fecha', valor)}
        />
        <CampoTexto
          label="Orden de compra"
          value={recepcion.ordenCompra}
          onChange={(valor) => onCambiarRecepcion('ordenCompra', valor)}
          placeholder="N° orden de compra"
        />
        <CampoTexto
          label="N° factura"
          value={recepcion.factura}
          onChange={(valor) => onCambiarRecepcion('factura', valor)}
          placeholder="N° factura"
        />
        <label style={labelStyle}>
          N° recepción
          <input
            type="text"
            value={cargandoProximoNumero
              ? '...'
              : (proximoNumero || '—')}
            readOnly
            aria-readonly="true"
            onFocus={() => {
              if (!proximoNumero && !cargandoProximoNumero) onActualizarProximoNumero?.()
            }}
            style={{ ...inputStyle, color: '#a5d6a7', fontWeight: 800, cursor: 'default' }}
          />
        </label>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '10px' }}>
        <button
          type="button"
          onClick={onGuardar}
          disabled={guardando}
          style={{
            ...botonVerde,
            opacity: guardando ? 0.7 : 1,
            cursor: guardando ? 'not-allowed' : 'pointer',
          }}
        >
          {guardando ? 'Recepcionando...' : 'Recepcionar material'}
        </button>
      </div>

      <h4 style={{ margin: '14px 0 8px' }}>Material recepcionado</h4>
      <TablaMovimientoMateriales
        datalistId="materiales-bodega-recepcion"
        materialesInventario={materialesInventario}
        filas={materialesRecepcion}
        mostrarStock
        onCambiarMaterial={onCambiarMaterial}
        onQuitarMaterial={onQuitarMaterial}
      />

      <div style={accionesPanelStyle}>
        <button type="button" onClick={onAgregarMaterial} style={botonGris}>
          + Agregar material
        </button>
      </div>
    </div>
  )
}

function PanelMisPedidosBodega({ pedidos = [], cargando, error, onActualizar, onSeleccionar, titulo = 'Mis pedidos' }) {
  const conteos = pedidos.reduce((totales, pedido) => {
    const estado = String(pedido.estado_bodega || '').toLowerCase()
    const clave = estado === 'solicitado'
      ? 'aprobacion'
      : estado === 'pendiente'
        ? 'retiro'
        : estado === 'entregado'
          ? 'entregados'
          : estado === 'denegado'
            ? 'denegados'
            : 'otros'
    totales[clave] = Number(totales[clave] || 0) + 1
    return totales
  }, {})

  return (
    <div style={{ ...panelMovimientoStyle, marginTop: '-2px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '12px' }}>
        <div>
          <h3 style={{ margin: 0 }}>{titulo}</h3>
          <small style={{ color: '#aebdc5' }}>Sólo se muestran las solicitudes asociadas a tu usuario.</small>
        </div>
        <button type="button" onClick={onActualizar} disabled={cargando} style={botonAzul}>
          {cargando ? 'Actualizando…' : 'Actualizar'}
        </button>
      </div>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
        <EtiquetaEstadoResumen texto="Pendientes de aprobación" valor={conteos.aprobacion || 0} color="#90caf9" />
        <EtiquetaEstadoResumen texto="Listos para retiro" valor={conteos.retiro || 0} color="#ffcc80" />
        <EtiquetaEstadoResumen texto="Entregados" valor={conteos.entregados || 0} color="#81c784" />
        {(conteos.denegados || 0) > 0 && <EtiquetaEstadoResumen texto="Denegados" valor={conteos.denegados} color="#ef9a9a" />}
      </div>

      {error ? (
        <p style={{ color: '#ff8a80', margin: 0 }}>{error}</p>
      ) : cargando && pedidos.length === 0 ? (
        <p style={{ color: '#bbb', margin: 0 }}>Consultando tus pedidos…</p>
      ) : pedidos.length === 0 ? (
        <p style={{ color: '#bbb', margin: 0 }}>Aún no tienes pedidos registrados.</p>
      ) : (
        <div style={{ display: 'grid', gap: '8px' }}>
          {pedidos.map((pedido) => {
            const estadoVisual = obtenerEstadoVisualPedidoBodega(pedido)
            const unidades = (pedido.items || []).reduce((total, item) => total + Number(item.cantidad || 0), 0)
            const detalle = [
              etiquetaNumeroValeBodega(pedido.numero_vale),
              pedido.fecha ? `Fecha: ${pedido.fecha}` : '',
              pedido.serie ? `Serie: ${pedido.serie}` : '',
              pedido.bodega ? formatearNombreBodega(pedido.bodega) : '',
              `${(pedido.items || []).length} materiales`,
              `${formatearNumero(unidades)} unidades`,
            ].filter(Boolean).join(' | ')

            return (
              <button key={pedido.id} type="button" onClick={() => onSeleccionar?.(pedido)} style={filaPedidoHoyStyle}>
                <span style={{ display: 'grid', gap: '3px', minWidth: 0 }}>
                  <strong>{pedido.serie ? `Pedido serie ${pedido.serie}` : 'Pedido de material'}</strong>
                  <small style={{ color: '#bbb' }}>{detalle}</small>
                </span>
                <strong style={{ color: estadoVisual.color, border: `1px solid ${estadoVisual.borde}`, borderRadius: '999px', padding: '5px 10px', whiteSpace: 'nowrap', background: estadoVisual.fondo }}>
                  {estadoVisual.etiqueta}
                </strong>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function EtiquetaEstadoResumen({ texto, valor, color }) {
  return (
    <span style={{ padding: '7px 10px', border: `1px solid ${color}55`, borderRadius: '8px', background: '#12242d', color }}>
      <strong>{valor}</strong> {texto}
    </span>
  )
}

function PanelPedidosBodegaHoy({ pedidos, onSeleccionar, onImprimir, onImprimirGeneral }) {
  return (
    <div style={{ ...panelMovimientoStyle, marginTop: '-2px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
        <h3 style={{ margin: 0 }}>Pedidos de hoy</h3>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={onImprimir}
            disabled={pedidos.length === 0}
            style={{
              ...botonAzul,
              padding: '8px 14px',
              opacity: pedidos.length === 0 ? 0.65 : 1,
              cursor: pedidos.length === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            Imprimir detalle
          </button>
          <button
            type="button"
            onClick={onImprimirGeneral}
            disabled={pedidos.length === 0}
            style={{
              ...botonAzul,
              padding: '8px 14px',
              opacity: pedidos.length === 0 ? 0.65 : 1,
              cursor: pedidos.length === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            Imprimir general
          </button>
        </div>
      </div>
      {pedidos.length === 0 ? (
        <p style={{ color: '#bbb', margin: 0 }}>No hay pedidos registrados hoy.</p>
      ) : (
        <div style={{ display: 'grid', gap: '8px' }}>
          {pedidos.map((pedido) => {
            const total = (pedido.items || []).length
            const estadoVisual = obtenerEstadoVisualPedidoBodega(pedido)
            const solicitante = pedido.solicitante_nombre || pedido.usuario_nombre || 'Sin usuario'
            const aprobador = obtenerNombreAprobadorPedido(pedido)
            const detalle = [
              pedido.proyecto ? `Proyecto: ${pedido.proyecto}` : '',
              pedido.tipo_modulo ? `Tipo: ${pedido.tipo_modulo}` : '',
              pedido.serie ? `Serie: ${pedido.serie}` : '',
              aprobador ? `Aprobó: ${aprobador}` : '',
              `Total: ${formatearNumero(total)}`,
            ].filter(Boolean).join(' | ')

            return (
              <button
                type="button"
                key={pedido.id || `${pedido.fecha}-${solicitante}-${total}`}
                onClick={() => onSeleccionar?.(pedido)}
                style={filaPedidoHoyStyle}
              >
                <span style={{ display: 'grid', gap: '3px', minWidth: 0 }}>
                  <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {['Pedido', etiquetaNumeroValeBodega(pedido.numero_vale), solicitante].filter(Boolean).join(' | ')}
                  </strong>
                  <small style={{ color: '#bbb', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {detalle}
                  </small>
                </span>
                <strong style={{
                  color: estadoVisual.color,
                  border: `1px solid ${estadoVisual.borde}`,
                  borderRadius: '999px',
                  padding: '5px 10px',
                  whiteSpace: 'nowrap',
                  background: estadoVisual.fondo,
                }}>
                  {estadoVisual.etiqueta}
                </strong>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function PanelDevolucionesBodegaHoy({ devoluciones, onSeleccionar }) {
  return (
    <div style={{ ...panelMovimientoStyle, marginTop: '-2px' }}>
      <h3 style={{ margin: '0 0 10px' }}>Devoluciones de hoy</h3>
      {devoluciones.length === 0 ? (
        <p style={{ color: '#bbb', margin: 0 }}>No hay devoluciones registradas hoy.</p>
      ) : (
        <div style={{ display: 'grid', gap: '8px' }}>
          {devoluciones.map((devolucion) => {
            const totalReferencias = (devolucion.items || []).length
            const totalUnidades = (devolucion.items || []).reduce((total, item) => total + Number(item.cantidad || 0), 0)
            const estadoVisual = obtenerEstadoVisualDevolucionBodega(devolucion)
            const usuario = devolucion.solicitante_nombre || devolucion.usuario_nombre || 'Sin usuario'

            return (
              <button
                type="button"
                key={devolucion.id || `${devolucion.fecha}-${usuario}-${totalReferencias}`}
                onClick={() => onSeleccionar?.(devolucion)}
                style={filaPedidoHoyStyle}
              >
                <span style={{ display: 'grid', gap: '3px', minWidth: 0 }}>
                  <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {['Devolución', etiquetaNumeroValeBodega(devolucion.numero_vale), usuario].filter(Boolean).join(' | ')}
                  </strong>
                  <small style={{ color: '#bbb', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {totalReferencias} materiales | {formatearNumero(totalUnidades)} unidades
                    {devolucion.entregado_por ? ` | Recibió: ${devolucion.entregado_por}` : ''}
                  </small>
                </span>
                <strong style={{
                  color: estadoVisual.color,
                  border: `1px solid ${estadoVisual.borde}`,
                  borderRadius: '999px',
                  padding: '5px 10px',
                  whiteSpace: 'nowrap',
                  background: estadoVisual.fondo,
                }}>
                  {estadoVisual.etiqueta}
                </strong>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function PanelHistorialValesBodega({
  pedidos,
  fecha,
  cargando,
  onCambiarFecha,
  onActualizar,
  onSeleccionar,
  onImprimir,
  onImprimirGeneral,
}) {
  return (
    <div style={{ ...panelMovimientoStyle, marginBottom: '12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '10px' }}>
        <h3 style={{ margin: 0 }}>Historial de vales</h3>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <input
            type="date"
            value={fecha}
            onChange={(e) => onCambiarFecha?.(e.target.value)}
            style={{ ...inputStyle, width: '170px' }}
          />
          <button type="button" onClick={onActualizar} style={botonAzul}>
            Actualizar
          </button>
          <button
            type="button"
            onClick={onImprimir}
            disabled={pedidos.length === 0}
            style={{
              ...botonAzul,
              padding: '8px 14px',
              opacity: pedidos.length === 0 ? 0.65 : 1,
              cursor: pedidos.length === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            Imprimir detalle
          </button>
          <button
            type="button"
            onClick={onImprimirGeneral}
            disabled={pedidos.length === 0}
            style={{
              ...botonAzul,
              padding: '8px 14px',
              opacity: pedidos.length === 0 ? 0.65 : 1,
              cursor: pedidos.length === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            Imprimir general
          </button>
        </div>
      </div>

      {cargando ? (
        <p style={{ color: '#bbb', margin: 0 }}>Cargando vales...</p>
      ) : pedidos.length === 0 ? (
        <p style={{ color: '#bbb', margin: 0 }}>No hay pedidos registrados para esta fecha.</p>
      ) : (
        <div style={{ display: 'grid', gap: '8px' }}>
          {pedidos.map((pedido) => {
            const total = (pedido.items || []).length
            const estadoVisual = obtenerEstadoVisualPedidoBodega(pedido)
            const solicitante = pedido.solicitante_nombre || pedido.usuario_nombre || 'Sin usuario'
            const aprobador = obtenerNombreAprobadorPedido(pedido)
            const detalle = [
              pedido.proyecto ? `Proyecto: ${pedido.proyecto}` : '',
              pedido.tipo_modulo ? `Tipo: ${pedido.tipo_modulo}` : '',
              pedido.serie ? `Serie: ${pedido.serie}` : '',
              aprobador ? `Aprobó: ${aprobador}` : '',
              `Total: ${formatearNumero(total)}`,
            ].filter(Boolean).join(' | ')

            return (
              <button
                type="button"
                key={pedido.id || `${pedido.fecha}-${solicitante}-${total}`}
                onClick={() => onSeleccionar?.(pedido)}
                style={filaPedidoHoyStyle}
              >
                <span style={{ display: 'grid', gap: '3px', minWidth: 0 }}>
                  <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {['Pedido', etiquetaNumeroValeBodega(pedido.numero_vale), solicitante].filter(Boolean).join(' | ')}
                  </strong>
                  <small style={{ color: '#bbb', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {detalle}
                  </small>
                </span>
                <strong style={{
                  color: estadoVisual.color,
                  border: `1px solid ${estadoVisual.borde}`,
                  borderRadius: '999px',
                  padding: '5px 10px',
                  whiteSpace: 'nowrap',
                  background: estadoVisual.fondo,
                }}>
                  {estadoVisual.etiqueta}
                </strong>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function PanelRecepcionesBodega({
  recepciones,
  rango,
  fecha,
  onCambiarRango,
  onCambiarFecha,
  onActualizar,
  onSeleccionar,
}) {
  return (
    <div style={{ ...panelMovimientoStyle, marginTop: '-2px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '10px' }}>
        <h3 style={{ margin: 0 }}>Material recepcionado</h3>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={rango}
            onChange={(e) => onCambiarRango?.(e.target.value)}
            style={{ ...inputStyle, width: '120px' }}
          >
            <option value="dia">Día</option>
            <option value="semana">Semana</option>
            <option value="mes">Mes</option>
            <option value="anio">Año</option>
          </select>
          <input
            type={tipoInputRangoRecepcion(rango)}
            value={fecha}
            onChange={(e) => onCambiarFecha?.(e.target.value)}
            min={rango === 'anio' ? '2000' : undefined}
            max={rango === 'anio' ? '2100' : undefined}
            style={{ ...inputStyle, width: rango === 'anio' ? '110px' : '170px' }}
          />
          <button type="button" onClick={onActualizar} style={botonAzul}>
            Actualizar
          </button>
        </div>
      </div>
      {recepciones.length === 0 ? (
        <p style={{ color: '#bbb', margin: 0 }}>No hay recepciones registradas en este rango.</p>
      ) : (
        <div style={{ display: 'grid', gap: '8px' }}>
          {recepciones.map((recepcion) => (
            <button
              type="button"
              key={recepcion.id}
              onClick={() => onSeleccionar?.(recepcion)}
              style={filaPedidoHoyStyle}
            >
              <span style={{ display: 'grid', gap: '3px', minWidth: 0 }}>
                <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {recepcion.fecha || '-'} | OC: {recepcion.orden_compra || '-'} | Factura: {recepcion.numero_factura || '-'} | Recepción: {recepcion.numero_recepcion || '-'}
                </strong>
                <small style={{ color: '#bbb', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {recepcion.bodega || 'Sin bodega'} | {(recepcion.items || []).length} materiales
                </small>
              </span>
              <strong style={{
                color: '#66bb6a',
                border: '1px solid #2e7d32',
                borderRadius: '999px',
                padding: '5px 10px',
                whiteSpace: 'nowrap',
                background: '#15351c',
              }}>
                Ver detalle
              </strong>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function PanelDespachosBodega({
  despachos,
  rango,
  fecha,
  onCambiarRango,
  onCambiarFecha,
  onActualizar,
  onSeleccionar,
}) {
  return (
    <div style={{ ...panelMovimientoStyle, marginTop: '-2px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '10px' }}>
        <h3 style={{ margin: 0 }}>Material despachado</h3>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={rango}
            onChange={(e) => onCambiarRango?.(e.target.value)}
            style={{ ...inputStyle, width: '120px' }}
          >
            <option value="dia">Día</option>
            <option value="semana">Semana</option>
            <option value="mes">Mes</option>
            <option value="anio">Año</option>
          </select>
          <input
            type={tipoInputRangoRecepcion(rango)}
            value={fecha}
            onChange={(e) => onCambiarFecha?.(e.target.value)}
            min={rango === 'anio' ? '2000' : undefined}
            max={rango === 'anio' ? '2100' : undefined}
            style={{ ...inputStyle, width: rango === 'anio' ? '110px' : '170px' }}
          />
          <button type="button" onClick={onActualizar} style={botonAzul}>
            Actualizar
          </button>
        </div>
      </div>
      {despachos.length === 0 ? (
        <p style={{ color: '#bbb', margin: 0 }}>No hay despachos registrados en este rango.</p>
      ) : (
        <div style={{ display: 'grid', gap: '8px' }}>
          {despachos.map((despacho) => (
            <button
              type="button"
              key={despacho.id}
              onClick={() => onSeleccionar?.(despacho)}
              style={filaPedidoHoyStyle}
            >
              <span style={{ display: 'grid', gap: '3px', minWidth: 0 }}>
                <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {despacho.fecha || '-'} | Documento: {despacho.documento || '-'}
                </strong>
                <small style={{ color: '#bbb', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {despacho.bodega || 'Sin bodega'} | {despacho.usuario_nombre || 'Sin usuario'} | {(despacho.items || []).length} materiales
                </small>
              </span>
              <strong style={{
                color: '#ffcc80',
                border: '1px solid #ef6c00',
                borderRadius: '999px',
                padding: '5px 10px',
                whiteSpace: 'nowrap',
                background: '#3a2610',
              }}>
                Ver detalle
              </strong>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function DetalleRecepcionBodega({ recepcion, onCerrar }) {
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={modalDetalleBodegaOverlayStyle}
    >
      <div style={modalDetalleBodegaStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'flex-start', marginBottom: '12px' }}>
          <div>
            <h3 style={{ margin: 0 }}>Recepción de material</h3>
            <p style={{ margin: '6px 0 0', color: '#ccc' }}>
              {recepcion.fecha || ''} | {recepcion.usuario_nombre || 'Sin usuario'}
            </p>
          </div>
          <button type="button" onClick={onCerrar} style={botonMiniGris}>
            Cerrar
          </button>
        </div>

        <div style={{ padding: '10px', border: '1px solid #455a64', borderRadius: '8px', background: '#1f2529', color: '#cfd8dc', marginBottom: '12px' }}>
          <div><strong>Orden de compra:</strong> {recepcion.orden_compra || '-'}</div>
          <div><strong>N° factura:</strong> {recepcion.numero_factura || '-'}</div>
          <div><strong>N° recepción:</strong> {recepcion.numero_recepcion || '-'}</div>
          <div><strong>Bodega:</strong> {recepcion.bodega || '-'}</div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '620px' }}>
            <thead>
              <tr style={{ background: '#333' }}>
                <th style={{ ...thStyle, width: '190px' }}>Código</th>
                <th style={thStyle}>Material</th>
                <th style={thStyle}>Unidad</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Cantidad</th>
              </tr>
            </thead>
            <tbody>
              {(recepcion.items || []).map((item) => (
                <tr key={item.id || `${item.codigo_bodega}-${item.descripcion}`}>
                  <td style={tdStyle}>{item.codigo_bodega || '-'}</td>
                  <td style={tdStyle}>{item.descripcion || '-'}</td>
                  <td style={tdStyle}>{item.unidad || '-'}</td>
                  <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 900 }}>{formatearNumero(item.cantidad)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {(recepcion.items || []).length === 0 && (
          <p style={{ color: '#bbb' }}>Esta recepción no tiene materiales asociados.</p>
        )}
      </div>
    </div>
  )
}

function DetalleTraspasoBodega({ traspaso, recepcionando, onRecepcionar, onCerrar }) {
  const nombreOrigen = formatearNombreBodega(traspaso.bodega)
  const nombreDestino = formatearNombreBodega(traspaso.bodega_destino)

  return (
    <div onClick={(e) => e.stopPropagation()} style={modalDetalleBodegaOverlayStyle}>
      <div style={modalDetalleBodegaStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'flex-start', marginBottom: '12px' }}>
          <div>
            <h3 style={{ margin: 0 }}>Material por recepcionar</h3>
            <p style={{ margin: '6px 0 0', color: '#ccc' }}>
              {traspaso.fecha || ''} | {traspaso.usuario_nombre || 'Sin usuario'}
            </p>
          </div>
          <button type="button" onClick={onCerrar} style={botonMiniGris}>Cerrar</button>
        </div>

        <div style={{ padding: '10px', border: '1px solid #2e7d32', borderRadius: '8px', background: '#142c1b', color: '#a5d6a7', marginBottom: '12px' }}>
          <div><strong>Documento:</strong> {traspaso.documento || '-'}</div>
          <div><strong>Desde:</strong> {nombreOrigen}</div>
          <div><strong>Hacia:</strong> {nombreDestino}</div>
          <div><strong>Estado:</strong> Pendiente de recepción</div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '620px' }}>
            <thead>
              <tr style={{ background: '#333' }}>
                <th style={{ ...thStyle, width: '190px' }}>Código</th>
                <th style={thStyle}>Material</th>
                <th style={thStyle}>Unidad</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Cantidad</th>
              </tr>
            </thead>
            <tbody>
              {(traspaso.items || []).map((item) => (
                <tr key={item.id || `${item.codigo_bodega}-${item.descripcion}`}>
                  <td style={tdStyle}>{item.codigo_bodega || '-'}</td>
                  <td style={tdStyle}>{item.descripcion || '-'}</td>
                  <td style={tdStyle}>{item.unidad || '-'}</td>
                  <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 900 }}>{formatearNumero(item.cantidad)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '14px' }}>
          <button
            type="button"
            onClick={onRecepcionar}
            disabled={recepcionando || !(traspaso.items || []).length}
            style={{
              ...botonVerde,
              opacity: recepcionando || !(traspaso.items || []).length ? 0.65 : 1,
              cursor: recepcionando ? 'wait' : 'pointer',
            }}
          >
            {recepcionando ? 'Recepcionando...' : 'Recepcionar material'}
          </button>
        </div>
      </div>
    </div>
  )
}

function DetalleDespachoBodega({ despacho, onCerrar }) {
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={modalDetalleBodegaOverlayStyle}
    >
      <div style={modalDetalleBodegaStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'flex-start', marginBottom: '12px' }}>
          <div>
            <h3 style={{ margin: 0 }}>Despacho de material</h3>
            <p style={{ margin: '6px 0 0', color: '#ccc' }}>
              {despacho.fecha || ''} | {despacho.usuario_nombre || 'Sin usuario'}
            </p>
          </div>
          <button type="button" onClick={onCerrar} style={botonMiniGris}>
            Cerrar
          </button>
        </div>

        <div style={{ padding: '10px', border: '1px solid #5d4037', borderRadius: '8px', background: '#2a1d18', color: '#ffcc80', marginBottom: '12px' }}>
          <div><strong>N° documento:</strong> {despacho.documento || '-'}</div>
          <div><strong>Bodega:</strong> {despacho.bodega || '-'}</div>
          {despacho.destino_tipo === 'bodega' && (
            <>
              <div><strong>Enviado a:</strong> {formatearNombreBodega(despacho.bodega_destino)}</div>
              <div><strong>Estado del traspaso:</strong> {despacho.estado_traspaso === 'recibido' ? 'Recepcionado' : 'Pendiente de recepción'}</div>
              {despacho.recibido_por && <div><strong>Recibido por:</strong> {despacho.recibido_por}</div>}
            </>
          )}
          {despacho.destino_tipo !== 'bodega' && (
            <div><strong>Obra de destino:</strong> {despacho.obra_destino || 'Sin especificar'}</div>
          )}
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '620px' }}>
            <thead>
              <tr style={{ background: '#333' }}>
                <th style={{ ...thStyle, width: '190px' }}>Código</th>
                <th style={thStyle}>Material</th>
                <th style={thStyle}>Unidad</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Cantidad</th>
              </tr>
            </thead>
            <tbody>
              {(despacho.items || []).map((item) => (
                <tr key={item.id || `${item.codigo_bodega}-${item.descripcion}`}>
                  <td style={tdStyle}>{item.codigo_bodega || '-'}</td>
                  <td style={tdStyle}>{item.descripcion || '-'}</td>
                  <td style={tdStyle}>{item.unidad || '-'}</td>
                  <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 900 }}>{formatearNumero(item.cantidad)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {(despacho.items || []).length === 0 && (
          <p style={{ color: '#bbb' }}>Este despacho no tiene materiales asociados.</p>
        )}
      </div>
    </div>
  )
}

function PanelCodigosBarraBodega({
  codigos = [],
  materialesInventario = [],
  cargando,
  guardando,
  onGuardar,
  onEliminar,
  onActualizar,
  onCerrar,
}) {
  const [formulario, setFormulario] = useState({
    id: '',
    codigoBarra: '',
    codigoBodega: '',
    descripcion: '',
    cantidadPorEscaneo: '1',
  })
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [paginaCodigos, setPaginaCodigos] = useState(1)
  const [mensaje, setMensaje] = useState(null)
  const [mostrarSugerenciasCodigo, setMostrarSugerenciasCodigo] = useState(false)
  const formularioCodigoRef = useRef(null)

  function desplazarAFormularioCodigo() {
    window.requestAnimationFrame(() => {
      formularioCodigoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  const filasCodigos = useMemo(() => {
    const inventarioPorCodigo = new Map()
    const codigosPorMaterial = new Map()

    for (const material of materialesInventario) {
      const clave = normalizarBusqueda(material.codigo)
      if (clave) inventarioPorCodigo.set(clave, material)
    }

    for (const codigo of codigos) {
      const clave = normalizarBusqueda(codigo.codigoBodega)
      if (!clave) continue
      const actuales = codigosPorMaterial.get(clave) || []
      actuales.push(codigo)
      codigosPorMaterial.set(clave, actuales)
    }

    const filasInventario = materialesInventario.flatMap((material, indiceInventario) => {
      const clave = normalizarBusqueda(material.codigo)
      const equivalencias = codigosPorMaterial.get(clave) || []
      if (equivalencias.length === 0) {
        return [{
          id: '',
          codigoBodega: material.codigo || '',
          codigoBarra: material.codigo || '',
          descripcion: material.descripcion || '',
          cantidadPorEscaneo: 1,
          estado: 'sin_configurar',
          indiceInventario,
        }]
      }

      return equivalencias.map((item) => ({
        ...item,
        descripcion: material.descripcion || item.descripcion || '',
        estado: normalizarBusqueda(item.codigoBarra) === clave ? 'codigo_bodega' : 'externo',
        indiceInventario,
      }))
    })

    const filasFueraInventario = codigos
      .filter((item) => !inventarioPorCodigo.has(normalizarBusqueda(item.codigoBodega)))
      .map((item) => ({
        ...item,
        estado: 'fuera_inventario',
        indiceInventario: Number.MAX_SAFE_INTEGER,
      }))

    return [...filasInventario, ...filasFueraInventario]
  }, [codigos, materialesInventario])

  const codigosFiltrados = useMemo(() => {
    const texto = normalizarBusqueda(busqueda)
    return filasCodigos.filter((item) => {
      if (filtroEstado !== 'todos' && item.estado !== filtroEstado) return false
      if (!texto) return true
      return normalizarBusqueda(item.codigoBarra).includes(texto) ||
        normalizarBusqueda(item.codigoBodega).includes(texto) ||
        normalizarBusqueda(item.descripcion).includes(texto)
    })
  }, [busqueda, filasCodigos, filtroEstado])
  const tamanoPaginaCodigos = 75
  const totalPaginasCodigos = Math.max(1, Math.ceil(codigosFiltrados.length / tamanoPaginaCodigos))
  const paginaCodigosSegura = Math.min(paginaCodigos, totalPaginasCodigos)
  const codigosPagina = useMemo(() => {
    const inicio = (paginaCodigosSegura - 1) * tamanoPaginaCodigos
    return codigosFiltrados.slice(inicio, inicio + tamanoPaginaCodigos)
  }, [codigosFiltrados, paginaCodigosSegura])

  const codigosInventario = useMemo(
    () => new Set(materialesInventario.map((item) => normalizarBusqueda(item.codigo)).filter(Boolean)),
    [materialesInventario],
  )
  const materialesConCodigoExterno = useMemo(() => new Set(
    codigos
      .filter((item) => (
        codigosInventario.has(normalizarBusqueda(item.codigoBodega)) &&
        normalizarBusqueda(item.codigoBarra) !== normalizarBusqueda(item.codigoBodega)
      ))
      .map((item) => normalizarBusqueda(item.codigoBodega)),
  ).size, [codigos, codigosInventario])
  const materialesConfigurados = useMemo(() => new Set(
    codigos
      .filter((item) => codigosInventario.has(normalizarBusqueda(item.codigoBodega)))
      .map((item) => normalizarBusqueda(item.codigoBodega)),
  ).size, [codigos, codigosInventario])
  const materialesSinConfigurar = Math.max(0, materialesInventario.length - materialesConfigurados)

  function cambiarFormulario(campo, valor) {
    setFormulario((actual) => ({ ...actual, [campo]: valor }))
  }

  function seleccionarMaterial(material) {
    setFormulario((actual) => ({
      ...actual,
      codigoBodega: material.codigo || '',
      descripcion: material.descripcion || '',
    }))
    setMostrarSugerenciasCodigo(false)
  }

  async function guardarActual() {
    setMensaje({ tipo: 'info', texto: formulario.id ? 'Actualizando código de barra...' : 'Guardando código de barra...' })
    const resultado = await onGuardar?.(formulario)
    const ok = resultado === true || resultado?.ok
    if (!ok) {
      const detalle = resultado?.error ? ` Detalle: ${resultado.error}` : ''
      setMensaje({ tipo: 'error', texto: `No se pudo guardar. Revisa permisos RLS de la tabla bodega_codigos_barra.${detalle}` })
      return
    }
    setFormulario({
      id: '',
      codigoBarra: '',
      codigoBodega: '',
      descripcion: '',
      cantidadPorEscaneo: '1',
    })
    setMostrarSugerenciasCodigo(false)
    setMensaje({ tipo: 'ok', texto: formulario.id ? 'Código de barra actualizado correctamente.' : 'Código de barra guardado correctamente.' })
  }

  function editarCodigo(item) {
    setFormulario({
      id: item.id || '',
      codigoBarra: item.codigoBarra || '',
      codigoBodega: item.codigoBodega || '',
      descripcion: item.descripcion || obtenerDescripcionMaterialPorCodigo(item.codigoBodega, materialesInventario) || '',
      cantidadPorEscaneo: String(item.cantidadPorEscaneo || 1),
    })
    setMostrarSugerenciasCodigo(false)
    setMensaje({ tipo: 'info', texto: 'Editando código de barra. Modifica los datos y presiona Actualizar código.' })
    desplazarAFormularioCodigo()
  }

  function configurarCodigoInventario(item) {
    if (item.id) {
      editarCodigo(item)
      return
    }
    setFormulario({
      id: '',
      codigoBarra: item.codigoBodega || '',
      codigoBodega: item.codigoBodega || '',
      descripcion: item.descripcion || '',
      cantidadPorEscaneo: String(item.cantidadPorEscaneo || 1),
    })
    setMostrarSugerenciasCodigo(false)
    setMensaje({
      tipo: 'info',
      texto: 'Configura la cantidad por escaneo. Si el producto tiene un código externo, reemplaza el código de barra antes de guardar.',
    })
    desplazarAFormularioCodigo()
  }

  function cancelarEdicion() {
    setFormulario({
      id: '',
      codigoBarra: '',
      codigoBodega: '',
      descripcion: '',
      cantidadPorEscaneo: '1',
    })
    setMostrarSugerenciasCodigo(false)
    setMensaje(null)
  }

  const sugerencias = obtenerSugerenciasMateriales(
    formulario.codigoBodega || formulario.descripcion,
    materialesInventario,
  )

  return (
    <div style={panelMovimientoStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'center', marginBottom: '10px' }}>
        <div>
          <h3 style={{ margin: 0 }}>Códigos de barra</h3>
          <p style={{ color: '#bbb', margin: '4px 0 0', fontSize: '13px' }}>
            {formulario.id ? 'Actualiza la equivalencia seleccionada.' : 'Asocia códigos externos de proveedor al código interno de bodega.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button type="button" onClick={onActualizar} style={botonMiniGris}>
            {cargando ? 'Cargando...' : 'Actualizar'}
          </button>
          <button type="button" onClick={onCerrar} style={botonMiniGris}>
            Cerrar
          </button>
        </div>
      </div>

      <div ref={formularioCodigoRef} style={{ display: 'grid', gridTemplateColumns: 'minmax(160px, 1fr) minmax(150px, 1fr) minmax(240px, 2fr) minmax(120px, 0.7fr) auto', gap: '10px', alignItems: 'end', marginBottom: '12px', scrollMarginTop: '14px' }}>
        <CampoTexto
          label="Código de barra"
          value={formulario.codigoBarra}
          onChange={(valor) => cambiarFormulario('codigoBarra', valor)}
          placeholder="Escanea o escribe el código"
        />
        <CampoTexto
          label="Código bodega"
          value={formulario.codigoBodega}
          onChange={(valor) => cambiarFormulario('codigoBodega', valor)}
          placeholder="Código interno"
        />
        <label style={{ display: 'grid', gap: '5px', position: 'relative' }}>
          <strong>Material</strong>
          <input
            type="text"
            value={formulario.descripcion}
            onChange={(e) => {
              cambiarFormulario('descripcion', e.target.value)
              setMostrarSugerenciasCodigo(true)
            }}
            onFocus={() => setMostrarSugerenciasCodigo(true)}
            onBlur={() => setMostrarSugerenciasCodigo(false)}
            placeholder="Buscar material"
            style={inputStyle}
          />
          {mostrarSugerenciasCodigo && (formulario.descripcion || formulario.codigoBodega) && sugerencias.length > 0 && (
            <div style={{ ...sugerenciasMaterialStyle, position: 'absolute', top: '70px', left: 0, right: 0, zIndex: 2100 }}>
              {sugerencias.map((material) => (
                <button
                  key={`codigo-barra-${material.codigo}-${material.descripcion}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault()
                    seleccionarMaterial(material)
                  }}
                  style={botonSugerenciaMaterialStyle}
                  title={material.descripcion}
                >
                  <span>{material.descripcion}</span>
                  <small style={{ color: '#9fb3c8', fontWeight: 800 }}>{material.codigo}</small>
                </button>
              ))}
            </div>
          )}
        </label>
        <CampoTexto
          label="Cant. por escaneo"
          type="number"
          value={formulario.cantidadPorEscaneo}
          onChange={(valor) => cambiarFormulario('cantidadPorEscaneo', valor)}
          placeholder="1"
        />
        <button
          type="button"
          onClick={guardarActual}
          disabled={guardando || !formulario.codigoBarra.trim() || !formulario.codigoBodega.trim()}
          style={{
            ...botonVerde,
            opacity: guardando || !formulario.codigoBarra.trim() || !formulario.codigoBodega.trim() ? 0.7 : 1,
            cursor: guardando || !formulario.codigoBarra.trim() || !formulario.codigoBodega.trim() ? 'not-allowed' : 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          {guardando ? 'Guardando...' : formulario.id ? 'Actualizar código' : 'Guardar código'}
        </button>
      </div>

      {formulario.id && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '10px' }}>
          <button type="button" onClick={cancelarEdicion} style={botonMiniGris}>
            Cancelar edición
          </button>
        </div>
      )}

      {mensaje && (
        <div
          style={{
            padding: '9px 10px',
            borderRadius: '8px',
            border: `1px solid ${mensaje.tipo === 'ok' ? '#66bb6a' : mensaje.tipo === 'error' ? '#ef5350' : '#607d8b'}`,
            background: mensaje.tipo === 'ok' ? '#14351a' : mensaje.tipo === 'error' ? '#3a1717' : '#263238',
            color: mensaje.tipo === 'ok' ? '#a5d6a7' : mensaje.tipo === 'error' ? '#ff8a80' : '#d7e3ea',
            fontWeight: 800,
            marginBottom: '10px',
          }}
        >
          {mensaje.texto}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px', marginBottom: '12px' }}>
        <div style={cardResumenCodigoStyle}><small>Materiales del inventario</small><strong>{materialesInventario.length}</strong></div>
        <div style={cardResumenCodigoStyle}><small>Con código externo</small><strong style={{ color: '#81d4fa' }}>{materialesConCodigoExterno}</strong></div>
        <div style={cardResumenCodigoStyle}><small>Sin configurar</small><strong style={{ color: '#ffe082' }}>{materialesSinConfigurar}</strong></div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(260px, 1fr) minmax(190px, 260px)', gap: '10px', marginBottom: '10px' }}>
        <label style={{ display: 'grid', gap: '5px' }}>
          <strong>Buscar material</strong>
          <input
            type="text"
            value={busqueda}
            onChange={(e) => {
              setBusqueda(e.target.value)
              setPaginaCodigos(1)
            }}
            placeholder="Buscar por código de barra, código bodega o material"
            style={inputStyle}
          />
        </label>
        <label style={{ display: 'grid', gap: '5px' }}>
          <strong>Mostrar</strong>
          <select value={filtroEstado} onChange={(e) => {
            setFiltroEstado(e.target.value)
            setPaginaCodigos(1)
          }} style={inputStyle}>
            <option value="todos">Todos los materiales</option>
            <option value="externo">Código externo</option>
            <option value="codigo_bodega">Código bodega configurado</option>
            <option value="sin_configurar">Sin configurar</option>
            <option value="fuera_inventario">Fuera del inventario</option>
          </select>
        </label>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '980px' }}>
          <thead>
            <tr style={{ background: '#333' }}>
              <th style={thStyle}>Código bodega</th>
              <th style={thStyle}>Material</th>
              <th style={thStyle}>Código de lectura</th>
              <th style={{ ...thStyle, width: '170px' }}>Tipo</th>
              <th style={{ ...thStyle, width: '130px', textAlign: 'right' }}>Cant. escaneo</th>
              <th style={{ ...thStyle, width: '170px', textAlign: 'center' }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {codigosPagina.map((item) => (
              <tr key={item.id || `${item.estado}-${item.codigoBarra}-${item.codigoBodega}-${item.indiceInventario}`}>
                <td style={tdStyle}>{item.codigoBodega}</td>
                <td style={tdStyle}>{item.descripcion || obtenerDescripcionMaterialPorCodigo(item.codigoBodega, materialesInventario)}</td>
                <td style={{ ...tdStyle, fontWeight: 900 }}>{item.codigoBarra || item.codigoBodega}</td>
                <td style={tdStyle}>
                  <span style={estiloEstadoCodigo(item.estado)}>{etiquetaEstadoCodigo(item.estado)}</span>
                </td>
                <td style={{ ...tdStyle, width: '130px', textAlign: 'right', fontWeight: 900 }}>{formatearNumero(item.cantidadPorEscaneo || 1)}</td>
                <td style={{ ...tdStyle, width: '170px', textAlign: 'center' }}>
                  <button type="button" onClick={() => configurarCodigoInventario(item)} style={{ ...botonMiniAzul, marginRight: item.id ? '8px' : 0 }}>
                    {item.id ? 'Editar' : 'Configurar'}
                  </button>
                  {item.id && (
                    <button type="button" onClick={() => onEliminar?.(item.id)} style={botonIconoRojo}>
                      ×
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {codigosFiltrados.length > tamanoPaginaCodigos && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '12px' }}>
          <button type="button" onClick={() => setPaginaCodigos(Math.max(1, paginaCodigosSegura - 1))} disabled={paginaCodigosSegura === 1} style={botonGris}>‹ Anterior</button>
          <strong style={{ color: '#b8d4df' }}>Página {paginaCodigosSegura} de {totalPaginasCodigos} · {codigosFiltrados.length} materiales</strong>
          <button type="button" onClick={() => setPaginaCodigos(Math.min(totalPaginasCodigos, paginaCodigosSegura + 1))} disabled={paginaCodigosSegura === totalPaginasCodigos} style={botonGris}>Siguiente ›</button>
        </div>
      )}

      {!cargando && codigosFiltrados.length === 0 && (
        <p style={{ color: '#bbb', marginBottom: 0 }}>No hay materiales que coincidan con la búsqueda o el filtro.</p>
      )}
    </div>
  )
}

function obtenerDescripcionMaterialPorCodigo(codigoBodega, materialesInventario = []) {
  const encontrado = materialesInventario.find((item) => (
    normalizarBusqueda(item.codigo) === normalizarBusqueda(codigoBodega)
  ))
  return encontrado?.descripcion || ''
}

function etiquetaEstadoCodigo(estado) {
  if (estado === 'externo') return 'Código externo'
  if (estado === 'codigo_bodega') return 'Código bodega'
  if (estado === 'fuera_inventario') return 'Fuera del inventario'
  return 'Sin configurar'
}

function estiloEstadoCodigo(estado) {
  const colores = estado === 'externo'
    ? { fondo: '#0d47a1', borde: '#64b5f6', texto: '#bbdefb' }
    : estado === 'codigo_bodega'
      ? { fondo: '#1b5e20', borde: '#66bb6a', texto: '#c8e6c9' }
      : estado === 'fuera_inventario'
        ? { fondo: '#5d4037', borde: '#bcaaa4', texto: '#efebe9' }
        : { fondo: '#4e342e', borde: '#ffb74d', texto: '#ffe0b2' }

  return {
    display: 'inline-block',
    padding: '4px 8px',
    border: `1px solid ${colores.borde}`,
    borderRadius: '999px',
    background: colores.fondo,
    color: colores.texto,
    fontSize: '12px',
    fontWeight: 900,
    whiteSpace: 'nowrap',
  }
}

function DetalleSolicitudBodega({
  alerta,
  entregando,
  recepcionandoDevolucion,
  materialesInventario = [],
  codigosBarraBodega = [],
  puedeEditar,
  puedeEditarEntregados,
  puedeEditarDatosVale,
  puedeGestionar,
  puedeEntregar,
  puedeAprobar,
  puedeDevolverDesdeVale,
  puedeSolicitarAnulacion,
  puedeResolverAnulacion,
  onGestionarVale,
  onEntregaCorregida,
  onRevisionAnulacion,
  onValeAnulado,
  onEditar,
  onActualizarPedido,
  onAprobar,
  onEntregar,
  onRecepcionarDevolucion,
  onDenegar,
  onCerrar,
}) {
  const [editando, setEditando] = useState(false)
  const [editandoDatosVale, setEditandoDatosVale] = useState(false)
  const [guardandoEdicion, setGuardandoEdicion] = useState(false)
  const [itemsEditados, setItemsEditados] = useState([])
  const [datosValeEditados, setDatosValeEditados] = useState(() => obtenerDatosEditablesVale(alerta))
  const [filaSugerenciasEdicion, setFilaSugerenciasEdicion] = useState(null)
  const [textoEscaner, setTextoEscaner] = useState('')
  const [mostrarCamaraEscaner, setMostrarCamaraEscaner] = useState(false)
  const [cantidadesEscaneadas, setCantidadesEscaneadas] = useState(() => leerEscaneosPedido(alerta?.id))
  const [mensajeEscaner, setMensajeEscaner] = useState(null)
  const [ajusteEscaneoPendiente, setAjusteEscaneoPendiente] = useState(null)
  const [guardandoAjusteEscaneo, setGuardandoAjusteEscaneo] = useState(false)
  const [indiceCambioMaterial, setIndiceCambioMaterial] = useState(null)
  const [guardandoCambioMaterial, setGuardandoCambioMaterial] = useState(false)
  const [verificandoEntrega, setVerificandoEntrega] = useState(false)
  const [opcionesCierre, setOpcionesCierre] = useState(null)
  const dialogoCierreRef = useRef(null)
  const tituloCierreId = useId()
  const [confirmarAprobacion, setConfirmarAprobacion] = useState(false)
  const [errorCorreccion, setErrorCorreccion] = useState('')
  const [revisionCorreccion, setRevisionCorreccion] = useState(0)
  const [historialCorrecciones, setHistorialCorrecciones] = useState(null)
  const [errorHistorialCorrecciones, setErrorHistorialCorrecciones] = useState('')
  const inputEscanerRef = useRef(null)
  const panelEscanerPedidoRef = useRef(null)
  const esPedido = alerta?.tipo_ingreso === 'pedido_app'
  const esDevolucion = alerta?.tipo_ingreso === 'devolucion_app'
  const estadoPedido = String(alerta?.estado_bodega || '').toLowerCase()
  const solicitado = estadoPedido === 'solicitado'
  const entregado = estadoPedido === 'entregado'
  const denegado = estadoPedido === 'denegado'
  const anulado = estadoPedido === 'anulado'
  const puedeEditarEstePedido = puedeEditar && esPedido && !anulado
    && !alerta.entrega_registrada && !alerta.tiene_devoluciones_vinculadas
    && ((!entregado && !denegado) || puedeEditarEntregados)
    && (!solicitado || puedeAprobar)
  const puedeConsultarCorrecciones = puedeEditarEntregados && esPedido && (entregado || anulado) && alerta.entrega_registrada
  const puedeCorregirEntrega = puedeConsultarCorrecciones && entregado
    && !alerta.vale_origen_id && !alerta.tiene_devoluciones_vinculadas
  const fueModificadoPorBodega = tieneMarcaModificacionBodega(alerta.observacion)
  const itemsPedido = alerta.items || []
  const firmaItems = firmaItemsPedido(itemsPedido, materialesInventario)
  const pedidoObservadoRef = useRef({ id: null, firma: '' })
  const puedeRevisarSolicitud = puedeAprobar && esPedido && solicitado && !entregado && !denegado
  const puedeGestionarEntrega = puedeEntregar && esPedido && estadoPedido === 'pendiente'
  const requiereEscaneo = puedeGestionarEntrega && !editando && itemsPedido.length > 0
  const puedeCambiarMaterialPedido = requiereEscaneo
  const cambioMaterialActivo = indiceCambioMaterial !== null
  const estadoVisualPedido = obtenerEstadoVisualPedidoBodega(alerta)
  const estadoVisualDevolucion = obtenerEstadoVisualDevolucionBodega(alerta)
  const nombreAprobador = obtenerNombreAprobadorPedido(alerta)
  const resumenEscaneo = calcularResumenEscaneoPedido(itemsPedido, cantidadesEscaneadas, materialesInventario)
  const hayLecturas = resumenEscaneo.some((fila) => fila.escaneado > 0)

  useEffect(() => {
    const anterior = pedidoObservadoRef.current
    if (anterior.id === alerta?.id && anterior.firma === firmaItems) return
    const esOtroPedido = anterior.id !== alerta?.id
    pedidoObservadoRef.current = { id: alerta?.id, firma: firmaItems }

    setItemsEditados(itemsPedido.map((item, indice) => ({
      _uid: item.id || crearIdFilaEdicionPedido(`pedido-${alerta?.id || 'sin-id'}-${indice}`),
      id: item.id,
      material_vale: item.material_vale || item.material_balance || '',
      material_balance: item.material_balance || item.material_vale || '',
      cantidad: item.cantidad || '',
    })))
    setDatosValeEditados(obtenerDatosEditablesVale(alerta))
    if (esOtroPedido) {
      setEditandoDatosVale(false)
      setConfirmarAprobacion(false)
    }
    setCantidadesEscaneadas((actuales) => {
      const base = esOtroPedido ? leerEscaneosPedido(alerta?.id) : actuales
      const conciliadas = conciliarEscaneosPedido(base, itemsPedido, materialesInventario)
      guardarEscaneosPedido(alerta?.id, conciliadas)
      return conciliadas
    })
    if (esOtroPedido) setMensajeEscaner(null)
    else setMensajeEscaner({ tipo: 'info', texto: 'El pedido cambió. Revisa las lecturas de los materiales que siguen en el vale.' })
    setIndiceCambioMaterial(null)
    setAjusteEscaneoPendiente(null)
  }, [alerta?.id, firmaItems, itemsPedido, materialesInventario])

  useEffect(() => {
    if (!requiereEscaneo || ajusteEscaneoPendiente || mostrarCamaraEscaner || opcionesCierre || window.matchMedia('(pointer: coarse)').matches) return undefined

    const enfocar = () => inputEscanerRef.current?.focus()
    enfocar()
    const intervalo = setInterval(enfocar, 1500)
    return () => clearInterval(intervalo)
  }, [requiereEscaneo, ajusteEscaneoPendiente, mostrarCamaraEscaner, opcionesCierre])

  useEffect(() => {
    const dialogo = dialogoCierreRef.current
    if (dialogo && !dialogo.open) dialogo.showModal()
  }, [opcionesCierre])

  useEffect(() => {
    if (!requiereEscaneo) setMostrarCamaraEscaner(false)
  }, [requiereEscaneo])

  useEffect(() => {
    if (mostrarCamaraEscaner) panelEscanerPedidoRef.current?.scrollIntoView({ block: 'start' })
  }, [mostrarCamaraEscaner])

  function cambiarItem(indice, campo, valor) {
    setItemsEditados((actuales) => actuales.map((item, i) => (
      i === indice ? { ...item, [campo]: valor } : item
    )))
  }

  function seleccionarMaterialEdicion(indice, material) {
    setItemsEditados((actuales) => actuales.map((item, i) => (
      i === indice
        ? {
            ...item,
            material_vale: material.codigo || material.descripcion || '',
            material_balance: material.descripcion || material.codigo || '',
          }
        : item
    )))
    setFilaSugerenciasEdicion(null)
  }

  function agregarItem() {
    setItemsEditados((actuales) => [...actuales, {
      _uid: crearIdFilaEdicionPedido(`nuevo-${alerta?.id || 'pedido'}`),
      material_vale: '',
      material_balance: '',
      cantidad: '',
    }])
  }

  function quitarItem(indice) {
    setItemsEditados((actuales) => actuales.length <= 1 ? actuales : actuales.filter((_, i) => i !== indice))
  }

  async function guardarEdicion() {
    if (guardandoEdicion) return
    if (puedeCorregirEntrega) {
      if (!itemsEditados.every((item) => item.material_vale?.trim() && Number.isFinite(Number(item.cantidad)) && Number(item.cantidad) > 0)) {
        setErrorCorreccion('Completa el código y una cantidad mayor a cero en cada material.')
        return
      }
      if (!window.confirm('¿Guardar la corrección de entrega? Se ajustará el inventario y se registrará el cambio.')) return
      setErrorCorreccion('')
      setGuardandoEdicion(true)
      try {
        const resultado = await onGestionarVale('corregirEntrega', {
          valeId: alerta.id,
          itemsEsperados: itemsPedido.map(({ id, cantidad }) => ({ id, cantidad: Number(cantidad) })),
          items: itemsEditados.map(({ material_vale, cantidad }) => ({ codigo: material_vale.trim(), cantidad: Number(cantidad) })),
        })
        onEntregaCorregida?.(resultado.items)
        setHistorialCorrecciones(null)
        setErrorHistorialCorrecciones('')
        setRevisionCorreccion((actual) => actual + 1)
        setEditando(false)
      } catch (e) {
        setErrorCorreccion(e.message || 'No se pudo corregir la entrega.')
      } finally {
        setGuardandoEdicion(false)
      }
      return
    }
    setGuardandoEdicion(true)
    const resultado = await onEditar?.(itemsEditados.map(({ _uid, ...item }) => item))
    setGuardandoEdicion(false)
    if (resultado?.ok) setEditando(false)
    else setMensajeEscaner({ tipo: 'error', texto: resultado?.error || 'No se pudo guardar la modificación.' })
  }

  async function consultarCorrecciones() {
    if (historialCorrecciones) {
      setHistorialCorrecciones(null)
      return
    }
    setErrorHistorialCorrecciones('')
    try {
      setHistorialCorrecciones(await onGestionarVale('listarCorreccionesEntrega', { valeId: alerta.id }))
    } catch (e) {
      setErrorHistorialCorrecciones(e.message)
    }
  }

  async function guardarDatosVale() {
    const serie = String(datosValeEditados.serie || '').trim()
    const tipoModulo = String(datosValeEditados.tipoModulo || '').trim()
    const proyecto = String(datosValeEditados.proyecto || '').trim()

    if (!serie || !tipoModulo || !proyecto) {
      setMensajeEscaner({ tipo: 'error', texto: 'Completa serie, tipo de módulo y proyecto antes de guardar.' })
      return
    }

    setGuardandoEdicion(true)
    const resultado = await onEditar?.(null, { serie, tipoModulo, proyecto })
    setGuardandoEdicion(false)
    if (resultado?.ok) {
      setEditandoDatosVale(false)
      setMensajeEscaner({ tipo: 'ok', texto: 'Datos del vale actualizados correctamente.' })
    } else {
      setMensajeEscaner({ tipo: 'error', texto: resultado?.error || 'No se pudieron guardar los datos del vale.' })
    }
  }

  async function procesarEscaneo(valor, { desdeCamara = false } = {}) {
    if (!requiereEscaneo || entregando || verificandoEntrega || opcionesCierre || ajusteEscaneoPendiente || guardandoAjusteEscaneo || guardandoCambioMaterial) return
    const { cantidad, codigo } = desdeCamara
      ? { cantidad: 1, codigo: valor }
      : interpretarLecturaEscaner(valor)
    if (!codigo) return

    const materialResuelto = resolverMaterialEscaneado(codigo, materialesInventario, codigosBarraBodega)
    if (!materialResuelto) {
      setMensajeEscaner({ tipo: 'error', texto: `Código no reconocido: ${codigo}` })
      return
    }

    if (indiceCambioMaterial !== null) {
      await cambiarMaterialPorEscaneo(indiceCambioMaterial, materialResuelto)
      return
    }

    const itemPedido = buscarItemPedidoPorMaterial(materialResuelto, itemsPedido, materialesInventario)
    if (!itemPedido) {
      setMensajeEscaner({ tipo: 'error', texto: `El material ${materialResuelto.codigo || codigo} no pertenece a este pedido.` })
      return
    }

    const clave = claveItemEscaneoPedido(itemPedido, materialesInventario)
    const filaResumen = resumenEscaneo.find((fila) => fila.clave === clave)
    if (!filaResumen?.catalogado) {
      setMensajeEscaner({ tipo: 'error', texto: 'Este material del vale no tiene un código interno válido. Corrígelo antes de confirmar unidades.' })
      return
    }
    const solicitado = Number(filaResumen?.cantidad || itemPedido.cantidad || 0)
    const escaneadoActual = Number(cantidadesEscaneadas[clave] || 0)
    const cantidadPorEscaneo = Number(materialResuelto.cantidadPorEscaneo || 1)
    const cantidadTotal = cantidad * cantidadPorEscaneo
    const nuevoTotal = cantidadEntrega(escaneadoActual + cantidadTotal)
    if (nuevoTotal > solicitado) {
      setAjusteEscaneoPendiente({
        clave,
        material: itemPedido.material_balance || itemPedido.material_vale,
        solicitado,
        escaneadoActual,
        cantidadTotal,
        nuevoTotal,
        firma: firmaItems,
        idPedido: alerta.id,
      })
      setMensajeEscaner({ tipo: 'info', texto: 'La lectura supera lo solicitado. Confirma el ajuste de cantidad para registrar la entrega real.' })
      return
    }

    setCantidadesEscaneadas((actuales) => {
      const siguientes = { ...actuales, [clave]: nuevoTotal }
      guardarEscaneosPedido(alerta.id, siguientes)
      return siguientes
    })
    setMensajeEscaner({
      tipo: 'ok',
      texto: `OK: ${formatearNumero(cantidadTotal)} x ${itemPedido.material_balance || itemPedido.material_vale}`,
    })
  }

  async function confirmarAjusteEscaneo() {
    const ajuste = ajusteEscaneoPendiente
    if (!ajuste || guardandoAjusteEscaneo) return
    setGuardandoAjusteEscaneo(true)
    try {
      const pedidoActual = await onActualizarPedido?.()
      if (!pedidoActual || pedidoActual.id !== ajuste.idPedido) {
        setMensajeEscaner({ tipo: 'error', texto: 'No se pudo verificar el pedido. Vuelve a intentarlo.' })
        return
      }
      if (String(pedidoActual.estado_bodega || '').toLowerCase() !== estadoPedido
        || firmaItemsPedido(pedidoActual.items || [], materialesInventario) !== ajuste.firma) {
        setAjusteEscaneoPendiente(null)
        setMensajeEscaner({ tipo: 'info', texto: 'El pedido cambió. Revisa las cantidades actualizadas antes de repetir la lectura.' })
        return
      }

      const indiceAjuste = itemsPedido.findIndex((item) => claveItemEscaneoPedido(item, materialesInventario) === ajuste.clave)
      const itemsActualizados = itemsPedido.map((item, i) => i === indiceAjuste
        ? { ...item, cantidad: cantidadEntrega(Number(item.cantidad) + ajuste.nuevoTotal - ajuste.solicitado) }
        : item)
      const resultado = await onEditar?.(itemsActualizados)
      if (!resultado?.ok) {
        setMensajeEscaner({ tipo: 'error', texto: `No se pudo ajustar el pedido: ${resultado?.error || 'Inténtalo nuevamente.'}` })
        return
      }

      setCantidadesEscaneadas((actuales) => {
        const siguientes = { ...actuales, [ajuste.clave]: ajuste.nuevoTotal }
        guardarEscaneosPedido(ajuste.idPedido, siguientes)
        return siguientes
      })
      setAjusteEscaneoPendiente(null)
      setMensajeEscaner({
        tipo: 'ok',
        texto: `Pedido ajustado a ${formatearNumero(ajuste.nuevoTotal)} unidades de ${ajuste.material}. La lectura quedó registrada.`,
      })
    } catch (error) {
      setMensajeEscaner({ tipo: 'error', texto: `No se pudo ajustar el pedido: ${error?.message || 'Error de conexión'}` })
    } finally {
      setGuardandoAjusteEscaneo(false)
    }
  }

  async function entregarPedidoActual() {
    if (entregado || denegado || entregando || verificandoEntrega || opcionesCierre || editando || mostrarCamaraEscaner || guardandoCambioMaterial || cambioMaterialActivo || ajusteEscaneoPendiente || guardandoAjusteEscaneo) return

    setVerificandoEntrega(true)
    let pedidoActual = null
    try {
      pedidoActual = await onActualizarPedido?.()
    } catch (error) {
      console.error('No se pudo verificar el pedido antes de entregarlo', error)
    } finally {
      setVerificandoEntrega(false)
    }
    if (!pedidoActual) {
      setMensajeEscaner({ tipo: 'error', texto: 'No se pudo verificar el pedido actualizado. Inténtalo nuevamente.' })
      return
    }
    if (String(pedidoActual.estado_bodega || '').toLowerCase() !== estadoPedido
      || firmaItemsPedido(pedidoActual.items || [], materialesInventario) !== firmaItems) {
      setMensajeEscaner({ tipo: 'info', texto: 'El pedido cambió mientras escaneabas. Revisa el detalle actualizado antes de confirmar la entrega.' })
      return
    }

    const obtenerClave = (item) => claveItemEscaneoPedido(item, materialesInventario)
    let confirmaciones
    try {
      confirmaciones = distribuirConfirmacionesEntrega(pedidoActual.items || [], obtenerClave, cantidadesEscaneadas)
    } catch (error) {
      setMensajeEscaner({ tipo: 'error', texto: error.message })
      return
    }
    if (!confirmaciones.length) {
      if (hayLecturas || !pedidoActual.items?.length) {
        setMensajeEscaner({ tipo: 'error', texto: 'No se pudieron verificar las cantidades. Revisa el vale antes de entregarlo.' })
        return
      }
      if (!window.confirm('No se registró ningún escaneo. Se entregarán y descontarán todas las cantidades que figuran en el vale. Si entregaste menos, usa Ajustar cantidades primero. ¿Entregar sin escaneo?')) return
      await onEntregar?.({ pedidoVigente: pedidoActual, confirmaciones, sinEscaneo: true })
      return
    }
    setOpcionesCierre({
      pedidoVigente: pedidoActual,
      confirmaciones,
      diferencias: resumenEscaneo.filter((fila) => fila.escaneado < fila.cantidad),
    })
  }

  async function confirmarCierre(descontarTodo) {
    if (!opcionesCierre || entregando || verificandoEntrega) return
    const { pedidoVigente, confirmaciones } = opcionesCierre
    setOpcionesCierre(null)
    setVerificandoEntrega(true)
    try {
      await onEntregar?.({ pedidoVigente, confirmaciones, descontarTodo })
    } finally {
      setVerificandoEntrega(false)
    }
  }

  async function cambiarMaterialPorEscaneo(indice, materialResuelto) {
    const itemOriginal = itemsPedido[indice]
    if (!itemOriginal) {
      setIndiceCambioMaterial(null)
      setMensajeEscaner({ tipo: 'error', texto: 'No se encontró el material seleccionado para cambiar.' })
      return
    }

    const codigoNuevo = materialResuelto.codigo || ''
    const descripcionNueva = materialResuelto.descripcion || codigoNuevo
    const claveOriginal = claveItemEscaneoPedido(itemOriginal, materialesInventario)
    const claveNueva = normalizarBusqueda(codigoNuevo || descripcionNueva)
    if (!codigoNuevo && !descripcionNueva) {
      setMensajeEscaner({ tipo: 'error', texto: 'El código escaneado no tiene material asociado.' })
      return
    }
    if (claveOriginal === claveNueva) {
      setIndiceCambioMaterial(null)
      setMensajeEscaner({ tipo: 'info', texto: 'El código escaneado corresponde al mismo material. No se modificó el pedido.' })
      return
    }

    const indicesDestino = itemsPedido.flatMap((item, i) => (
      i !== indice && claveItemEscaneoPedido(item, materialesInventario) === claveNueva ? [i] : []
    ))
    const indiceDestino = indicesDestino[0]
    const cantidadDestino = Number(itemOriginal.cantidad || 0)
      + indicesDestino.reduce((total, i) => total + Number(itemsPedido[i].cantidad || 0), 0)

    const confirmado = window.confirm(
      `¿Cambiar "${itemOriginal.material_balance || itemOriginal.material_vale}" por "${descripcionNueva}"?`
      + (indicesDestino.length ? `\n\nYa existe en el pedido: quedará una sola línea con ${formatearNumero(cantidadDestino)} unidades.` : '')
    )
    if (!confirmado) return

    setGuardandoCambioMaterial(true)
    setMensajeEscaner({ tipo: 'info', texto: `Cambiando material por ${descripcionNueva}...` })
    const itemsActualizados = itemsPedido.flatMap((item, i) => {
      if (indicesDestino.length) {
        if (i === indice || (indicesDestino.includes(i) && i !== indiceDestino)) return []
        if (i === indiceDestino) return [{
          ...item,
          material_vale: codigoNuevo || descripcionNueva,
          material_balance: descripcionNueva,
          cantidad: cantidadDestino,
        }]
        return [item]
      }
      return [i === indice
        ? { ...item, material_vale: codigoNuevo || descripcionNueva, material_balance: descripcionNueva }
        : item]
    })
    let resultado
    try {
      resultado = await onEditar?.(itemsActualizados)
    } catch (error) {
      resultado = { ok: false, error: error?.message || 'Error de conexión' }
    } finally {
      setGuardandoCambioMaterial(false)
    }

    if (!resultado?.ok) {
      setMensajeEscaner({ tipo: 'error', texto: `No se pudo cambiar el material: ${resultado?.error || 'No se pudo guardar la modificación.'}` })
      return
    }

    setCantidadesEscaneadas((actuales) => {
      const siguiente = { ...actuales }
      delete siguiente[claveOriginal]
      guardarEscaneosPedido(alerta.id, siguiente)
      return siguiente
    })
    setIndiceCambioMaterial(null)
    setMensajeEscaner({
      tipo: 'ok',
      texto: indicesDestino.length
        ? `Material cambiado a ${descripcionNueva}. Se sumaron las cantidades y se conservó el escaneo previo de ${descripcionNueva}.`
        : `Material cambiado a ${descripcionNueva}. Sólo se reinició el escaneo de ese material.`,
    })
  }

  function activarCambioMaterial(indice) {
    setIndiceCambioMaterial(indice)
    setMensajeEscaner({ tipo: 'info', texto: `Cambio activo: escanea el material que entregarás para reemplazar "${itemsPedido[indice]?.material_balance || itemsPedido[indice]?.material_vale}".` })
    setTimeout(() => inputEscanerRef.current?.focus(), 0)
  }

  function cancelarCambioMaterial() {
    setIndiceCambioMaterial(null)
    setMensajeEscaner({ tipo: 'info', texto: 'Cambio de material cancelado. Puedes seguir escaneando el pedido normalmente.' })
    setTimeout(() => inputEscanerRef.current?.focus(), 0)
  }

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={modalDetalleBodegaOverlayStyle}
    >
      <div style={modalDetalleBodegaStyle}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '12px', alignItems: 'flex-start', marginBottom: '12px' }}>
          <div>
            <h3 style={{ margin: 0 }}>
              {[`${obtenerEtiquetaAlertaBodega(alerta)} de bodega`, etiquetaNumeroValeBodega(alerta.numero_vale)].filter(Boolean).join(' · ')}
            </h3>
            <p style={{ margin: '6px 0 0', color: '#ccc' }}>
              {alerta.solicitante_nombre || alerta.usuario_nombre || 'Sin usuario'} | {alerta.fecha || ''}
            </p>
            {(esPedido || esDevolucion) && (
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', marginTop: '8px' }}>
                <span style={{ display: 'inline-block', padding: '3px 9px', borderRadius: '999px', color: esDevolucion ? estadoVisualDevolucion.color : estadoVisualPedido.color, border: `1px solid ${esDevolucion ? estadoVisualDevolucion.borde : estadoVisualPedido.borde}`, background: esDevolucion ? estadoVisualDevolucion.fondo : estadoVisualPedido.fondo, fontWeight: 800 }}>
                  Estado: {esDevolucion ? estadoVisualDevolucion.etiqueta : estadoVisualPedido.etiqueta}
                </span>
                {esPedido && (solicitado ? (
                  <span style={{ color: '#90caf9', fontWeight: 800 }}>Aprobación pendiente</span>
                ) : (
                  <span style={{ color: '#d4e5ee' }}>
                    Aprobado por: <strong style={{ color: '#66bb6a' }}>{nombreAprobador || 'Sin registro'}</strong>
                  </span>
                ))}
                {esDevolucion && entregado && alerta.entregado_por && (
                  <span style={{ color: '#d4e5ee' }}>
                    Recibido por: <strong style={{ color: '#66bb6a' }}>{alerta.entregado_por}</strong>
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="bodega-acciones-detalle-pedido">
            {requiereEscaneo && (
              <button
                type="button"
                className="bodega-camara-detalle-pedido"
                onClick={() => setMostrarCamaraEscaner((actual) => !actual)}
                disabled={!mostrarCamaraEscaner && (Boolean(ajusteEscaneoPendiente) || guardandoAjusteEscaneo || guardandoCambioMaterial || entregando || verificandoEntrega)}
                aria-label={mostrarCamaraEscaner ? 'Cerrar cámara del pedido' : 'Escanear materiales del pedido'}
                aria-expanded={mostrarCamaraEscaner}
                title={mostrarCamaraEscaner ? 'Cerrar cámara' : 'Escanear materiales'}
              >
                <IconoCamaraBodega />
              </button>
            )}
            {(puedeEditarEstePedido || puedeCorregirEntrega) && !editando && (
              <button type="button" onClick={() => setEditando(true)} style={botonMiniAzul}>
                {puedeCorregirEntrega ? 'Corregir entrega' : puedeGestionarEntrega ? 'Ajustar cantidades' : 'Editar'}
              </button>
            )}
            <button type="button" onClick={onCerrar} style={botonMiniGris}>
              Cerrar
            </button>
          </div>
        </div>

        {esPedido && (entregado || anulado) && (puedeDevolverDesdeVale || puedeSolicitarAnulacion || puedeResolverAnulacion) && (
          <GestionEntregaVale
            key={`${alerta.id}:${revisionCorreccion}`}
            valeId={alerta.id}
            puedeDevolver={puedeDevolverDesdeVale}
            puedeSolicitarAnulacion={puedeSolicitarAnulacion}
            puedeResolver={puedeResolverAnulacion}
            onGestionar={onGestionarVale}
            onAnulado={onValeAnulado}
            onRevision={onRevisionAnulacion}
          />
        )}

        {puedeConsultarCorrecciones && !editando && (
          <section className="gestion-entrega-vale">
            <button type="button" onClick={consultarCorrecciones} style={botonMiniGris}>
              {historialCorrecciones ? 'Ocultar correcciones' : 'Historial de correcciones de entrega'}
            </button>
            {errorHistorialCorrecciones && <p role="alert">{errorHistorialCorrecciones}</p>}
            {historialCorrecciones?.length === 0 && <p>No hay correcciones registradas.</p>}
            {historialCorrecciones?.map((correccion) => {
              const cambios = resumirCorreccionEntrega(correccion.antes, correccion.despues)
              return (
                <details key={correccion.id}>
                  <summary>{correccion.responsable} · {new Date(correccion.fecha).toLocaleString('es-CL', { timeZone: 'America/Santiago' })}</summary>
                  {cambios.length ? (
                    <ul style={{ margin: '6px 0 2px', paddingInlineStart: '22px' }}>
                      {cambios.map((item) => (
                        <li key={item.clave} title={item.codigo || undefined}>
                          {item.material}: <strong style={{ whiteSpace: 'nowrap' }}>{formatearNumero(item.antes)} → {formatearNumero(item.despues)}</strong>
                        </li>
                      ))}
                    </ul>
                  ) : <p>No hay cambios de cantidad en esta corrección.</p>}
                </details>
              )
            })}
          </section>
        )}

        {puedeGestionar && esPedido && solicitado && (
          <p style={{ color: '#90caf9', margin: '0 0 12px' }}>
            Este pedido espera aprobación de admin u operador. Bodega podrá cambiar y escanear materiales cuando pase a Pendiente.
          </p>
        )}
        {puedeGestionar && esPedido && denegado && (
          <p style={{ color: '#ef9a9a', margin: '0 0 12px' }}>
            Este pedido fue denegado. No se pueden cambiar ni entregar sus materiales.
          </p>
        )}
        {editando && puedeGestionarEntrega && (
          <p style={{ color: '#bbdefb', margin: '0 0 12px' }}>
            Ajusta la columna Cantidad a lo que entregarás y presiona Guardar edición. Las lecturas ya realizadas de los materiales vigentes se conservan.
          </p>
        )}

        {(limpiarObservacionSolicitudBodega(alerta.observacion) || fueModificadoPorBodega || editandoDatosVale) && (
          <div
            className={fueModificadoPorBodega ? 'vale-bodega-modificado' : ''}
            onDoubleClick={() => {
              if (!puedeEditarDatosVale || !esPedido || editandoDatosVale) return
              setDatosValeEditados(obtenerDatosEditablesVale(alerta))
              setEditandoDatosVale(true)
            }}
            title={puedeEditarDatosVale && esPedido && !editandoDatosVale ? 'Doble clic para editar serie, tipo y proyecto' : undefined}
            style={{
              padding: '10px',
              border: `1px solid ${puedeEditarDatosVale && esPedido ? '#b57a31' : '#795548'}`,
              borderRadius: '8px',
              background: '#2b211b',
              color: '#ffcc80',
              marginBottom: '12px',
              cursor: puedeEditarDatosVale && esPedido && !editandoDatosVale ? 'pointer' : 'default',
            }}
          >
            {fueModificadoPorBodega && (
              <span style={{ display: 'inline-block', marginRight: '8px', color: '#ffe082', fontWeight: 900 }}>
                Editado por bodega
              </span>
            )}
            {editandoDatosVale ? (
              <div style={{ display: 'grid', gap: '10px' }}>
                <strong style={{ color: '#ffe0b2' }}>Editar datos del vale</strong>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                  <CampoTexto
                    label="Serie"
                    value={datosValeEditados.serie}
                    onChange={(valor) => setDatosValeEditados((actual) => ({ ...actual, serie: valor }))}
                  />
                  <CampoTexto
                    label="Tipo de módulo"
                    value={datosValeEditados.tipoModulo}
                    onChange={(valor) => setDatosValeEditados((actual) => ({ ...actual, tipoModulo: valor }))}
                  />
                  <CampoTexto
                    label="Proyecto"
                    value={datosValeEditados.proyecto}
                    onChange={(valor) => setDatosValeEditados((actual) => ({ ...actual, proyecto: valor }))}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    disabled={guardandoEdicion}
                    onClick={() => {
                      setDatosValeEditados(obtenerDatosEditablesVale(alerta))
                      setEditandoDatosVale(false)
                    }}
                    style={botonMiniGris}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={guardandoEdicion}
                    onClick={guardarDatosVale}
                    style={{ ...botonMiniAzul, opacity: guardandoEdicion ? 0.7 : 1 }}
                  >
                    {guardandoEdicion ? 'Guardando...' : 'Guardar datos'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                {limpiarObservacionSolicitudBodega(alerta.observacion)}
                {puedeEditarDatosVale && esPedido && (
                  <small style={{ display: 'block', marginTop: '6px', color: '#d7a968' }}>
                    Doble clic para editar serie, tipo y proyecto
                  </small>
                )}
              </>
            )}
          </div>
        )}

        {requiereEscaneo && (
          <div ref={panelEscanerPedidoRef} style={panelEscanerPedidoStyle}>
            <label style={{ display: 'grid', gap: '5px', flex: '1 1 320px' }}>
              <strong>Escáner activo</strong>
              <input
                ref={inputEscanerRef}
                type="text"
                value={textoEscaner}
                disabled={mostrarCamaraEscaner || Boolean(ajusteEscaneoPendiente) || guardandoAjusteEscaneo}
                onChange={(e) => setTextoEscaner(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return
                  e.preventDefault()
                  procesarEscaneo(textoEscaner)
                  setTextoEscaner('')
                  if (!ajusteEscaneoPendiente) setTimeout(() => inputEscanerRef.current?.focus(), 0)
                }}
                placeholder="Escanea código o escribe cantidad*código, ej: 5*7801234567890"
                style={inputStyle}
              />
              <small style={{ color: '#bbb' }}>
                Puedes escanear directo. La cantidad se calcula como multiplicador × cantidad por escaneo. Ej: 3*código.
              </small>
              <small style={{ color: '#bbb' }}>Al cerrar podrás elegir si descuentas solo lo escaneado o todo el vale.</small>
              {cambioMaterialActivo && (
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <small style={{ color: '#ffcc80', fontWeight: 900 }}>
                    Cambiando: {itemsPedido[indiceCambioMaterial]?.material_balance || itemsPedido[indiceCambioMaterial]?.material_vale}
                  </small>
                  <button
                    type="button"
                    onClick={cancelarCambioMaterial}
                    disabled={guardandoCambioMaterial}
                    style={{
                      ...botonMiniGris,
                      borderColor: '#ffcc80',
                      color: '#ffcc80',
                      opacity: guardandoCambioMaterial ? 0.7 : 1,
                    }}
                  >
                    Cancelar cambio
                  </button>
                </div>
              )}
            </label>
            {mostrarCamaraEscaner && (
              <EscanerCamaraBodega
                key={alerta.id}
                continuo
                pausado={Boolean(ajusteEscaneoPendiente) || guardandoAjusteEscaneo || guardandoCambioMaterial}
                onCerrar={() => setMostrarCamaraEscaner(false)}
                onCodigo={(codigo) => {
                  return procesarEscaneo(codigo, { desdeCamara: true }).catch(() => {
                    setMensajeEscaner({ tipo: 'error', texto: 'No se pudo registrar la lectura. Vuelve a intentar.' })
                  })
                }}
              />
            )}
            <div style={{ flex: '1 1 260px', alignSelf: 'stretch', display: 'grid', alignItems: 'center' }}>
              {mensajeEscaner ? (
                <div
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    border: `1px solid ${mensajeEscaner.tipo === 'ok' ? '#66bb6a' : mensajeEscaner.tipo === 'error' ? '#ef5350' : '#607d8b'}`,
                    background: mensajeEscaner.tipo === 'ok' ? '#14351a' : mensajeEscaner.tipo === 'error' ? '#3a1717' : '#263238',
                    color: mensajeEscaner.tipo === 'ok' ? '#a5d6a7' : mensajeEscaner.tipo === 'error' ? '#ff8a80' : '#d7e3ea',
                    fontWeight: 800,
                  }}
                >
                  {mensajeEscaner.texto}
                </div>
              ) : (
                <div style={{ color: '#bbb', fontWeight: 700 }}>
                  Esperando lectura...
                </div>
              )}
            </div>
          </div>
        )}

        {requiereEscaneo && ajusteEscaneoPendiente && (
          <div
            role="dialog"
            aria-label="Confirmar cantidad escaneada"
            style={{ padding: '16px', marginBottom: '14px', border: '2px solid #ffb74d', borderRadius: '10px', background: '#30251b' }}
          >
            <strong style={{ display: 'block', marginBottom: '8px', color: '#ffcc80' }}>Confirmar cantidad entregada</strong>
            <p style={{ margin: '0 0 8px' }}>{ajusteEscaneoPendiente.material}</p>
            <p style={{ margin: '0 0 12px', color: '#eee' }}>
              Pedido: {formatearNumero(ajusteEscaneoPendiente.solicitado)} · Ya escaneado: {formatearNumero(ajusteEscaneoPendiente.escaneadoActual)} · Esta lectura: {formatearNumero(ajusteEscaneoPendiente.cantidadTotal)}.
              {' '}Si entregas la bolsa completa, el pedido aumentará a <strong>{formatearNumero(ajusteEscaneoPendiente.nuevoTotal)}</strong> unidades.
              Esa será la cantidad descontada del inventario al confirmar la entrega.
            </p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={guardandoAjusteEscaneo}
                onClick={confirmarAjusteEscaneo}
                style={{ ...botonVerde, opacity: guardandoAjusteEscaneo ? 0.7 : 1 }}
              >
                {guardandoAjusteEscaneo ? 'Guardando...' : `Sí, ajustar a ${formatearNumero(ajusteEscaneoPendiente.nuevoTotal)} y registrar lectura`}
              </button>
              <button
                type="button"
                disabled={guardandoAjusteEscaneo}
                onClick={() => {
                  setAjusteEscaneoPendiente(null)
                  setMensajeEscaner({ tipo: 'info', texto: 'Lectura cancelada. El pedido y el inventario no cambiaron.' })
                }}
                style={botonMiniGris}
              >
                Cancelar lectura
              </button>
            </div>
          </div>
        )}

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '860px', tableLayout: 'fixed' }}>
            <colgroup>
              <col style={{ width: '190px' }} />
              <col />
              <col style={{ width: '130px' }} />
              {puedeCambiarMaterialPedido && <col style={{ width: '120px' }} />}
              {requiereEscaneo && <col style={{ width: '150px' }} />}
              {editando && <col style={{ width: '82px' }} />}
            </colgroup>
            <thead>
              <tr style={{ background: '#333' }}>
                <th style={thStyle}>Código</th>
                <th style={thStyle}>Material</th>
                <th style={{ ...thStyle, width: '130px', textAlign: 'right' }}>Cantidad</th>
                {puedeCambiarMaterialPedido && <th style={{ ...thStyle, width: '120px', textAlign: 'center' }}>Cambiar</th>}
                {requiereEscaneo && <th style={{ ...thStyle, width: '150px', textAlign: 'right' }}>Escaneado</th>}
                {editando && <th style={{ ...thStyle, width: '82px', textAlign: 'center' }}>Quitar</th>}
              </tr>
            </thead>
            <tbody>
              {(editando ? itemsEditados : (alerta.items || [])).map((item, indice) => {
                const codigo = editando ? (item.material_vale || '') : obtenerCodigoMaterialPedido(item, materialesInventario)
                const filaEscaneo = requiereEscaneo
                  ? resumenEscaneo.find((fila) => fila.clave === claveItemEscaneoPedido(item, materialesInventario))
                  : null
                const escaneado = filaEscaneo?.escaneado || 0
                return (
                  <tr key={item._uid || item.id || indice}>
                    <td style={{ ...tdStyle, width: '190px' }}>
                      {editando ? (
                        <input
                          type="text"
                          value={codigo}
                          onChange={(e) => cambiarItem(indice, 'material_vale', e.target.value)}
                          style={inputTablaStyle}
                        />
                      ) : (
                        codigo || '-'
                      )}
                    </td>
                    <td style={tdStyle}>
                      {editando ? (
                        <div style={{ position: 'relative' }}>
                          <input
                            type="text"
                            value={item.material_balance ?? ''}
                            onFocus={() => setFilaSugerenciasEdicion(indice)}
                            onBlur={() => setTimeout(() => setFilaSugerenciasEdicion(null), 160)}
                            onChange={(e) => {
                              cambiarItem(indice, 'material_balance', e.target.value)
                              setFilaSugerenciasEdicion(indice)
                            }}
                            style={inputTablaStyle}
                          />
                          {filaSugerenciasEdicion === indice && obtenerSugerenciasMateriales(
                            item.material_balance,
                            materialesInventario,
                          ).length > 0 && (
                            <div style={{ ...sugerenciasMaterialStyle, position: 'absolute', zIndex: 3300 }}>
                              {obtenerSugerenciasMateriales(item.material_balance, materialesInventario).map((material) => (
                                <button
                                  key={`editar-pedido-${indice}-${material.codigo}-${material.descripcion}`}
                                  type="button"
                                  onMouseDown={(e) => {
                                    e.preventDefault()
                                    seleccionarMaterialEdicion(indice, material)
                                  }}
                                  style={botonSugerenciaMaterialStyle}
                                  title={material.descripcion}
                                >
                                  <span>{material.descripcion}</span>
                                  <span style={{ display: 'grid', gap: '2px', justifyItems: 'end', fontSize: '12px' }}>
                                    {material.codigo && <small style={{ color: '#9fb3c8' }}>{material.codigo}</small>}
                                    <small style={{ color: Number(material.saldoFinal || 0) > 0 ? '#81c784' : '#ff8a80', fontWeight: 900 }}>
                                      Stock: {formatearNumero(material.saldoFinal || 0)}
                                    </small>
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        item.material_balance || item.material_vale
                      )}
                    </td>
                    <td style={{ ...tdStyle, width: '130px', textAlign: 'right', fontWeight: 900 }}>
                      {editando ? (
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={item.cantidad}
                          onChange={(e) => cambiarItem(indice, 'cantidad', e.target.value)}
                          style={{ ...inputTablaStyle, textAlign: 'right' }}
                        />
                      ) : (
                        formatearNumero(item.cantidad)
                      )}
                    </td>
                    {puedeCambiarMaterialPedido && (
                      <td style={{ ...tdStyle, width: '120px', textAlign: 'center' }}>
                        <button
                          type="button"
                          disabled={guardandoCambioMaterial}
                          onClick={() => (
                            indiceCambioMaterial === indice
                              ? cancelarCambioMaterial()
                              : activarCambioMaterial(indice)
                          )}
                          title={indiceCambioMaterial === indice ? 'Cancelar cambio de este material' : 'Escanear material alternativo para reemplazar este ítem'}
                          style={{
                            ...botonMiniAzul,
                            opacity: guardandoCambioMaterial ? 0.7 : 1,
                            borderColor: indiceCambioMaterial === indice ? '#ffcc80' : botonMiniAzul.border,
                            background: indiceCambioMaterial === indice ? '#ef6c00' : botonMiniAzul.background,
                          }}
                        >
                          {indiceCambioMaterial === indice ? 'Cancelar' : 'Cambiar'}
                        </button>
                      </td>
                    )}
                    {requiereEscaneo && (
                      <td
                        style={{
                          ...tdStyle,
                          width: '150px',
                          textAlign: 'right',
                          fontWeight: 900,
                          color: escaneado >= filaEscaneo?.cantidad ? '#66bb6a' : '#ffcc80',
                        }}
                      >
                        {filaEscaneo?.catalogado
                          ? `${formatearNumero(escaneado)} / ${formatearNumero(filaEscaneo.cantidad)}`
                          : 'Sin código de inventario'}
                      </td>
                    )}
                    {editando && (
                      <td style={{ ...tdStyle, width: '82px', textAlign: 'center' }}>
                        <button type="button" onClick={() => quitarItem(indice)} style={botonIconoRojo}>
                          ×
                        </button>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {(alerta.items || []).length === 0 && (
          <p style={{ color: '#bbb' }}>Esta solicitud no tiene materiales asociados.</p>
        )}

        <div className={puedeRevisarSolicitud && !editando ? 'bodega-acciones-revision' : undefined} style={accionesPanelStyle}>
          {editando && (
            <>
              {puedeCorregirEntrega && errorCorreccion && <p role="alert" style={{ flexBasis: '100%', color: '#ff8a80' }}>{errorCorreccion}</p>}
              <button type="button" onClick={agregarItem} style={botonGris}>
                + Agregar material
              </button>
              <button type="button" disabled={guardandoEdicion} onClick={() => {
                setEditando(false)
                setErrorCorreccion('')
                if (puedeCorregirEntrega) setItemsEditados(itemsPedido.map((item) => ({ ...item, _uid: item.id })))
              }} style={botonMiniGris}>
                Cancelar
              </button>
              <button
                type="button"
                disabled={guardandoEdicion}
                onClick={guardarEdicion}
                style={{
                  ...botonAzul,
                  opacity: guardandoEdicion ? 0.7 : 1,
                  cursor: guardandoEdicion ? 'not-allowed' : 'pointer',
                }}
              >
                {guardandoEdicion ? 'Guardando...' : puedeCorregirEntrega ? 'Guardar corrección' : 'Guardar edición'}
              </button>
            </>
          )}
          {puedeRevisarSolicitud && !editando && (
            <>
              {confirmarAprobacion && (
                <p role="status" style={{ flexBasis: '100%', color: '#ddd' }}>
                  ¿Enviar esta solicitud a Bodega para entrega?
                </p>
              )}
              <button
                type="button"
                disabled={entregando || denegado || guardandoCambioMaterial}
                onClick={confirmarAprobacion ? () => setConfirmarAprobacion(false) : onDenegar}
                style={{
                  ...(confirmarAprobacion ? botonGris : botonRojo),
                  opacity: entregando || denegado || guardandoCambioMaterial ? 0.7 : 1,
                  cursor: entregando || denegado || guardandoCambioMaterial ? 'not-allowed' : 'pointer',
                }}
              >
                {confirmarAprobacion ? 'Cancelar' : 'Denegar solicitud'}
              </button>
              <button
                type="button"
                disabled={entregando || denegado || guardandoCambioMaterial}
                onClick={confirmarAprobacion ? onAprobar : () => setConfirmarAprobacion(true)}
                style={{
                  ...botonVerde,
                  opacity: entregando || denegado || guardandoCambioMaterial ? 0.7 : 1,
                  cursor: entregando || denegado || guardandoCambioMaterial ? 'not-allowed' : 'pointer',
                }}
              >
                {entregando ? 'Aprobando...' : confirmarAprobacion ? 'Confirmar aprobación' : 'Aprobar pedido'}
              </button>
            </>
          )}
          {puedeGestionarEntrega && (
            <>
              <button
                type="button"
                disabled={entregando || entregado || denegado || editando || guardandoCambioMaterial || cambioMaterialActivo || Boolean(ajusteEscaneoPendiente) || guardandoAjusteEscaneo}
                onClick={onDenegar}
                style={{
                  ...botonRojo,
                  opacity: entregando || entregado || denegado || editando || guardandoCambioMaterial || cambioMaterialActivo || ajusteEscaneoPendiente || guardandoAjusteEscaneo ? 0.7 : 1,
                  cursor: entregando || entregado || denegado || editando || guardandoCambioMaterial || cambioMaterialActivo || ajusteEscaneoPendiente || guardandoAjusteEscaneo ? 'not-allowed' : 'pointer',
                }}
              >
                {denegado ? 'Pedido denegado' : 'Denegar pedido'}
              </button>
              <button
                type="button"
                disabled={!itemsPedido.length || entregando || verificandoEntrega || entregado || denegado || editando || mostrarCamaraEscaner || guardandoCambioMaterial || cambioMaterialActivo || Boolean(ajusteEscaneoPendiente) || guardandoAjusteEscaneo}
                onClick={entregarPedidoActual}
                style={{
                  ...botonVerde,
                  opacity: entregando || verificandoEntrega || entregado || denegado || editando || guardandoCambioMaterial || cambioMaterialActivo || ajusteEscaneoPendiente || guardandoAjusteEscaneo ? 0.7 : 1,
                  cursor: entregando || verificandoEntrega || entregado || denegado || editando || guardandoCambioMaterial || cambioMaterialActivo || ajusteEscaneoPendiente || guardandoAjusteEscaneo ? 'not-allowed' : 'pointer',
                }}
              >
                {denegado ? 'Pedido denegado' : entregado ? 'Pedido ya entregado' : entregando ? 'Descontando...' : verificandoEntrega ? 'Verificando...' : hayLecturas ? 'Cerrar vale' : 'Entregar sin escaneo'}
              </button>
            </>
          )}
          {puedeGestionar && esDevolucion && !entregado && !denegado && (
            <button
              type="button"
              disabled={recepcionandoDevolucion}
              onClick={onRecepcionarDevolucion}
              style={{
                ...botonVerde,
                opacity: recepcionandoDevolucion ? 0.7 : 1,
                cursor: recepcionandoDevolucion ? 'not-allowed' : 'pointer',
              }}
            >
              {recepcionandoDevolucion ? 'Recepcionando...' : 'Recibir material'}
            </button>
          )}
        </div>
      </div>
      {opcionesCierre && (
        <dialog ref={dialogoCierreRef} aria-labelledby={tituloCierreId}
          onCancel={(evento) => { evento.preventDefault(); setOpcionesCierre(null) }}
          style={{ ...modalDetalleBodegaStyle, width: 'min(560px, calc(100% - 24px))' }}
        >
          <h3 id={tituloCierreId} style={{ marginTop: 0 }}>¿Qué quieres descontar?</h3>
          <p>Ambas opciones cierran el vale. Si eliges solo lo escaneado, el resto no se descuenta ni queda pendiente.</p>
          {opcionesCierre.diferencias.length > 0 ? (
            <>
              <small>Materiales con diferencia · Escaneado / Total del vale</small>
              <ul style={{ maxHeight: '30dvh', overflowY: 'auto', paddingInlineStart: '20px' }}>
                {opcionesCierre.diferencias.map((fila) => (
                  <li key={fila.clave}>
                    {fila.material}: <strong style={{ whiteSpace: 'nowrap' }}>{formatearNumero(fila.escaneado)} / {formatearNumero(fila.cantidad)}</strong>
                  </li>
                ))}
              </ul>
            </>
          ) : <p>Las cantidades escaneadas coinciden con todo el vale.</p>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button type="button" onClick={() => confirmarCierre(false)} style={botonVerde}>Descontar solo lo escaneado</button>
            <button type="button" onClick={() => confirmarCierre(true)} style={botonMiniAzul}>Descontar todo el vale</button>
            <button type="button" onClick={() => setOpcionesCierre(null)} style={botonMiniGris} autoFocus>Cancelar</button>
          </div>
        </dialog>
      )}
    </div>
  )
}

function obtenerCodigoMaterialPedido(item = {}, materialesInventario = []) {
  const textoCodigo = String(item.material_vale || '').trim()
  const textoMaterial = String(item.material_balance || item.material_vale || '').trim()
  const encontrado = materialesInventario.find((material) => (
    normalizarBusqueda(material.codigo) === normalizarBusqueda(textoCodigo)
    || normalizarBusqueda(material.descripcion) === normalizarBusqueda(textoMaterial)
    || normalizarBusqueda(material.codigo) === normalizarBusqueda(textoMaterial)
  ))

  return encontrado?.codigo || (textoCodigo !== textoMaterial ? textoCodigo : '')
}

function interpretarLecturaEscaner(valor = '') {
  const lectura = String(valor || '').trim()
  if (!lectura) return { cantidad: 0, codigo: '' }

  const conMultiplicadorInicio = lectura.match(/^(\d+(?:[.,]\d+)?)\s*\*\s*(.+)$/)
  if (conMultiplicadorInicio) {
    return {
      cantidad: Math.max(1, Math.floor(Number(conMultiplicadorInicio[1].replace(',', '.')) || 1)),
      codigo: conMultiplicadorInicio[2].trim(),
    }
  }

  const conMultiplicadorFinal = lectura.match(/^(.+?)\s*\*\s*(\d+(?:[.,]\d+)?)$/)
  if (conMultiplicadorFinal) {
    return {
      cantidad: Math.max(1, Math.floor(Number(conMultiplicadorFinal[2].replace(',', '.')) || 1)),
      codigo: conMultiplicadorFinal[1].trim(),
    }
  }

  return { cantidad: 1, codigo: lectura }
}

function resolverMaterialEscaneado(codigoLeido, materialesInventario = [], codigosBarraBodega = []) {
  const codigoNormalizado = normalizarBusqueda(codigoLeido)
  if (!codigoNormalizado) return null

  const equivalencia = codigosBarraBodega.find((item) => (
    normalizarBusqueda(item.codigoBarra) === codigoNormalizado
  ))
  if (equivalencia?.codigoBodega) {
    const materialPorEquivalencia = materialesInventario.find((material) => (
      normalizarBusqueda(material.codigo) === normalizarBusqueda(equivalencia.codigoBodega)
    ))

    return {
      ...(materialPorEquivalencia || {
        codigo: equivalencia.codigoBodega,
        descripcion: equivalencia.descripcion || '',
      }),
      cantidadPorEscaneo: Number(equivalencia.cantidadPorEscaneo || 1),
    }
  }

  const materialPorCodigoBodega = materialesInventario.find((material) => (
    normalizarBusqueda(material.codigo) === codigoNormalizado
  ))
  return materialPorCodigoBodega ? { ...materialPorCodigoBodega, cantidadPorEscaneo: 1 } : null
}

function buscarItemPedidoPorMaterial(material, itemsPedido = [], materialesInventario = []) {
  const codigoMaterial = normalizarBusqueda(material?.codigo)
  const descripcionMaterial = normalizarBusqueda(material?.descripcion)

  return itemsPedido.find((item) => {
    const codigoItem = normalizarBusqueda(obtenerCodigoMaterialPedido(item, materialesInventario))
    const textoCodigoItem = normalizarBusqueda(item.material_vale)
    const textoMaterialItem = normalizarBusqueda(item.material_balance || item.material_vale)

    return (
      (codigoMaterial && (codigoItem === codigoMaterial || textoCodigoItem === codigoMaterial || textoMaterialItem === codigoMaterial)) ||
      (descripcionMaterial && textoMaterialItem === descripcionMaterial)
    )
  })
}

function claveItemEscaneoPedido(item = {}, materialesInventario = []) {
  return normalizarBusqueda(obtenerCodigoMaterialPedido(item, materialesInventario))
    || normalizarBusqueda(item.material_vale)
    || normalizarBusqueda(item.material_balance)
}

function firmaItemsPedido(items = [], materialesInventario = []) {
  return JSON.stringify(items.map((item) => [
    claveItemEscaneoPedido(item, materialesInventario),
    normalizarBusqueda(item.material_vale),
    normalizarBusqueda(item.material_balance),
    Number(item.cantidad || 0),
  ].join('|')).sort())
}

function conciliarEscaneosPedido(escaneos = {}, items = [], materialesInventario = []) {
  const siguientes = {}
  for (const { clave, cantidad } of agruparDetalleEntrega(items, (item) => claveItemEscaneoPedido(item, materialesInventario))) {
    const escaneado = Number(escaneos[clave] || 0)
    const solicitado = cantidad
    if (clave && escaneado > 0 && solicitado > 0) {
      siguientes[clave] = Math.min(escaneado, solicitado)
    }
  }
  return siguientes
}

function claveEscaneosGuardadosPedido(id) {
  return `bodega-escaneos-pedido:${id}`
}

function leerEscaneosPedido(id) {
  if (!id) return {}
  try {
    return JSON.parse(sessionStorage.getItem(claveEscaneosGuardadosPedido(id)) || '{}') || {}
  } catch {
    return {}
  }
}

function guardarEscaneosPedido(id, escaneos) {
  if (!id) return
  try {
    sessionStorage.setItem(claveEscaneosGuardadosPedido(id), JSON.stringify(escaneos))
  } catch {
    // El escaneo sigue funcionando en memoria si el navegador restringe el almacenamiento.
  }
}

function limpiarEscaneosPedido(id) {
  if (!id) return
  try {
    sessionStorage.removeItem(claveEscaneosGuardadosPedido(id))
  } catch {
    // El almacenamiento puede estar deshabilitado en este navegador.
  }
}

function calcularResumenEscaneoPedido(itemsPedido = [], cantidadesEscaneadas = {}, materialesInventario = []) {
  const codigosInventario = new Set(materialesInventario.map((material) => normalizarBusqueda(material.codigo)).filter(Boolean))
  return agruparDetalleEntrega(itemsPedido, (item) => claveItemEscaneoPedido(item, materialesInventario)).map(({ clave, item, cantidad }) => {
    return {
      clave,
      cantidad,
      material: item.material_balance || item.material_vale || '',
      escaneado: Number(cantidadesEscaneadas[clave] || 0),
      catalogado: codigosInventario.has(normalizarBusqueda(item.material_vale)),
    }
  })
}

function obtenerSugerenciasMateriales(texto, materialesInventario = []) {
  const busqueda = normalizarBusqueda(texto)
  const terminos = busqueda.split(' ').filter(Boolean)

  return materialesInventario
    .filter((item) => {
      if (!busqueda) return true
      const descripcion = normalizarBusqueda(item.descripcion)
      const codigo = normalizarBusqueda(item.codigo)
      const textoMaterial = `${codigo} ${descripcion}`.trim()
      return textoMaterial.includes(busqueda) || terminos.every((termino) => textoMaterial.includes(termino))
    })
    .sort((a, b) => {
      const stockA = Number(a.saldoFinal || 0)
      const stockB = Number(b.saldoFinal || 0)
      const disponibleA = stockA > 0 ? 1 : 0
      const disponibleB = stockB > 0 ? 1 : 0
      if (disponibleA !== disponibleB) return disponibleB - disponibleA
      return stockB - stockA
    })
    .slice(0, 12)
}

function tipoInputRangoRecepcion(rango) {
  if (rango === 'semana') return 'week'
  if (rango === 'mes') return 'month'
  if (rango === 'anio') return 'number'
  return 'date'
}

function PanelCrearPedido({
  pedido,
  nombreBodega,
  electricos,
  solicitanteFijo = '',
  materialesPedido,
  materialesInventario,
  guardando,
  onCambiarPedido,
  onCambiarMaterial,
  onAgregarMaterial,
  onQuitarMaterial,
  onGuardar,
  onCerrar,
}) {
  const idCampoRetira = useId()
  const retiraOtraPersona = !solicitanteFijo && pedido.retira === '__otro__'
  const [anioPedido = '', mesPedido = '', diaPedido = ''] = String(pedido.fecha || '').split('-')
  const fechaPedidoCompacta = diaPedido && mesPedido && anioPedido
    ? `${diaPedido}-${mesPedido}-${anioPedido.slice(-2)}`
    : pedido.fecha || '-'

  return (
    <div className="bodega-panel-crear-pedido" style={panelMovimientoStyle}>
      <div className="bodega-panel-header" style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'center', marginBottom: '10px' }}>
        <h3 style={{ margin: 0 }}>Crear pedido de material</h3>
        <button type="button" onClick={onCerrar} style={botonMiniGris}>
          Cerrar
        </button>
      </div>

      <div className="bodega-pedido-resumen-movil" aria-label="Datos generales del pedido">
        <div>
          <span>Fecha</span>
          <strong>{fechaPedidoCompacta}</strong>
        </div>
        <div>
          <span>Bodega</span>
          <strong>{String(nombreBodega || '').replace(/^Bodega\s+/i, '') || '-'}</strong>
        </div>
      </div>

      <div className="bodega-grid-pedido" style={gridPedidoStyle}>
        <CampoTexto
          className="bodega-pedido-campo-escritorio"
          label="Fecha"
          type="date"
          value={pedido.fecha}
          onChange={(valor) => onCambiarPedido('fecha', valor)}
        />
        <CampoTexto
          className="bodega-pedido-serie"
          label="Serie"
          value={pedido.serie || ''}
          onChange={(valor) => onCambiarPedido('serie', valor)}
          placeholder="Ej: 2020xxxx"
        />
        <CampoTexto
          className="bodega-pedido-tipo"
          label="Tipo módulo"
          value={pedido.tipoModulo}
          onChange={(valor) => onCambiarPedido('tipoModulo', valor)}
          placeholder="Tipo módulo"
        />
        <CampoTexto
          className="bodega-pedido-proyecto"
          label="Proyecto"
          value={pedido.proyecto}
          onChange={(valor) => onCambiarPedido('proyecto', valor)}
          placeholder="Proyecto"
        />
        <label className="bodega-pedido-campo-escritorio" style={labelStyle}>
          Bodega
          <select
            value={pedido.bodega}
            disabled
            style={inputStyle}
          >
            <option value={pedido.bodega}>{nombreBodega}</option>
          </select>
        </label>
        <div className="bodega-pedido-retira" style={labelStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '6px' }}>
            <label htmlFor={idCampoRetira}>Retira</label>
            {retiraOtraPersona && (
              <button
                type="button"
                onClick={() => onCambiarPedido('retira', '')}
                style={{ background: 'transparent', border: 0, padding: 0, color: '#90caf9', textDecoration: 'underline', cursor: 'pointer' }}
              >
                Volver al listado
              </button>
            )}
          </div>
          {solicitanteFijo ? (
            <input id={idCampoRetira} value={solicitanteFijo} disabled style={inputStyle} />
          ) : retiraOtraPersona ? (
            <input
              id={idCampoRetira}
              value={pedido.retiraOtro || ''}
              onChange={(e) => onCambiarPedido('retiraOtro', e.target.value)}
              placeholder="Nombre y apellido"
              required
              autoFocus
              style={inputStyle}
            />
          ) : (
            <select
              id={idCampoRetira}
              value={pedido.retira}
              onChange={(e) => onCambiarPedido('retira', e.target.value)}
              style={inputStyle}
            >
              <option value="">Seleccionar eléctrico...</option>
              {electricos.map((item) => (
                <option key={item.id || item.nombre} value={item.id || item.nombre}>
                  {item.nombre}
                </option>
              ))}
              <option value="__otro__">Otro</option>
            </select>
          )}
        </div>
      </div>

      <h4 style={{ margin: '14px 0 8px' }}>Material solicitado</h4>
      <TablaMovimientoMateriales
        datalistId="materiales-bodega-pedido"
        materialesInventario={materialesInventario}
        filas={materialesPedido}
        mostrarStock
        onCambiarMaterial={onCambiarMaterial}
        onQuitarMaterial={onQuitarMaterial}
      />

      {!solicitanteFijo && electricos.length === 0 && (
        <p style={{ color: '#ffcc80', margin: '8px 0 0', fontSize: '13px' }}>
          No hay eléctricos en el listado. Puedes elegir «Otro» e ingresar el nombre.
        </p>
      )}

      <div style={accionesPanelStyle}>
        <button className="bodega-boton-secundario-movil" type="button" onClick={onAgregarMaterial} style={botonGris}>
          + Agregar material
        </button>
        <button
          className="bodega-boton-principal-movil"
          type="button"
          disabled={guardando}
          onClick={onGuardar}
          style={{
            ...botonAzul,
            opacity: guardando ? 0.7 : 1,
            cursor: guardando ? 'not-allowed' : 'pointer',
          }}
        >
          {guardando ? 'Solicitando...' : 'Solicitar a bodega'}
        </button>
      </div>
    </div>
  )
}

function PanelCrearDevolucion({
  devolucion,
  nombreBodega,
  materialesDevolucion,
  materialesInventario,
  guardando,
  onCambiarDevolucion,
  onCambiarMaterial,
  onAgregarMaterial,
  onQuitarMaterial,
  onGuardar,
  onCerrar,
}) {
  return (
    <div style={panelMovimientoStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'center', marginBottom: '10px' }}>
        <h3 style={{ margin: 0 }}>Crear devolución</h3>
        <button type="button" onClick={onCerrar} style={botonMiniGris}>
          Cerrar
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', marginBottom: '12px' }}>
        <CampoTexto
          label="Fecha"
          type="date"
          value={devolucion.fecha}
          onChange={(valor) => onCambiarDevolucion('fecha', valor)}
        />
        <label style={labelStyle}>
          Bodega
          <select
            value={devolucion.bodega}
            disabled
            style={inputStyle}
          >
            <option value={devolucion.bodega}>{nombreBodega}</option>
          </select>
        </label>
      </div>

      <label style={labelStyle}>
        Motivo de la devolución
        <textarea
          value={devolucion.motivo}
          onChange={(e) => onCambiarDevolucion('motivo', e.target.value)}
          placeholder="Escribe el motivo de la devolución"
          style={{ ...inputStyle, minHeight: '90px', resize: 'vertical' }}
        />
      </label>

      <h4 style={{ margin: '14px 0 8px' }}>Material devuelto</h4>
      <TablaMovimientoMateriales
        datalistId="materiales-bodega-devolucion"
        materialesInventario={materialesInventario}
        filas={materialesDevolucion}
        mostrarStock
        onCambiarMaterial={onCambiarMaterial}
        onQuitarMaterial={onQuitarMaterial}
      />

      <div style={accionesPanelStyle}>
        <button type="button" onClick={onAgregarMaterial} style={botonGris}>
          + Agregar material
        </button>
        <button
          type="button"
          disabled={guardando}
          onClick={onGuardar}
          style={{
            ...botonAzul,
            opacity: guardando ? 0.7 : 1,
            cursor: guardando ? 'not-allowed' : 'pointer',
          }}
        >
          {guardando ? 'Registrando...' : 'Devolución a bodega'}
        </button>
      </div>
    </div>
  )
}

function PanelSalidaMaterial({
  salidaMaterial,
  materialesSalida,
  materialesInventario,
  bodegaActiva,
  bodegasDisponibles,
  onCambiarSalida,
  onCambiarMaterial,
  onAgregarMaterial,
  onQuitarMaterial,
  onGuardar,
  guardando,
  proximoNumero,
  cargandoProximoNumero,
  onActualizarProximoNumero,
  onCerrar,
}) {
  return (
    <div style={panelMovimientoStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'center', marginBottom: '10px' }}>
        <h3 style={{ margin: 0 }}>Salida por vale o guía de despacho</h3>
        <button type="button" onClick={onCerrar} style={botonMiniGris}>
          Cerrar
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px', marginBottom: '12px' }}>
        <CampoTexto label="Fecha" type="date" value={salidaMaterial.fecha} onChange={(valor) => onCambiarSalida('fecha', valor)} />
        <label style={labelStyle}>
          N° documento
          <input
            type="text"
            value={cargandoProximoNumero ? '...' : (proximoNumero || '—')}
            readOnly
            aria-readonly="true"
            onFocus={() => {
              if (!proximoNumero && !cargandoProximoNumero) onActualizarProximoNumero?.()
            }}
            style={{ ...inputStyle, color: '#a5d6a7', fontWeight: 800, cursor: 'default' }}
          />
        </label>
        <label style={labelStyle}>
          Enviar a
          <select
            value={salidaMaterial.destino || 'obra'}
            onChange={(e) => {
              onCambiarSalida('destino', e.target.value)
              if (e.target.value !== 'obra') onCambiarSalida('nombreObra', '')
            }}
            style={inputStyle}
          >
            <option value="obra">Obra</option>
            {(bodegasDisponibles || [])
              .filter((bodega) => bodega.valor !== bodegaActiva)
              .map((bodega) => (
                <option key={bodega.valor} value={bodega.valor}>{bodega.etiqueta}</option>
              ))}
          </select>
        </label>
        {(salidaMaterial.destino || 'obra') === 'obra' && (
          <CampoTexto
            label="Nombre de la obra"
            value={salidaMaterial.nombreObra || ''}
            onChange={(valor) => onCambiarSalida('nombreObra', valor)}
            placeholder="Ej: Proyecto Teleton"
          />
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '10px' }}>
        <button
          type="button"
          onClick={onGuardar}
          disabled={guardando}
          style={{
            ...botonRojo,
            opacity: guardando ? 0.7 : 1,
            cursor: guardando ? 'not-allowed' : 'pointer',
          }}
        >
          {guardando ? 'Despachando...' : 'Despachar material'}
        </button>
      </div>

      <TablaMovimientoMateriales
        datalistId="materiales-bodega-salida"
        materialesInventario={materialesInventario}
        filas={materialesSalida}
        onCambiarMaterial={onCambiarMaterial}
        onQuitarMaterial={onQuitarMaterial}
      />

      <div style={accionesPanelStyle}>
        <button type="button" onClick={onAgregarMaterial} style={botonGris}>
          + Agregar material
        </button>
      </div>
    </div>
  )
}

function CampoTexto({ className = '', label, value, onChange, type = 'text', placeholder = '' }) {
  return (
    <label className={className} style={labelStyle}>
      {label}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={inputStyle}
      />
    </label>
  )
}

function CampoObservacion({ value, onChange }) {
  return (
    <label style={{ ...labelStyle, marginTop: '10px' }}>
      Observación
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Opcional"
        style={{ ...inputStyle, minHeight: '70px', resize: 'vertical' }}
      />
    </label>
  )
}

function TablaMovimientoMateriales({
  datalistId,
  materialesInventario,
  filas,
  mostrarStock = false,
  onCambiarMaterial,
  onQuitarMaterial,
}) {
  const [campoSugerenciasActivo, setCampoSugerenciasActivo] = useState('')

  function obtenerSugerencias(texto) {
    return obtenerSugerenciasMateriales(texto, materialesInventario)
  }

  function seleccionarMaterial(indice, item) {
    onCambiarMaterial(indice, 'codigo', item.codigo || '')
    onCambiarMaterial(indice, 'descripcion', item.descripcion || '')
    onCambiarMaterial(indice, 'unidad', item.unidad || '')
    onCambiarMaterial(indice, 'stock', item.saldoFinal || 0)
    setCampoSugerenciasActivo('')
  }

  const [campoActivo, indiceActivoTexto] = campoSugerenciasActivo.split('-')
  const indiceActivo = Number(indiceActivoTexto)
  const filaActiva = Number.isInteger(indiceActivo) ? filas[indiceActivo] : null
  const textoBusquedaActivo = campoActivo === 'codigo'
    ? filaActiva?.codigo
    : filaActiva?.descripcion
  const sugerenciasActivas = filaActiva
    ? obtenerSugerencias(textoBusquedaActivo)
    : []

  return (
    <>
      <div className="bodega-tabla-movimiento-wrap" style={{ overflowX: 'auto' }}>
        <table className="bodega-tabla-movimiento" style={{ width: '100%', minWidth: '760px', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#333' }}>
              <th style={thStyle}>Código</th>
              <th style={thStyle}>Material</th>
              <th style={thStyle}>{mostrarStock ? 'Stock' : 'Unidad'}</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Cantidad</th>
              <th style={{ ...thStyle, textAlign: 'center' }}>Quitar</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((fila, indice) => (
              <tr key={`${datalistId}-${indice}`}>
                <td data-label="Código" style={tdStyle}>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="text"
                      value={fila.codigo}
                      onFocus={() => setCampoSugerenciasActivo(`codigo-${indice}`)}
                      onBlur={() => setTimeout(() => setCampoSugerenciasActivo(''), 160)}
                      onChange={(e) => {
                        onCambiarMaterial(indice, 'codigo', e.target.value)
                        setCampoSugerenciasActivo(`codigo-${indice}`)
                      }}
                      style={inputTablaStyle}
                    />
                  </div>
                </td>
                <td data-label="Material" style={tdStyle}>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="text"
                      value={fila.descripcion}
                      onFocus={() => setCampoSugerenciasActivo(`descripcion-${indice}`)}
                      onBlur={() => setTimeout(() => setCampoSugerenciasActivo(''), 160)}
                      onChange={(e) => {
                        onCambiarMaterial(indice, 'descripcion', e.target.value)
                        setCampoSugerenciasActivo(`descripcion-${indice}`)
                      }}
                      style={inputTablaStyle}
                    />
                  </div>
                </td>
                <td data-label={mostrarStock ? 'Stock' : 'Unidad'} style={tdStyle}>
                  <input
                    type="text"
                    value={mostrarStock ? formatearNumero(fila.stock) : fila.unidad}
                    onChange={(e) => {
                      if (!mostrarStock) onCambiarMaterial(indice, 'unidad', e.target.value)
                    }}
                    readOnly={mostrarStock}
                    style={{
                      ...inputTablaStyle,
                      textAlign: mostrarStock ? 'right' : 'left',
                      background: mostrarStock ? '#e8f5e9' : inputTablaStyle.background,
                      fontWeight: mostrarStock ? 900 : inputTablaStyle.fontWeight,
                    }}
                  />
                </td>
                <td data-label="Cantidad" style={{ ...tdStyle, textAlign: 'right' }}>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={fila.cantidad}
                    onChange={(e) => onCambiarMaterial(indice, 'cantidad', e.target.value)}
                    style={{ ...inputTablaStyle, textAlign: 'right' }}
                  />
                </td>
                <td data-label="Quitar" style={{ ...tdStyle, textAlign: 'center' }}>
                  <button type="button" onClick={() => onQuitarMaterial(indice)} style={botonIconoRojo}>
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filaActiva && (
        <div style={{ marginTop: '8px' }}>
          <div style={{ color: '#9fc5d6', fontSize: '13px', fontWeight: 800, marginBottom: '5px' }}>
            {sugerenciasActivas.length > 0
              ? `Coincidencias del inventario (${sugerenciasActivas.length})`
              : 'No se encontraron coincidencias en el inventario activo'}
          </div>
          {sugerenciasActivas.length > 0 && (
            <ListaSugerenciasMaterial
              clave={`${datalistId}-${indiceActivo}-${campoActivo}`}
              items={sugerenciasActivas}
              onSeleccionar={(item) => seleccionarMaterial(indiceActivo, item)}
            />
          )}
        </div>
      )}
    </>
  )
}

function ListaSugerenciasMaterial({ clave, items = [], onSeleccionar }) {
  return (
    <div style={sugerenciasMaterialStyle}>
      {items.map((item) => (
        <button
          key={`${clave}-${item.codigo}-${item.descripcion}`}
          type="button"
          onMouseDown={(e) => {
            e.preventDefault()
            onSeleccionar(item)
          }}
          style={botonSugerenciaMaterialStyle}
          title={item.descripcion}
        >
          <span>{item.descripcion}</span>
          <span style={{ display: 'grid', gap: '2px', justifyItems: 'end', fontSize: '12px' }}>
            {item.codigo && <small style={{ color: '#9fb3c8' }}>{item.codigo}</small>}
            <small style={{ color: Number(item.saldoFinal || 0) > 0 ? '#81c784' : '#ff8a80', fontWeight: 900 }}>
              Stock: {formatearNumero(item.saldoFinal || 0)}
            </small>
          </span>
        </button>
      ))}
    </div>
  )
}

function Tarjeta({ titulo, valor, onClick }) {
  function activarConTeclado(evento) {
    if (!onClick) return
    if (evento.key !== 'Enter' && evento.key !== ' ') return
    evento.preventDefault()
    onClick()
  }

  return (
    <div
      className="bodega-tarjeta-resumen"
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={activarConTeclado}
      style={{
        padding: '12px',
        border: '1px solid #455a64',
        borderRadius: '10px',
        background: '#263238',
        cursor: onClick ? 'pointer' : 'default',
        minHeight: '72px',
        boxSizing: 'border-box',
      }}
    >
      <div className="bodega-tarjeta-resumen-titulo" style={{ color: '#ccc', fontWeight: 700 }}>{titulo}</div>
      <div className="bodega-tarjeta-resumen-valor" style={{ color: '#66bb6a', fontSize: '20px', fontWeight: 900 }}>{valor}</div>
    </div>
  )
}

function formatearNumero(valor) {
  return Number(valor || 0).toLocaleString('es-CL')
}

function normalizarBusqueda(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function fechaActualInput() {
  const fecha = new Date()
  const zonaLocal = new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60000)
  return zonaLocal.toISOString().slice(0, 10)
}

function obtenerEtiquetaAlertaBodega(alerta = {}) {
  if (alerta.tipo_ingreso === 'traspaso_bodega') {
    return `Traspaso desde ${formatearNombreBodega(alerta.bodega)}`
  }
  if (alerta.tipo_ingreso === 'devolucion_app') return 'Devolución'
  if (alerta.tipo_ingreso === 'pedido_app') return 'Pedido'
  return 'Movimiento'
}

function formatearNombreBodega(codigo = '') {
  const valor = String(codigo || '').trim().toLowerCase()
  if (!valor) return 'Bodega sin identificar'
  return `Bodega ${valor.charAt(0).toUpperCase()}${valor.slice(1)}`
}

function obtenerEstadoVisualPedidoBodega(pedido = {}) {
  const estado = String(pedido.estado_bodega || '').toLowerCase()

  if (estado === 'anulado') {
    return { etiqueta: 'Entrega anulada', color: '#ef9a9a', borde: '#b04646', fondo: '#3b1919' }
  }

  if (estado === 'solicitado') {
    return {
      etiqueta: 'Pendiente de aprobación',
      color: '#90caf9',
      borde: '#1976d2',
      fondo: '#102b45',
    }
  }

  if (estado === 'entregado') {
    return {
      etiqueta: 'Entregado',
      color: '#66bb6a',
      borde: '#2e7d32',
      fondo: '#15351c',
    }
  }

  if (estado === 'denegado') {
    return {
      etiqueta: 'Denegado',
      color: '#ef9a9a',
      borde: '#c62828',
      fondo: '#3b1111',
    }
  }

  return {
    etiqueta: 'Listo para retiro',
    color: '#ffcc80',
    borde: '#f9a825',
    fondo: '#3a2b10',
  }
}

function obtenerEstadoVisualDevolucionBodega(devolucion = {}) {
  const visual = obtenerEstadoVisualPedidoBodega(devolucion)
  if (String(devolucion.estado_bodega || '').toLowerCase() === 'entregado') {
    return { ...visual, etiqueta: 'Recibida' }
  }
  return visual
}

function obtenerNombreAprobadorPedido(pedido = {}) {
  const parteAprobacion = String(pedido.observacion || '')
    .split('|')
    .map((parte) => parte.trim())
    .find((parte) => /^revisi[oó]n\s*:\s*aprobado por\s+/i.test(parte))

  if (parteAprobacion) {
    return parteAprobacion.replace(/^revisi[oó]n\s*:\s*aprobado por\s+/i, '').trim()
  }

  const estado = String(pedido.estado_bodega || '').toLowerCase()
  const revisionSolicitada = String(pedido.observacion || '')
    .split('|')
    .some((parte) => /^revisi[oó]n\s*:\s*solicitado/i.test(parte.trim()))

  if (estado !== 'solicitado' && !revisionSolicitada) {
    return String(pedido.usuario_nombre || '').trim()
  }

  return ''
}

function limpiarObservacionSolicitudBodega(observacion = '') {
  return String(observacion || '')
    .split('|')
    .map((parte) => parte.trim())
    .filter((parte) => parte && normalizarBusqueda(parte) !== 'pedido generado desde app')
    .filter((parte) => !normalizarBusqueda(parte).startsWith('modificado por bodega'))
    .filter((parte) => !normalizarBusqueda(parte).startsWith('revision'))
    .join(' | ')
}

function obtenerDatoObservacionVale(observacion = '', etiqueta = '') {
  const prefijo = `${normalizarBusqueda(etiqueta)}:`
  const parte = String(observacion || '')
    .split('|')
    .map((item) => item.trim())
    .find((item) => normalizarBusqueda(item).startsWith(prefijo))

  return parte ? parte.split(':').slice(1).join(':').trim() : ''
}

function obtenerDatosEditablesVale(vale = {}) {
  return {
    serie: String(vale.serie || obtenerDatoObservacionVale(vale.observacion, 'Serie') || '').trim(),
    tipoModulo: obtenerDatoObservacionVale(vale.observacion, 'Tipo modulo'),
    proyecto: obtenerDatoObservacionVale(vale.observacion, 'Proyecto'),
  }
}

function tieneMarcaModificacionBodega(observacion = '') {
  return String(observacion || '')
    .split('|')
    .some((parte) => normalizarBusqueda(parte).startsWith('modificado por bodega'))
}

const labelStyle = {
  display: 'grid',
  gap: '5px',
  color: '#ddd',
  fontWeight: 700,
}

const inputStyle = {
  padding: '9px',
  borderRadius: '6px',
  border: '1px solid #555',
  boxSizing: 'border-box',
}

const inputTablaStyle = {
  ...inputStyle,
  width: '100%',
  background: '#f4f4f4',
  color: '#111',
}

const sugerenciasMaterialStyle = {
  position: 'static',
  width: '100%',
  maxHeight: '260px',
  overflowY: 'auto',
  marginTop: '6px',
  padding: '6px',
  border: '1px solid #555',
  borderRadius: '8px',
  background: '#1f1f1f',
  boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.03)',
}

const botonSugerenciaMaterialStyle = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) minmax(90px, auto)',
  gap: '12px',
  width: '100%',
  padding: '9px 10px',
  border: 'none',
  borderRadius: '6px',
  background: 'transparent',
  color: 'white',
  cursor: 'pointer',
  textAlign: 'left',
  fontWeight: 700,
  whiteSpace: 'normal',
}

const filaPedidoHoyStyle = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) auto',
  gap: '12px',
  alignItems: 'center',
  width: '100%',
  padding: '11px 12px',
  border: '1px solid #555',
  borderRadius: '8px',
  background: '#303030',
  color: 'white',
  cursor: 'pointer',
  textAlign: 'left',
}

const modalDetalleBodegaOverlayStyle = {
  position: 'fixed',
  inset: 0,
  zIndex: 3000,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '18px',
  background: 'rgba(0,0,0,0.55)',
  boxSizing: 'border-box',
}

const modalDetalleBodegaStyle = {
  width: 'min(980px, 100%)',
  maxHeight: 'calc(100dvh - 36px)',
  overflowY: 'auto',
  padding: '18px',
  boxSizing: 'border-box',
  border: '1px solid #888',
  borderRadius: '12px',
  background: '#202020',
  color: 'white',
  boxShadow: '0 10px 28px rgba(0,0,0,0.55)',
}

const panelEscanerPedidoStyle = {
  display: 'flex',
  gap: '12px',
  alignItems: 'stretch',
  flexWrap: 'wrap',
  padding: '12px',
  border: '1px solid #455a64',
  borderRadius: '10px',
  background: '#1b2a30',
  marginBottom: '12px',
}

const botonGris = {
  padding: '9px 14px',
  borderRadius: '8px',
  border: '1px solid #777',
  background: '#555',
  color: 'white',
  cursor: 'pointer',
  fontWeight: 700,
}

const botonMiniGris = {
  ...botonGris,
  padding: '7px 10px',
}

const botonFiltroStock = {
  ...botonGris,
  minHeight: '43px',
  whiteSpace: 'nowrap',
  padding: '9px 16px',
}

const botonAccionInventarioCompacto = {
  width: '112px',
  minHeight: '72px',
  padding: '8px 9px',
  borderRadius: '10px',
  color: 'white',
  cursor: 'pointer',
  fontWeight: 900,
  lineHeight: 1.12,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '4px',
  textAlign: 'center',
}

const botonAzul = {
  padding: '9px 14px',
  borderRadius: '8px',
  border: '1px solid #777',
  background: '#1565c0',
  color: 'white',
  cursor: 'pointer',
  fontWeight: 700,
}

const botonMiniAzul = {
  ...botonAzul,
  padding: '7px 10px',
}

const botonVerde = {
  padding: '10px 18px',
  borderRadius: '8px',
  border: '1px solid #66bb6a',
  background: '#1b5e20',
  color: 'white',
  cursor: 'pointer',
  fontWeight: 900,
}

const botonRojo = {
  padding: '10px 18px',
  borderRadius: '8px',
  border: '1px solid #ef5350',
  background: '#7f1d1d',
  color: 'white',
  cursor: 'pointer',
  fontWeight: 900,
}

const botonIconoRojo = {
  width: '30px',
  height: '30px',
  borderRadius: '50%',
  border: '1px solid #ef5350',
  background: '#7f1d1d',
  color: 'white',
  cursor: 'pointer',
  fontWeight: 900,
  fontSize: '18px',
  lineHeight: '1',
}

const panelMovimientoStyle = {
  padding: '14px',
  border: '1px solid #455a64',
  borderRadius: '10px',
  background: '#1f2529',
  marginBottom: '14px',
}

const cardResumenCodigoStyle = {
  display: 'grid',
  gap: '5px',
  padding: '11px 12px',
  border: '1px solid #546e7a',
  borderRadius: '8px',
  background: '#263238',
}

const gridPedidoStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
  gap: '10px',
  marginBottom: '12px',
}

const accionesPanelStyle = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: '10px',
  marginTop: '12px',
  flexWrap: 'wrap',
}

const thStyle = {
  padding: '8px 10px',
  border: '1px solid #555',
  textAlign: 'left',
  whiteSpace: 'nowrap',
}

const tdStyle = {
  padding: '7px 8px',
  border: '1px solid #444',
}

export default BodegaModal
