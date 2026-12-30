import { Suspense, useEffect, useRef, useState } from 'react'
import { vistaDiferidaConAviso as lazy } from './components/vistaDiferidaConAviso'
import { supabase } from './services/supabase'
import Notificacion from './components/Notificacion'
import Login from './components/Login'
import RegistroAcciones from './components/RegistroAcciones'
import ModalModulo from './components/ModalModulo'
import EncabezadoModalModulo from './components/EncabezadoModalModulo'
import FormularioDatosModulo from './components/FormularioDatosModulo'
import VistaElectricoModulo from './components/VistaElectricoModulo'
import FormularioElectrico from './components/FormularioElectrico'
import BotonesModalModulo from './components/BotonesModalModulo'
import MaterialSolicitadoSerieModal from './components/MaterialSolicitadoSerieModal'
import ResumenMaterialesModal from './components/ResumenMaterialesModal'
import EditorMaterialesModal from './components/EditorMaterialesModal'
import SolicitadoVsCobradoModal from './components/SolicitadoVsCobradoModal'
import ProtocolosMensualesToolbar from './components/ProtocolosMensualesToolbar'
import ProtocolosMensualesTabla from './components/ProtocolosMensualesTabla'
import DetalleCobroModal from './components/DetalleCobroModal'
import BotonValorCobro from './components/BotonValorCobro'
import MenuLateral from './components/MenuLateral'
import ExportarInventarioDialogo from './components/ExportarInventarioDialogo'
import ProtocoloEntrega, { camposMateriales, parsearCantidadProtocolo } from './components/ProtocoloEntrega'
import { obtenerHistorial } from './services/modulosService'
import {
  fechaDentroDeRangoProtocolo,
  formatearFecha,
  formatearFechaInput,
  obtenerRangoFechasProtocolos,
  obtenerValorInicialRangoProtocolo,
} from './utils/fechas'
import { tienePermiso } from './utils/permisos'
import {
  BODEGA_BAYONA,
  BODEGAS_DISPONIBLES as BODEGAS_DISPONIBLES_BASE,
  PLANTA_BAYONA,
  obtenerCodigoBodega,
  obtenerCodigoPlanta,
  obtenerNombreBodega,
  obtenerNombrePlanta,
} from './utils/ubicaciones'
import { cargarBodegasDisponibles, crearBodegaObra, eliminarBodegaObra } from './services/bodegasService'
import {
  cargarRegistroAccionesDia,
  marcarRegistroAccionDeshecha,
  registrarRegistroAccionModulo,
} from './services/registroAccionesService'
import {
  cargarHistorialCorreccionesInventarioBodega as cargarHistorialCorreccionesInventarioBodegaSupabase,
  cargarMermasInventarioBodega as cargarMermasInventarioBodegaSupabase,
  cargarMermasParaInforme,
  cargarProximoNumeroMermaBodega as cargarProximoNumeroMermaBodegaSupabase,
  cargarItemsInventarioBodega as cargarItemsInventarioBodegaSupabase,
  cargarInventariosBodega as cargarInventariosBodegaSupabase,
  buscarMaterialesInventarioBodega as buscarMaterialesInventarioBodegaSupabase,
  corregirInventarioBodega as corregirInventarioBodegaSupabase,
  eliminarItemInventarioBodega as eliminarItemInventarioBodegaSupabase,
  guardarInventariosBodega as guardarInventariosBodegaSupabase,
  registrarMermasInventarioBodega as registrarMermasInventarioBodegaSupabase,
} from './services/bodegaInventarioService'
import { compilarBalanceMateriales } from './services/balanceMaterialesService'
import { compilarTrazabilidadMaterialesPorSolicitante } from './services/trazabilidadMaterialesService'
import {
  cargarEquivalenciasMateriales as cargarEquivalenciasMaterialesSupabase,
  combinarEquivalenciasMateriales,
  equivalenciasMaterialesBase,
  guardarEquivalenciasMateriales as guardarEquivalenciasMaterialesSupabase,
} from './services/materialEquivalenciasService'
import {
  cargarConfigBalanceMateriales as cargarConfigBalanceMaterialesSupabase,
  guardarConfigBalanceMaterial,
} from './services/balanceMaterialesConfigService'
import {
  cargarItemsValesBodegaPorRango,
  cargarItemsRetiradosBodegaPorSerie,
  cargarPedidosEntregadosBodegaPorRango,
  cargarResumenOperacionalMensual,
  cargarMisPedidosBodega as cargarMisPedidosBodegaSupabase,
  cargarDevolucionesVinculadasPendientes,
  cargarValeBodegaPorId as cargarValeBodegaPorIdSupabase,
  cargarValesBodegaDia as cargarValesBodegaDiaSupabase,
  guardarValeBodega as guardarValeBodegaSupabase,
  actualizarItemsValeBodega as actualizarItemsValeBodegaSupabase,
  actualizarDatosValeBodega as actualizarDatosValeBodegaSupabase,
  ajustarCantidadesValePendiente,
  entregarPedidoBodegaTransaccional,
  recepcionarDevolucionBodegaTransaccional,
} from './services/valesBodegaService'
import {
  cargarProximoNumeroRecepcionBodega as cargarProximoNumeroRecepcionBodegaSupabase,
  cargarRecepcionesBodegaRango as cargarRecepcionesBodegaRangoSupabase,
  guardarRecepcionBodega as guardarRecepcionBodegaSupabase,
} from './services/bodegaRecepcionesService'
import {
  cargarDespachosBodegaRango as cargarDespachosBodegaRangoSupabase,
  cargarProximoNumeroDespachoBodega as cargarProximoNumeroDespachoBodegaSupabase,
  cargarTraspasosPendientesBodega,
  guardarDespachoBodega as guardarDespachoBodegaSupabase,
  guardarTraspasoBodega as guardarTraspasoBodegaSupabase,
  recepcionarTraspasoBodega as recepcionarTraspasoBodegaSupabase,
} from './services/bodegaDespachosService'
import {
  cargarCodigosBarraBodega as cargarCodigosBarraBodegaSupabase,
  eliminarCodigoBarraBodega as eliminarCodigoBarraBodegaSupabase,
  guardarCodigoBarraBodega as guardarCodigoBarraBodegaSupabase,
} from './services/bodegaCodigosBarraService'
import {
  cargarCatalogoMaterialesGuardado,
  cargarPreciosMateriales as cargarPreciosMaterialesSupabase,
  eliminarMaterialPrecio,
  guardarPreciosMateriales as guardarPreciosMaterialesSupabase,
  propagarRenombradoMaterial,
  renombrarMaterialPrecio,
} from './services/preciosMaterialesService'
import {
  cargarProtocolosDiarios,
  cargarRegistrosProtocolosPorRango,
  cargarRegistrosResumenGerencial,
} from './services/protocolosConsultaService'
import { eliminarCacheDatos, guardarCacheDatos, leerCacheDatos } from './utils/cacheDatos'
import {
  claveItemCobro,
  prepararRegistroProtocoloMensual as prepararRegistroProtocoloMensualBase,
} from './services/protocolosValorizacionService'
import {
  eliminarRegistroProtocoloMensual,
  guardarAjusteValorizacionProtocoloSupabase,
  guardarIdOtProtocoloMensualSupabase,
  guardarNotaAlertaProtocoloMensualSupabase,
  guardarProtocoloManualMensualSupabase,
  guardarProtocoloModuloSupabase,
  cargarDatosProtocoloModuloActivo,
  cargarModuloActualParaProtocolo,
  limpiarProtocoloModuloActivo,
} from './services/protocolosMensualesService'
import {
  cargarModuloPorId,
  construirHistorialModulo,
  eliminarModuloActivo,
  guardarHistorialModuloFinalizado,
} from './services/finalizacionModulosService'
import {
  buscarModuloActivoPorSerie,
  buscarProtocoloAnteriorGarantia,
  buscarPruebaRecienteGarantiaPorSerie,
  crearModuloActivo,
  prepararLineaParaIngresoModulo,
} from './services/ingresoModulosService'
import { moverModuloEnTablero } from './services/movimientoModulosService'
import {
  buscarUltimoModuloFinalizadoPorSerie,
  reintegrarModuloDesdeHistorial,
} from './services/reintegroModulosService'
import {
  aprobarPruebaElectricaModulo,
  cancelarSolicitudPruebaElectricaModulo,
  guardarObservacionAlertaModulo,
  rechazarPruebaElectricaModulo,
  solicitarPruebaElectricaModulo,
} from './services/pruebaElectricaService'
import {
  actualizarModuloEditado,
  aplicarDatosPruebaElectricaEnPayload,
  aplicarGarantiaEnPayload,
  cargarModuloParaEdicion,
  construirPayloadEdicionModulo,
} from './services/edicionModulosService'
import {
  cargarDatosTablero,
  cargarPerfilUsuario,
  cargarSolicitantesPruebaPendiente,
} from './services/tableroService'
import { buscarRegistrosPorSerie } from './services/busquedaSeriesService'
import {
  deshacerAccionModuloSupabase,
  nombreTipoAccionModulo,
} from './services/accionesModuloService'
import {
  cargarMaterialesModuloSupabase,
  fusionarMaterialesEditados,
  guardarMaterialesModuloSupabase,
} from './services/materialesModuloService'
import {
  cargarSolicitantePrueba,
  cargarUsuariosBodega as cargarUsuariosBodegaSupabase,
  actualizarUsuarioAdministrado,
  cambiarEstadoUsuarioAdministrado,
  cambiarPasswordUsuarioAdministrado,
  crearUsuarioAdministrado,
  eliminarUsuarioAdministrado,
  obtenerNombrePerfilPorId,
} from './services/perfilesService'
import { cargarEventosAuditoria } from './services/auditoriaService'
import { corregirHorasHombreModulo } from './services/horasHombreService'
import {
  activarNotificacionesPush,
  consultarEstadoNotificacionesPush,
  desactivarNotificacionesPush,
  enviarEventoPush,
} from './services/pushNotificationsService'
import {
  claveProtocoloUnico,
  esEstadoConObservacionAlerta,
  esEstadoGarantia,
  esEstadoPruebaElectrica,
  esSolicitudPruebaActiva,
  esTipoBodega,
  estaDentroDeGarantia,
  fechaDocumentoProtocolo,
  fechaParaInput,
  normalizarTexto,
} from './utils/modulos'
import {
  formatearPrecioMaterial,
  limpiarPrecioMaterial,
  normalizarPrecioMaterial,
  separarIdsOt,
  unirIdsOt,
} from './utils/formatoValores'
import {
  agregarNotaGarantiaProtocolo,
  completarDatosPruebaEnProtocolo,
  obtenerFechaRevisionGarantiaProtocolo,
  sincronizarDatosModuloEnProtocolo,
} from './utils/protocolo'
import { claveBorradorProtocolo } from './utils/borradorProtocolo'
import {
  actualizarFilaValeBodegaLista,
  agregarFilaValeBodegaLista,
  eliminarFilaValeBodegaLista,
  prepararItemsValeBodega,
} from './utils/valesBodega'
import {
  actualizarConfigBalanceMaterialLista,
  programarGuardadoConfigBalance,
} from './utils/balanceMaterialesConfig'
import {
  crearModuloManualProtocolo,
  obtenerFechaInicialProtocoloManual,
} from './utils/protocolosMensuales'
import { calcularIndicadoresTablero } from './utils/indicadores'
import {
  ejecutarSetters,
  eliminarEntradaPorId,
  hayCambiosPendientesPorId,
} from './utils/ventanas'
import {
  PLANTAS_DISPONIBLES,
  etiquetaLinea,
  obtenerConfiguracionPlanta,
} from './utils/lineas'

const ProtocolosMensualesModal = lazy(() => import('./components/ProtocolosMensualesModal'))
const PreciosMaterialesModal = lazy(() => import('./components/PreciosMaterialesModal'))
const ReintegrarModuloModal = lazy(() => import('./components/ReintegrarModuloModal'))
const DescargaProtocolosDiariosModal = lazy(() => import('./components/DescargaProtocolosDiariosModal'))
const BalanceMaterialesModal = lazy(() => import('./components/BalanceMaterialesModal'))
const BalanceMantencionModal = lazy(() => import('./components/BalanceMantencionModal'))
const ValesBodegaModal = lazy(() => import('./components/ValesBodegaModal'))
const BodegaModal = lazy(() => import('./components/BodegaModal'))
const ProyeccionMaterialesModal = lazy(() => import('./components/ProyeccionMaterialesModal'))
const ResumenGerencialModal = lazy(() => import('./components/ResumenGerencialModal'))
const UsuariosBodegaModal = lazy(() => import('./components/UsuariosBodegaModal'))
const AuditoriaModal = lazy(() => import('./components/AuditoriaModal'))
const IndicadoresHorasHombre = lazy(() => import('./components/IndicadoresHorasHombre'))
const EquivalenciasMaterialesModal = lazy(() => import('./components/EquivalenciasMaterialesModal'))

async function exportarHistorialExcel(...args) {
  const modulo = await import('./services/exportarExcel')
  return modulo.exportarHistorialExcel(...args)
}

async function exportarInventarioBodegaExcel(...args) {
  const modulo = await import('./services/exportarExcel')
  return modulo.exportarInventarioBodegaExcel(...args)
}

async function exportarPedidosBodegaExcel(...args) {
  const modulo = await import('./services/exportarExcel')
  return modulo.exportarPedidosBodegaExcel(...args)
}

async function descargarProtocolosDiariosPdf(...args) {
  const modulo = await import('./services/protocolosDiariosPdf')
  return modulo.descargarProtocolosDiariosPdf(...args)
}

async function leerFilasValeBodegaDesdeArchivo(...args) {
  const modulo = await import('./services/valesBodegaArchivoService')
  return modulo.leerFilasValeBodegaDesdeArchivo(...args)
}

async function leerInventariosBodegaDesdeExcel(...args) {
  const modulo = await import('./services/bodegaInventarioArchivoService')
  return modulo.leerInventariosBodegaDesdeExcel(...args)
}

const seccionesFormularioElectrico = [
  {
    nombre: 'Canalización',
    items: ['Conduit 20mm', 'Conduit 25mm', 'Conduit 32mm', 'Caja PVC 100x100x65', 'Caja Metálica 100x65x65 / Chuqui', 'Caja metálica 100x100x65', 'Caja tabique LH', 'Tapa ciega - Pasac.', 'Prensa Estopa 16-21mm', 'Tub Flexible Metálica c/acces', 'Tubería EMT c/accesorio'],
  },
  {
    nombre: 'Cableado',
    items: ['Cable RZ1 2,5mm', 'Cable RZ1 4mm', 'Cable RZ1 6mm', 'Cordon 3x1.5mm', 'Cordon 3x4mm', 'Cordon 3 x 6mm', 'Cable RZ-1 5x4mm2'],
  },
  {
    nombre: 'Iluminación',
    items: ['EQ. Herm. LED 40W (tubo/placa)', 'Tubo LED', 'Foco tortuga LED', 'Foco tortuga 60W', 'Ampolleta LED', 'Plafón'],
  },
  {
    nombre: 'Artefactos',
    items: ['Artefacto simple', 'Artefacto doble', 'Artefacto triple', 'Tapa ciega artefacto', 'Ench. Ind. 32A macho', 'Ench. Ind. 32A hembra', 'Extractor'],
  },
  {
    nombre: 'Tableros',
    items: ['Aut. monof. 10-16-20A', 'Aut. bifásico 2x10A', 'Aut. bifásico 2x16A', 'Aut. bifásico 2x20A', 'Aut. bifásico 2x25A', 'Diferencial 2x25A', 'Diferencial 2x40A', 'Luz Piloto', 'Porta Fusible', 'Barra Monofásica 4cto', 'Barra repartidora', 'Falso polo', 'Tablero emb. IP44', 'Tablero sobr. IP44', 'Tab. PVC 8-12-18cc IP44', 'Tablero IP65 18p', 'Tablero IP65 24p', 'Tablero armado'],
  },
  {
    nombre: 'Especiales',
    items: ['Panel led 60x60 + soporte', 'Plafo led 18w', 'Plafo led 24w', 'Foco Sobrep LED 24W', 'Mold Bca C/T 20x10 x 2mt + Acces', 'BPC LH 100x45', 'Tapa idrobox IP65', 'Caja chuqui', 'Int. Difer. Legrand 2x10A 10mA', 'Int. Difer. Legrand 2x16A 10mA', 'Cordón Flex 3x18 AWG', 'Barra Coperw 5/8 Inc. Con', 'Camarilla Registro PVC'],
  },
]

const todosLosMateriales = seccionesFormularioElectrico.flatMap((seccion) => seccion.items)

const catalogoPreciosProtocolo = [
  { seccion: 'Canalización', material: 'Ducto Flex/Rig 20mm LH (Incl Acc)', idArt: 323, precio: 1932 },
  { seccion: 'Canalización', material: 'Ducto Flex/Rig 25mm LH (Incl Acc)', idArt: 1681, precio: 2782 },
  { seccion: 'Canalización', material: 'Ducto Flex/Rig 32mm LH (Incl Acc)', idArt: 1682, precio: 3744 },
  { seccion: 'Canalización', material: 'Caja PVC 100x100x65', idArt: 244, precio: 2377 },
  { seccion: 'Canalización', material: 'Caja Metálica 100x65x65 / Chuqui', idArt: 322, precio: 2378 },
  { seccion: 'Canalización', material: 'Caja Metálica 100x100x65', idArt: 1704, precio: 3120 },
  { seccion: 'Canalización', material: 'Caja Tabique 3 Puestos LH', idArt: 1680, precio: 1900 },
  { seccion: 'Canalización', material: 'Tapa Ciega - Plástica / Metálica', idArt: 1684, precio: 480 },
  { seccion: 'Canalización', material: 'Prensa Estopa 16-21mm', idArt: 1683, precio: 1458 },
  { seccion: 'Cableado', material: 'Cable RZ1 2,5mm (Alum + Ench)', idArt: 248, precio: 353 },
  { seccion: 'Cableado', material: 'Cable RZ1 4mm (Termo)', idArt: 249, precio: 493 },
  { seccion: 'Cableado', material: 'Cable RZ1 6mm (Alimentación)', idArt: 1687, precio: 710 },
  { seccion: 'Cableado', material: 'Cable RZ1 3x2.5 / 4mm (Ilu-Term)', idArt: 252, precio: 2872 },
  { seccion: 'Cableado', material: 'Cable RZ1 3x6mm (Alimentación)', idArt: 1685, precio: 3460 },
  { seccion: 'Iluminación básica', material: 'Ampolleta LED', idArt: 254, precio: 3180 },
  { seccion: 'Iluminación básica', material: 'Foco Led 12W Sob', idArt: 259, precio: 6702 },
  { seccion: 'Iluminación básica', material: 'Tubo Led', idArt: 255, precio: 3180 },
  { seccion: 'Iluminación básica', material: 'Eq. Herm. Led 40w (Tubo/Placa)', idArt: 256, precio: 18559 },
  { seccion: 'Iluminación básica', material: 'Foco Tortuga Led', idArt: 258, precio: 7733 },
  { seccion: 'Accesorios', material: 'Instalación Extractor', idArt: 273, precio: 3500 },
  { seccion: 'Artefactos tableros', material: 'Artefacto Simple', idArt: 263, precio: 1856 },
  { seccion: 'Artefactos tableros', material: 'Artefacto Doble', idArt: 264, precio: 2578 },
  { seccion: 'Artefactos tableros', material: 'Artefacto Triple', idArt: 265, precio: 3299 },
  { seccion: 'Artefactos tableros', material: 'Tapa Ciega + Soporte', idArt: 266, precio: 722 },
  { seccion: 'Artefactos tableros', material: 'Ench Hembra Indep 32A', idArt: 267, precio: 5639 },
  { seccion: 'Artefactos tableros', material: 'Enchufe Mch Indep 32A', idArt: 1693, precio: 9250 },
  { seccion: 'Tableros', material: 'Tab. PVC 24-36cc IP44', idArt: 1700, precio: 25300 },
  { seccion: 'Tableros', material: 'Tab. PVC 8-12-18cc IP44', idArt: 270, precio: 17279 },
  { seccion: 'Tableros', material: 'Tablero PVC IP65', idArt: 1701, precio: 56279 },
  { seccion: 'Tableros', material: 'Inst Tab. TOP (Armado)', idArt: 17, precio: 70000 },
  { seccion: 'Tableros', material: 'Aut. Monof 10-16-20A', idArt: 268, precio: 2578 },
  { seccion: 'Tableros', material: 'Auto. Bifásico 2x10A', idArt: 1705, precio: 6740 },
  { seccion: 'Tableros', material: 'Auto. Bifásico 2x16A', idArt: 1706, precio: 6950 },
  { seccion: 'Tableros', material: 'Auto. Bifásico 2x20A', idArt: 1707, precio: 7308 },
  { seccion: 'Tableros', material: 'Auto. Bifásico 2x25-32A', idArt: 1708, precio: 8450 },
  { seccion: 'Tableros', material: 'Diferencial 2x25A', idArt: 269, precio: 8673 },
  { seccion: 'Tableros', material: 'Diferencial 2x40A', idArt: 1709, precio: 13520 },
  { seccion: 'Tableros', material: 'Porta Fusibles', idArt: 1698, precio: 1850 },
  { seccion: 'Tableros', material: 'Luz Piloto', idArt: 1697, precio: 2100 },
  { seccion: 'Tableros', material: 'Barra Monofásica 4cto', idArt: 271, precio: 1577 },
  { seccion: 'Tableros', material: 'Repartidor 4x80A', idArt: 1699, precio: 4200 },
  { seccion: 'Tableros', material: 'Falso Polo 1Mts', idArt: 272, precio: 1237 },
  { seccion: 'Moldura plástica', material: 'Mold Bca C/T 20x10 x 2mt + Acces', idArt: 325, precio: 2000 },
  { seccion: 'Bandeja plástica', material: 'BPC LH 100x45 + Acces', idArt: 1694, precio: 25200 },
  { seccion: 'Bandeja plástica', material: 'Tapa Idrobox IP55', idArt: 1692, precio: 11033 },
  { seccion: 'Eq. iluminación', material: 'Foco Sobrep LED 18W', idArt: 1712, precio: 8940 },
  { seccion: 'Eq. iluminación', material: 'Panel Led 600x600mm', idArt: 1690, precio: 1690 },
  { seccion: 'Eq. iluminación', material: 'Accesorio Mtaje Panel Led', idArt: 1688, precio: 15200 },
  { seccion: 'Eq. iluminación', material: 'Foco Sobrep LED 24W', idArt: 1713, precio: 14320 },
  { seccion: 'Canalización-Cableado-SPT', material: 'Tub Flexible Metálica c/acces', idArt: 1711, precio: 3390 },
  { seccion: 'Canalización-Cableado-SPT', material: 'Tubería EMT c/accesorio', idArt: 1710, precio: 3900 },
  { seccion: 'Canalización-Cableado-SPT', material: 'Caja Chuqui PVC', idArt: 324, precio: 1200 },
  { seccion: 'Canalización-Cableado-SPT', material: 'Int. Difer. Legrand 2x10A 10mA', idArt: 1695, precio: 102500 },
  { seccion: 'Canalización-Cableado-SPT', material: 'Int. Difer. Legrand 2x16A 10mA', idArt: 1696, precio: 24200 },
  { seccion: 'Canalización-Cableado-SPT', material: 'Cordón Flex 3x18 AWG', idArt: 250, precio: 919 },
  { seccion: 'Canalización-Cableado-SPT', material: 'Cable RZ-1 3x1.5mm2', idArt: 251, precio: 1658 },
  { seccion: 'Canalización-Cableado-SPT', material: 'Cable RZ-1 5x4mm2', idArt: 1686, precio: 4620 },
  { seccion: 'SPT', material: 'Barra Coperw 5/8 Inc. Con', idArt: 1702, precio: 12540 },
  { seccion: 'SPT', material: 'Camarilla Registro PVC', idArt: 1703, precio: 5600 },
]

const seccionesCatalogoPrecios = [...new Set(catalogoPreciosProtocolo.map((item) => item.seccion))]
const seccionNoCatalogadosBalance = 'Consumibles'
const seccionCatalogoPrecios = (item) => (
  item.material === 'Ducto Flex/Rig 32mm LH (Incl Acc)'
    ? 'Canalización'
    : item.seccion
)
const encabezadosProtocolosMensuales = [
  { clave: 'ver', lineas: ['Ver'], align: 'center' },
  { clave: 'serie', lineas: ['Serie'] },
  { clave: 'fecha', lineas: ['Fecha'] },
  { clave: 'tipo', lineas: ['Tipo', 'Modulo'] },
  { clave: 'proyecto', lineas: ['Proyecto'], ancho: '24%' },
  { clave: 'mantencion', lineas: ['Valor', 'mant'], ancho: '1%', align: 'center' },
  { clave: 'modificacion', lineas: ['Valor', 'modif'], ancho: '1%', align: 'center' },
  { clave: 'total', lineas: ['Valor', 'total'], align: 'center' },
  { clave: 'idOt', lineas: ['ID.', 'OT'] },
]

function normalizarTextoComparacion(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/°/g, '')
    .replace(/[^a-z0-9]+/g, '')
}

function esCodigoBodegaDescontable(valor) {
  const codigo = String(valor || '').trim()
  const normalizado = normalizarTextoComparacion(codigo)
  return Boolean(normalizado) && !['-', 'sincodigo', 'na', 'n/a', 'nocatalogado'].includes(normalizado)
}

function normalizarBodega(valor) {
  if (!String(valor || '').trim()) return ''
  return obtenerCodigoBodega(valor)
}

function obtenerBodegaDesdeObservacion(observacion = '') {
  const partes = String(observacion || '').split('|')
  const parteBodega = partes.find((parte) => normalizarTextoComparacion(parte).startsWith('bodega'))
  if (!parteBodega) return ''
  return normalizarBodega(parteBodega.split(':').slice(1).join(':'))
}

function buscarItemInventarioParaVale(inventario = {}, itemSolicitud = {}) {
  const codigoSolicitud = String(itemSolicitud.material_vale || '').trim()
  const nombreSolicitud = itemSolicitud.material_balance || itemSolicitud.material_vale || ''

  if (!esCodigoBodegaDescontable(codigoSolicitud)) return null

  return (inventario.items || []).find((item) => (
    normalizarTextoComparacion(item.codigo) === normalizarTextoComparacion(codigoSolicitud)
  )) || (inventario.items || []).find((item) => (
    normalizarTextoComparacion(item.descripcion) === normalizarTextoComparacion(nombreSolicitud) ||
    normalizarTextoComparacion(item.codigo) === normalizarTextoComparacion(nombreSolicitud)
  )) || null
}

function agregarMarcaObservacionVale(observacion = '', marca = '') {
  const partes = String(observacion || '')
    .split('|')
    .map((parte) => parte.trim())
    .filter(Boolean)
    .filter((parte) => !normalizarTextoComparacion(parte).startsWith('modificadoporbodega'))

  if (marca) partes.push(marca)
  return partes.join(' | ')
}

function agregarMarcaRevisionVale(observacion = '', marca = '') {
  const partes = String(observacion || '')
    .split('|')
    .map((parte) => parte.trim())
    .filter(Boolean)
    .filter((parte) => !normalizarTextoComparacion(parte).startsWith('revision'))

  if (marca) partes.push(marca)
  return partes.join(' | ')
}

function actualizarDatosObservacionVale(observacion = '', datos = {}) {
  const partes = String(observacion || '')
    .split('|')
    .map((parte) => parte.trim())
    .filter(Boolean)
  const esCampoEditable = (parte) => {
    const normalizada = normalizarTextoComparacion(parte)
    return normalizada.startsWith('proyecto')
      || normalizada.startsWith('tipomodulo')
      || normalizada.startsWith('serie')
  }
  const origen = partes.find((parte) => normalizarTextoComparacion(parte) === 'pedidogeneradodesdeapp')
  const restantes = partes.filter((parte) => parte !== origen && !esCampoEditable(parte))

  return [
    origen || 'Pedido generado desde app',
    `Proyecto: ${String(datos.proyecto || '').trim()}`,
    `Tipo modulo: ${String(datos.tipoModulo || '').trim()}`,
    `Serie: ${String(datos.serie || '').trim()}`,
    ...restantes,
  ].filter(Boolean).join(' | ')
}

function esSolicitudPendienteRevisionBodega(vale = {}) {
  const estado = String(vale.estado_bodega || '').toLowerCase()
  if (estado === 'solicitado') return true
  return String(vale.observacion || '')
    .split('|')
    .some((parte) => normalizarTextoComparacion(parte).startsWith('revisionsolicitado'))
}

function esSolicitudCerradaBodega(vale = {}) {
  return ['entregado', 'denegado', 'anulado'].includes(String(vale.estado_bodega || '').toLowerCase())
}

function obtenerBodegaInventario(inventario = {}) {
  const bodegaExplicita = normalizarBodega(inventario.bodega)
  if (bodegaExplicita) return bodegaExplicita

  return normalizarBodega([
    inventario.archivoNombre,
    inventario.hoja,
  ].filter(Boolean).join(' '))
}

function filtrarInventariosPorBodega(inventarios = [], bodega = BODEGA_BAYONA) {
  const bodegaObjetivo = normalizarBodega(bodega) || BODEGA_BAYONA
  return inventarios.filter((inventario) => (
    obtenerBodegaInventario(inventario) || BODEGA_BAYONA
  ) === bodegaObjetivo)
}

function filtrarSolicitudesPorBodegaAsignada(solicitudes = [], perfilActual = {}) {
  const bodegaAsignada = normalizarBodega(perfilActual?.bodega_asignada) || BODEGA_BAYONA
  return solicitudes.filter((solicitud) => (
    normalizarBodega(solicitud.bodega) || obtenerBodegaDesdeObservacion(solicitud.observacion) || BODEGA_BAYONA
  ) === bodegaAsignada)
}

function construirCatalogoPreciosMaterialesCompleto({
  catalogoBase,
}) {
  return catalogoBase.map((item) => ({
    ...item,
    seccion: seccionCatalogoPrecios(item),
  }))
}

function asignarIdsInternosMateriales(catalogo = []) {
  const secciones = [...new Set(catalogo.map((item) => item.seccion || 'Consumibles'))]
  const codigosUsados = new Set(catalogo
    .map((item) => item.idArtInterno || '')
    .filter(Boolean))
  const obtenerSiguienteCodigo = () => {
    let indice = 0
    while (codigosUsados.has(`Z${String(indice).padStart(2, '0')}`)) {
      indice += 1
    }
    const codigo = `Z${String(indice).padStart(2, '0')}`
    codigosUsados.add(codigo)
    return codigo
  }
  const materialesSinIdOrdenados = catalogo
    .filter((item) => !item.idArt && !item.idArtInterno)
    .map((item, indiceOriginal) => ({ item, indiceOriginal }))
    .sort((a, b) => {
      const ordenSeccionA = secciones.indexOf(a.item.seccion || 'Consumibles')
      const ordenSeccionB = secciones.indexOf(b.item.seccion || 'Consumibles')
      if (ordenSeccionA !== ordenSeccionB) return ordenSeccionA - ordenSeccionB

      const nombreA = String(a.item.material || '')
      const nombreB = String(b.item.material || '')
      const comparacionNombre = nombreA.localeCompare(nombreB, 'es', {
        numeric: true,
        sensitivity: 'base',
      })
      return comparacionNombre || a.indiceOriginal - b.indiceOriginal
    })
  const idsPorMaterial = new Map()

  materialesSinIdOrdenados.forEach(({ item }) => {
    idsPorMaterial.set(normalizarTextoComparacion(item.material), obtenerSiguienteCodigo())
  })

  return catalogo.map((item) => {
    if (item.idArt) {
      return {
        ...item,
        idArtVisible: String(item.idArt),
      }
    }

    const idArtInterno = item.idArtInterno || idsPorMaterial.get(normalizarTextoComparacion(item.material)) || ''
    return {
      ...item,
      idArtInterno,
      idArtVisible: idArtInterno,
    }
  })
}

function obtenerSiguienteIdInternoMaterial(catalogo = []) {
  const codigosUsados = new Set(catalogo
    .map((item) => item.idArtInterno || item.idArtVisible || '')
    .filter((codigo) => /^Z\d+$/i.test(String(codigo))))
  let indice = 0
  while (codigosUsados.has(`Z${String(indice).padStart(2, '0')}`)) {
    indice += 1
  }
  return `Z${String(indice).padStart(2, '0')}`
}

const equivalenciasPrecioProtocolo = {
  [normalizarTextoComparacion('Conduit 20mm')]: 'Ducto Flex/Rig 20mm LH (Incl Acc)',
  [normalizarTextoComparacion('Conduit 25mm')]: 'Ducto Flex/Rig 25mm LH (Incl Acc)',
  [normalizarTextoComparacion('Caja metálica 100x100x65')]: 'Caja Metálica 100x100x65',
  [normalizarTextoComparacion('Caja tabique LH')]: 'Caja Tabique 3 Puestos LH',
  [normalizarTextoComparacion('Tapa ciega - Pasac.')]: 'Tapa Ciega - Plástica / Metálica',
  [normalizarTextoComparacion('Prensa Estopa 16-21mm')]: 'Prensa Estopa 16-21mm',
  [normalizarTextoComparacion('Cable RZ1 2,5mm')]: 'Cable RZ1 2,5mm (Alum + Ench)',
  [normalizarTextoComparacion('Cable RZ1 4mm')]: 'Cable RZ1 4mm (Termo)',
  [normalizarTextoComparacion('Cable RZ1 6mm')]: 'Cable RZ1 6mm (Alimentación)',
  [normalizarTextoComparacion('Cordon flex 3 x 2.5/4mm')]: 'Cable RZ1 3x2.5 / 4mm (Ilu-Term)',
  [normalizarTextoComparacion('Cordon flex 3 x 6mm')]: 'Cable RZ1 3x6mm (Alimentación)',
  [normalizarTextoComparacion('Cable RZ-1 5x4mm2')]: 'Cable RZ-1 5x4mm2',
  [normalizarTextoComparacion('Plafón')]: 'Foco Led 12W Sob',
  [normalizarTextoComparacion('Extractor')]: 'Instalación Extractor',
  [normalizarTextoComparacion('Conduit 32mm')]: 'Ducto Flex/Rig 32mm LH (Incl Acc)',
  [normalizarTextoComparacion('Artefacto simple')]: 'Artefacto Simple',
  [normalizarTextoComparacion('Artefacto doble')]: 'Artefacto Doble',
  [normalizarTextoComparacion('Artefacto triple')]: 'Artefacto Triple',
  [normalizarTextoComparacion('Tapa ciega artefacto')]: 'Tapa Ciega + Soporte',
  [normalizarTextoComparacion('Ench. Ind. 32A hembra')]: 'Ench Hembra Indep 32A',
  [normalizarTextoComparacion('Ench. Ind. 32A macho')]: 'Enchufe Mch Indep 32A',
  [normalizarTextoComparacion('Tablero IP65')]: 'Tablero PVC IP65',
  [normalizarTextoComparacion('Tablero armado')]: 'Inst Tab. TOP (Armado)',
  [normalizarTextoComparacion('Aut. monof. 10-16-20A')]: 'Aut. Monof 10-16-20A',
  [normalizarTextoComparacion('Aut. bifásico 2x10A')]: 'Auto. Bifásico 2x10A',
  [normalizarTextoComparacion('Aut. bifásico 2x16A')]: 'Auto. Bifásico 2x16A',
  [normalizarTextoComparacion('Aut. bifásico 2x20A')]: 'Auto. Bifásico 2x20A',
  [normalizarTextoComparacion('Aut. bifásico 2x25A')]: 'Auto. Bifásico 2x25-32A',
  [normalizarTextoComparacion('Porta Fusible')]: 'Porta Fusibles',
  [normalizarTextoComparacion('Repartidor 4x80A')]: 'Repartidor 4x80A',
  [normalizarTextoComparacion('Barra repartidora')]: 'Repartidor 4x80A',
  [normalizarTextoComparacion('Falso polo')]: 'Falso Polo 1Mts',
  [normalizarTextoComparacion('BPC LH 100x45 + acces')]: 'BPC LH 100x45 + Acces',
  [normalizarTextoComparacion('Tapa idrobox IP65')]: 'Tapa Idrobox IP55',
  [normalizarTextoComparacion('Foco sobrep LED 18w')]: 'Foco Sobrep LED 18W',
  [normalizarTextoComparacion('Panel led 600x600 mm')]: 'Panel Led 600x600mm',
  [normalizarTextoComparacion('Accesorio Montaje Panel Led')]: 'Accesorio Mtaje Panel Led',
  [normalizarTextoComparacion('Foco sobrep led 24w')]: 'Foco Sobrep LED 24W',
  [normalizarTextoComparacion('Foco Sobrep LED 24W')]: 'Foco Sobrep LED 24W',
}

const equivalenciasValeBodega = {
  [normalizarTextoComparacion('INT. 9/12 modulo R.5001 MATIX')]: 'INT. 9/12 modulo R.5001 MATIX',
  [normalizarTextoComparacion('CINTA DE AISLAR')]: 'CINTA DE AISLAR',
  [normalizarTextoComparacion('TAPA 1MOD.')]: 'Artefacto Simple',
  [normalizarTextoComparacion('TAPA 2MOD.')]: 'Artefacto Doble',
  [normalizarTextoComparacion('TAPA 2MOD')]: 'TAPA 2 MODULOS',
  [normalizarTextoComparacion('TAPA CIEGA')]: 'Tapa Ciega + Soporte',
  [normalizarTextoComparacion('ENCHUFE MACHO DE 32a SOBRE')]: 'Enchufe Mch Indep 32A',
  [normalizarTextoComparacion('ENCHUFE HEMBRA DE 32a SOBRE')]: 'Ench. ind. 32A hembra',
  [normalizarTextoComparacion('FOCO TORTUGA')]: 'Foco Tortuga Led',
  [normalizarTextoComparacion('TUBO FLUORESCENTE')]: 'Tubo Led',
  [normalizarTextoComparacion('EQU. FLUOR. 2 * 18 W HERMETICO')]: 'Eq. Herm. Led 40w (Tubo/Placa)',
  [normalizarTextoComparacion('CABLE EVA RZ-1 VERDE 2.5 MM')]: 'Cable rz1 2.5 MM',
  [normalizarTextoComparacion('CABLE EVA RZ-1 BLANCO 2.5 MM')]: 'Cable rz1 2.5 MM',
  [normalizarTextoComparacion('CABLE EVA RZ-1 AZUL 2.5 MM')]: 'Cable rz1 2.5 MM',
  [normalizarTextoComparacion('CONDUIT PVC TIGREFLEX 20MM 25MM 32MM LIB. HALOG')]: 'Ducto Flex/Rig 20mm LH (Incl Acc)',
  [normalizarTextoComparacion('CONDUIT PVC TIGREFLEX 20MM LIB')]: 'Conduit 20mm',
  [normalizarTextoComparacion('CAJA PVC 5/8" O/METALICO')]: 'Caja Tabique 3 Puestos LH',
  [normalizarTextoComparacion('CAJA ESTANCA 100 * 100 *')]: 'Caja PVC 100x100x65',
  [normalizarTextoComparacion('TORNILLO PHILIPS AUTORR. 6*2')]: 'TORNILLO PHILIPS AUTORR. 6*2',
  [normalizarTextoComparacion('TORNILLO AUTOPERFORANTE 8*3')]: 'TORNILLO AUTOPERFORANTE 8*3',
  [normalizarTextoComparacion('TDA EMBUTIDO 24 MODULOS ARMAI')]: 'Tablero armado',
  [normalizarTextoComparacion('AUTOM. * 10A LEXO / LEGRAND /STECK')]: 'Aut. Monof 10-16-20A',
  [normalizarTextoComparacion('AUTOM. * 16A 10KA LEXO / LEGRAND / BTICINO')]: 'Auto. Bifásico 2x16A',
  [normalizarTextoComparacion('AUTOM. * 20A 10KA LEXO / LEGRAND / BTICINO')]: 'Auto. Bifásico 2x20A',
  [normalizarTextoComparacion('AUTOM. * 25A 10KA LEXO / LEGRAND / BTICINO')]: 'Auto. Bifásico 2x25-32A',
  [normalizarTextoComparacion('AUTOM. * 32A 10KA LEXO / LEGRAND / BTICINO')]: 'Auto. Bifásico 2x25-32A',
  [normalizarTextoComparacion('DIFERENCIAL 2 * 25A 30MA LEXO / LEGRAND / BTICINO')]: 'Diferencial 2x25A',
  [normalizarTextoComparacion('LUZ PILOTO')]: 'Luz Piloto',
  [normalizarTextoComparacion('PORTA FUSIBLE CON FUSIBLE')]: 'Porta Fusibles',
  [normalizarTextoComparacion('FALSO POLO')]: 'Falso Polo 1Mts',
  [normalizarTextoComparacion('RETENEDORES DE 20')]: 'Retenedor 20mm',
  [normalizarTextoComparacion('RETENEDOR 20MM')]: 'Retenedor 20mm',
}

const coloresCableBodega = [
  'Rojo',
  'Negro',
  'Azul',
  'Blanco',
  'Verde',
  'Amarillo',
  'Café',
  'Gris',
]

const variantesCableBodega = [
  {
    base: 'Cable RZ1 2,5mm (Alum + Ench)',
    nombres: coloresCableBodega.map((color) => `Cable RZ1 2,5mm ${color}`),
  },
  {
    base: 'Cable RZ1 4mm (Termo)',
    nombres: coloresCableBodega.map((color) => `Cable RZ1 4mm ${color}`),
  },
  {
    base: 'Cable RZ1 6mm (Alimentación)',
    nombres: coloresCableBodega.map((color) => `Cable RZ1 6mm ${color}`),
  },
]

variantesCableBodega.forEach(({ base, nombres }) => {
  nombres.forEach((nombre) => {
    equivalenciasValeBodega[normalizarTextoComparacion(nombre)] = base
  })
})

coloresCableBodega.forEach((color) => {
  equivalenciasValeBodega[normalizarTextoComparacion(`CABLE EVA RZ-1 ${color} 2.5 MM`)] = 'Cable RZ1 2,5mm (Alum + Ench)'
  equivalenciasValeBodega[normalizarTextoComparacion(`CABLE EVA RZ-1 ${color} 2,5 MM`)] = 'Cable RZ1 2,5mm (Alum + Ench)'
  equivalenciasValeBodega[normalizarTextoComparacion(`CABLE EVA RZ-1 ${color} 4 MM`)] = 'Cable RZ1 4mm (Termo)'
  equivalenciasValeBodega[normalizarTextoComparacion(`CABLE EVA RZ-1 ${color} 6 MM`)] = 'Cable RZ1 6mm (Alimentación)'
})

function claseEstadoVisualModulo(modulo = {}) {
  const estado = normalizarTexto(modulo.estado)
  if (estado === 'en garantia') {
    const fechaGarantia = obtenerFechaRevisionGarantiaProtocolo(modulo.protocolo_entrega, modulo.fecha_prueba_electrica)
    return estaDentroDeGarantia(fechaGarantia) ? 'garantia' : 'alerta'
  }
  return ({
    'sin iniciar': 'sin-iniciar',
    canalizado: 'canalizado',
    cableado: 'cableado',
    terminaciones: 'terminaciones',
    'prueba electrica': 'prueba-electrica',
    'sin instalacion': 'sin-instalacion',
  })[estado] || 'otro'
}

function iconoEstadoModulo(modulo = {}) {
  if (esSolicitudPruebaActiva(modulo.solicitud_prueba)) return '\u26A1'
  const estado = normalizarTexto(modulo.estado)
  if (['prueba electrica', 'sin instalacion'].includes(estado)) return '\u2713'
  if (estado === 'en garantia') {
    const fechaGarantia = obtenerFechaRevisionGarantiaProtocolo(modulo.protocolo_entrega, modulo.fecha_prueba_electrica)
    return estaDentroDeGarantia(fechaGarantia) ? '\u2713' : '!'
  }
  if (['canalizado', 'cableado', 'terminaciones'].includes(estado)) return '\u2692'
  return '\u25CB'
}

function ContenidoTarjetaModulo({ modulo, compacto = false, onMostrarObservacion }) {
  return (
    <>
      <div className="modulo-tarjeta-cabecera">
        <span className="modulo-estado-icono" aria-label={`Estado: ${modulo.estado || 'sin estado'}`}>
          {iconoEstadoModulo(modulo)}
        </span>
        <span className="modulo-tarjeta-avisos">
          {modulo.observacion_alerta && (
            <span
              title="Ver observación"
              onClick={(evento) => {
                evento.stopPropagation()
                onMostrarObservacion?.(modulo)
              }}
            >
              {'\u{1F6A8}'}
            </span>
          )}
          {modulo.nota && <span title="Este módulo tiene una nota">{'\u{1F4DD}'}</span>}
        </span>
      </div>
      <strong className="modulo-tarjeta-serie">{modulo.serie}</strong>
      <div className="modulo-tarjeta-dato">{modulo.tipo || '-'}</div>
      {!compacto && <div className="modulo-tarjeta-dato modulo-tarjeta-proyecto">{modulo.proyecto || '-'}</div>}
      {!compacto && <div className="modulo-tarjeta-estado">{modulo.estado || 'Sin estado'}</div>}
    </>
  )
}

function CargandoVistaDiferida() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 6000,
        display: 'grid',
        placeItems: 'center',
        background: 'rgba(7, 16, 22, 0.72)',
        backdropFilter: 'blur(2px)',
      }}
    >
      <div style={{ padding: '14px 20px', border: '1px solid #3c7085', borderRadius: '10px', background: '#102631', color: '#b9ecff', fontWeight: 800 }}>
        Abriendo vista…
      </div>
    </div>
  )
}

function App() {
  const [datos, setDatos] = useState([])
const [moduloSeleccionado, setModuloSeleccionado] = useState(null)
const [historial, setHistorial] = useState([])
const [guardandoCorreccionHorasHombre, setGuardandoCorreccionHorasHombre] = useState(null)

const [estadoEditado, setEstadoEditado] = useState('')
const [lineaEditada, setLineaEditada] = useState('')
const [posicionEditada, setPosicionEditada] = useState('')
const [fechaPruebaEditada, setFechaPruebaEditada] = useState('')
const [serieBusqueda, setSerieBusqueda] = useState('')
const [resultadoBusqueda, setResultadoBusqueda] = useState([])
const [busquedaRealizada, setBusquedaRealizada] = useState(false)
const [buscandoSerie, setBuscandoSerie] = useState(false)
const [errorBusquedaSerie, setErrorBusquedaSerie] = useState('')
const resultadosBusquedaRef = useRef(null)
const [mostrarNuevoModulo, setMostrarNuevoModulo] = useState(false)
const [creandoModulo, setCreandoModulo] = useState(false)
const [posicionSeleccionada, setPosicionSeleccionada] = useState(null)
const [serieNueva, setSerieNueva] = useState('')
const [tipoNuevo, setTipoNuevo] = useState('')
const [proyectoNuevo, setProyectoNuevo] = useState('')
const [responsableNuevo, setResponsableNuevo] = useState('')
const [fechaDesde, setFechaDesde] = useState('')
const [fechaHasta, setFechaHasta] = useState('')
const [proyectosFiltrados, setProyectosFiltrados] = useState([])
const [mostrarFiltroProyectos, setMostrarFiltroProyectos] = useState(false)
const [session, setSession] = useState(null)
const [perfil, setPerfil] = useState(null)
const [bodegasDisponibles, setBodegasDisponibles] = useState(BODEGAS_DISPONIBLES_BASE)
const [bodegaSeleccionadaAdmin, setBodegaSeleccionadaAdmin] = useState(() => {
  const guardada = obtenerCodigoBodega(window.localStorage.getItem('bodega-admin-activa') || BODEGA_BAYONA)
  return guardada || BODEGA_BAYONA
})
const [plantaSeleccionadaAdmin, setPlantaSeleccionadaAdmin] = useState(() => {
  const guardada = obtenerCodigoPlanta(window.localStorage.getItem('planta-admin-activa') || PLANTA_BAYONA)
  return PLANTAS_DISPONIBLES.some((planta) => planta.valor === guardada) ? guardada : PLANTA_BAYONA
})
  const [serieEditada, setSerieEditada] = useState('')
const [tipoEditado, setTipoEditado] = useState('')
const [proyectoEditado, setProyectoEditado] = useState('')
const [responsableEditado, setResponsableEditado] = useState('')
const [mostrarKPI, setMostrarKPI] = useState(false)
const [mostrarHorasHombre, setMostrarHorasHombre] = useState(false)
const [mostrarVistaGeneral, setMostrarVistaGeneral] = useState(false)
const [notificacion, setNotificacion] = useState(null)
const [estadoNotificacionesPush, setEstadoNotificacionesPush] = useState('cargando')
const [configurandoNotificacionesPush, setConfigurandoNotificacionesPush] = useState(false)
const [moduloEnDrag, setModuloEnDrag] = useState(null)
const [notaEditada, setNotaEditada] = useState('')
const [nombreSolicitante, setNombreSolicitante] = useState('')
const [rolSolicitante, setRolSolicitante] = useState('')
const [formulariosElectricos, setFormulariosElectricos] = useState({})
const [materialesEditados, setMaterialesEditados] = useState({})
const [mostrarResumenMateriales, setMostrarResumenMateriales] = useState(false)
const [mostrarMaterialSolicitadoSerie, setMostrarMaterialSolicitadoSerie] = useState(false)
const [mostrarEditorMateriales, setMostrarEditorMateriales] = useState(false)
const [cargandoMateriales, setCargandoMateriales] = useState(false)
const [mostrarSolicitadoVsCobrado, setMostrarSolicitadoVsCobrado] = useState(false)
const [filasSolicitadoVsCobrado, setFilasSolicitadoVsCobrado] = useState([])
const [cargandoSolicitadoVsCobrado, setCargandoSolicitadoVsCobrado] = useState(false)
const [errorSolicitadoVsCobrado, setErrorSolicitadoVsCobrado] = useState('')
const [avisoPruebaElectrica, setAvisoPruebaElectrica] = useState(null)
const [mostrarLlamadosPendientes, setMostrarLlamadosPendientes] = useState(false)
const [mostrarRegistroAcciones, setMostrarRegistroAcciones] = useState(false)
const [mostrarTodasAccionesDia, setMostrarTodasAccionesDia] = useState(false)
const [accionesDia, setAccionesDia] = useState([])
const [cargandoAccionesDia, setCargandoAccionesDia] = useState(false)
const [solicitantesPendientes, setSolicitantesPendientes] = useState({})
const [mostrarMenuAcciones, setMostrarMenuAcciones] = useState(false)
const [mostrarMenuModulo, setMostrarMenuModulo] = useState(false)
const [mostrarReintegrar, setMostrarReintegrar] = useState(false)
const [mostrarDescargaProtocolos, setMostrarDescargaProtocolos] = useState(false)
const [mostrarPreciosMateriales, setMostrarPreciosMateriales] = useState(false)
const [mostrarUsuariosBodega, setMostrarUsuariosBodega] = useState(false)
const [mostrarAuditoria, setMostrarAuditoria] = useState(false)
const [eventosAuditoria, setEventosAuditoria] = useState([])
const [cargandoAuditoria, setCargandoAuditoria] = useState(false)
const [errorAuditoria, setErrorAuditoria] = useState('')
const [limiteAuditoria, setLimiteAuditoria] = useState(1000)
const [mostrarEquivalenciasMateriales, setMostrarEquivalenciasMateriales] = useState(false)
const [mostrarProtocolosMensuales, setMostrarProtocolosMensuales] = useState(false)
const [mostrarResumenGerencial, setMostrarResumenGerencial] = useState(false)
const [anioResumenGerencial, setAnioResumenGerencial] = useState(String(new Date().getFullYear()))
const [registrosResumenGerencial, setRegistrosResumenGerencial] = useState([])
const [materialesResumenGerencial, setMaterialesResumenGerencial] = useState([])
const [cargandoResumenGerencial, setCargandoResumenGerencial] = useState(false)
const [errorResumenGerencial, setErrorResumenGerencial] = useState('')
const [mostrarBalanceMateriales, setMostrarBalanceMateriales] = useState(false)
const [mostrarBalanceMantencion, setMostrarBalanceMantencion] = useState(false)
const [mostrarValesBodega, setMostrarValesBodega] = useState(false)
const [mostrarBodega, setMostrarBodega] = useState(false)
const [inventarioParaExportar, setInventarioParaExportar] = useState(null)
const [alertaBodegaInicialId, setAlertaBodegaInicialId] = useState('')
const [mostrarProyeccionMateriales, setMostrarProyeccionMateriales] = useState(false)
const [pedidosProyeccionMateriales, setPedidosProyeccionMateriales] = useState([])
const [resumenProyeccionMateriales, setResumenProyeccionMateriales] = useState([])
const [periodosProyeccionMateriales, setPeriodosProyeccionMateriales] = useState([])
const [periodosFuturosProyeccion, setPeriodosFuturosProyeccion] = useState([])
const [cargandoProyeccionMateriales, setCargandoProyeccionMateriales] = useState(false)
const [errorProyeccionMateriales, setErrorProyeccionMateriales] = useState('')
const [preciosMateriales, setPreciosMateriales] = useState({})
const [preciosCompraMateriales, setPreciosCompraMateriales] = useState({})
const [codigosBodegaMateriales, setCodigosBodegaMateriales] = useState({})
const [catalogoMaterialesGuardado, setCatalogoMaterialesGuardado] = useState([])
const [cargandoPreciosMateriales, setCargandoPreciosMateriales] = useState(false)
const [guardandoPreciosMateriales, setGuardandoPreciosMateriales] = useState(false)
const [precioMaterialEnEdicion, setPrecioMaterialEnEdicion] = useState(null)
const [rangoProtocolosMensuales, setRangoProtocolosMensuales] = useState('mes')
const [fechaProtocolosMensuales, setFechaProtocolosMensuales] = useState(new Date().toISOString().slice(0, 7))
const [protocolosMensuales, setProtocolosMensuales] = useState([])
const [cargandoProtocolosMensuales, setCargandoProtocolosMensuales] = useState(false)
const [busquedaProtocolosMensuales, setBusquedaProtocolosMensuales] = useState('')
const [mostrarSoloIdOtPendiente, setMostrarSoloIdOtPendiente] = useState(false)
const [mostrarSoloConAlertaMensual, setMostrarSoloConAlertaMensual] = useState(false)
const [rangoBalanceMateriales, setRangoBalanceMateriales] = useState('mes')
const [fechaBalanceMateriales, setFechaBalanceMateriales] = useState(new Date().toISOString().slice(0, 7))
const [protocolosBalanceMateriales, setProtocolosBalanceMateriales] = useState([])
const [valesBalanceMateriales, setValesBalanceMateriales] = useState([])
const [configBalanceMateriales, setConfigBalanceMateriales] = useState({})
const [catalogoBalanceMateriales, setCatalogoBalanceMateriales] = useState([])
const [cargandoBalanceMateriales, setCargandoBalanceMateriales] = useState(false)
const [rangoBalanceMantencion, setRangoBalanceMantencion] = useState('mes')
const [fechaBalanceMantencion, setFechaBalanceMantencion] = useState(new Date().toISOString().slice(0, 7))
const [protocolosBalanceMantencion, setProtocolosBalanceMantencion] = useState([])
const [materialesBalanceMantencion, setMaterialesBalanceMantencion] = useState([])
const [cargandoBalanceMantencion, setCargandoBalanceMantencion] = useState(false)
const [sueldosBalanceMantencion, setSueldosBalanceMantencion] = useState('')
const [fechaValeBodega, setFechaValeBodega] = useState(new Date().toISOString().slice(0, 10))
const [archivoValeBodega, setArchivoValeBodega] = useState(null)
const [filasValeBodega, setFilasValeBodega] = useState([])
const [serieValeBodega, setSerieValeBodega] = useState('')
const [solicitanteValeBodega, setSolicitanteValeBodega] = useState('')
const [solicitantesValeBodega, setSolicitantesValeBodega] = useState([])
const [observacionValeBodega, setObservacionValeBodega] = useState('')
const [modoValeManual, setModoValeManual] = useState(false)
const [valesBodegaDia, setValesBodegaDia] = useState([])
const [alertasBodega, setAlertasBodega] = useState([])
const [pedidosBodegaHoy, setPedidosBodegaHoy] = useState([])
const [mostrarPedidosBodegaHoy, setMostrarPedidosBodegaHoy] = useState(false)
const [devolucionesBodegaHoy, setDevolucionesBodegaHoy] = useState([])
const [mostrarDevolucionesBodegaHoy, setMostrarDevolucionesBodegaHoy] = useState(false)
const [historialValesBodega, setHistorialValesBodega] = useState([])
const [misPedidosBodega, setMisPedidosBodega] = useState([])
const [cargandoMisPedidosBodega, setCargandoMisPedidosBodega] = useState(false)
const [errorMisPedidosBodega, setErrorMisPedidosBodega] = useState('')
const [mostrarHistorialValesBodega, setMostrarHistorialValesBodega] = useState(false)
const [fechaHistorialValesBodega, setFechaHistorialValesBodega] = useState(fechaActualLocalInput())
const [cargandoHistorialValesBodega, setCargandoHistorialValesBodega] = useState(false)
const [recepcionesBodega, setRecepcionesBodega] = useState([])
const [mostrarRecepcionesBodega, setMostrarRecepcionesBodega] = useState(false)
const [rangoRecepcionesBodega, setRangoRecepcionesBodega] = useState('mes')
const [fechaRecepcionesBodega, setFechaRecepcionesBodega] = useState(new Date().toISOString().slice(0, 7))
const [despachosBodega, setDespachosBodega] = useState([])
const [mostrarDespachosBodega, setMostrarDespachosBodega] = useState(false)
const [rangoDespachosBodega, setRangoDespachosBodega] = useState('mes')
const [fechaDespachosBodega, setFechaDespachosBodega] = useState(new Date().toISOString().slice(0, 7))
const [codigosBarraBodega, setCodigosBarraBodega] = useState([])
const [cargandoCodigosBarraBodega, setCargandoCodigosBarraBodega] = useState(false)
const [guardandoCodigoBarraBodega, setGuardandoCodigoBarraBodega] = useState(false)
const [cargandoValesBodegaDia, setCargandoValesBodegaDia] = useState(false)
const [leyendoValeBodega, setLeyendoValeBodega] = useState(false)
const [guardandoValeBodega, setGuardandoValeBodega] = useState(false)
const [archivoInventarioBodega, setArchivoInventarioBodega] = useState(null)
const [inventariosBodega, setInventariosBodega] = useState([])
const [inventarioBodegaSeleccionadoId, setInventarioBodegaSeleccionadoId] = useState('')
const [cargandoInventariosBodega, setCargandoInventariosBodega] = useState(false)
const [errorInventariosBodega, setErrorInventariosBodega] = useState('')
const [leyendoInventarioBodega, setLeyendoInventarioBodega] = useState(false)
const [solicitudMaterialBodegaInicial, setSolicitudMaterialBodegaInicial] = useState(null)
const [seccionBodegaInicial, setSeccionBodegaInicial] = useState(null)
const [guardandoPedidoBodega, setGuardandoPedidoBodega] = useState(false)
const [guardandoDevolucionBodega, setGuardandoDevolucionBodega] = useState(false)
const [guardandoRecepcionBodega, setGuardandoRecepcionBodega] = useState(false)
const [proximoNumeroRecepcionBodega, setProximoNumeroRecepcionBodega] = useState('')
const [cargandoProximoNumeroRecepcion, setCargandoProximoNumeroRecepcion] = useState(false)
const [guardandoCorreccionInventario, setGuardandoCorreccionInventario] = useState(false)
const [historialCorreccionesInventario, setHistorialCorreccionesInventario] = useState([])
const [cargandoHistorialCorreccionesInventario, setCargandoHistorialCorreccionesInventario] = useState(false)
const [guardandoMermaInventario, setGuardandoMermaInventario] = useState(false)
const [proximoNumeroMermaBodega, setProximoNumeroMermaBodega] = useState('')
const [cargandoProximoNumeroMerma, setCargandoProximoNumeroMerma] = useState(false)

useEffect(() => {
  const cuadro = window.requestAnimationFrame(() => {
    document.querySelectorAll('.contenedor-linea-modulos').forEach((contenedor) => {
      contenedor.scrollLeft = 0
    })
  })

  return () => window.cancelAnimationFrame(cuadro)
}, [perfil?.id, mostrarVistaGeneral])
const [guardandoDespachoBodega, setGuardandoDespachoBodega] = useState(false)
const [proximoNumeroDespachoBodega, setProximoNumeroDespachoBodega] = useState('')
const [cargandoProximoNumeroDespacho, setCargandoProximoNumeroDespacho] = useState(false)
const [entregandoSolicitudBodega, setEntregandoSolicitudBodega] = useState(false)
const [recepcionandoDevolucionBodega, setRecepcionandoDevolucionBodega] = useState(false)
const [recepcionandoTraspasoBodega, setRecepcionandoTraspasoBodega] = useState(false)
const [usuariosBodega, setUsuariosBodega] = useState([])
const [cargandoUsuariosBodega, setCargandoUsuariosBodega] = useState(false)
const [guardandoUsuarioBodegaId, setGuardandoUsuarioBodegaId] = useState(null)
const [guardandoUsuariosBodega, setGuardandoUsuariosBodega] = useState(false)
const [equivalenciasMateriales, setEquivalenciasMateriales] = useState(equivalenciasMaterialesBase)
const [cargandoEquivalenciasMateriales, setCargandoEquivalenciasMateriales] = useState(false)
const [guardandoEquivalenciasMateriales, setGuardandoEquivalenciasMateriales] = useState(false)
const [idOtEnEdicion, setIdOtEnEdicion] = useState(null)
const [idsOtEnEdicion, setIdsOtEnEdicion] = useState(['', '', ''])
const [detalleCobroSeleccionado, setDetalleCobroSeleccionado] = useState(null)
const [ajusteCobroMensual, setAjusteCobroMensual] = useState({ itemKey: '', itemLabel: '', tipoCobro: '', valor: '', motivo: '' })
const [versionProtocoloEntrega, setVersionProtocoloEntrega] = useState(0)
const [fechaProtocolosDiarios, setFechaProtocolosDiarios] = useState(new Date().toISOString().slice(0, 10))
const [descargandoProtocolos, setDescargandoProtocolos] = useState(false)
const [serieReintegrar, setSerieReintegrar] = useState('')
const [lineaReintegrar, setLineaReintegrar] = useState(1)
const [extremoReintegrar, setExtremoReintegrar] = useState('fin')
const [historialSeleccionadoReintegrar, setHistorialSeleccionadoReintegrar] = useState(null)
const [reintegrandoModulo, setReintegrandoModulo] = useState(false)
const [finalizandoModulo, setFinalizandoModulo] = useState(false)
const [mostrarProtocoloEntrega, setMostrarProtocoloEntrega] = useState(false)
const [datosProtocoloEntrega, setDatosProtocoloEntrega] = useState({})
const [responsableProtocolo, setResponsableProtocolo] = useState('')
const [protocoloSoloLecturaBusqueda, setProtocoloSoloLecturaBusqueda] = useState(false)
const [protocoloDesdeHistorial, setProtocoloDesdeHistorial] = useState(false)
const [protocoloManualMensual, setProtocoloManualMensual] = useState(false)
const solicitudesPendientesRef = useRef(new Set())
const autoScrollArrastreRef = useRef(null)
const guardadoBalanceMaterialesRef = useRef({})
const esRolSoloLectura = tienePermiso(perfil?.rol, 'soloLectura')
const puedeAgregarModulos = tienePermiso(perfil?.rol, 'agregarModulos')
const puedeMoverModulos = tienePermiso(perfil?.rol, 'moverModulos')
const puedeFinalizarModulos = tienePermiso(perfil?.rol, 'finalizarModulos')
const puedeResolverPrueba = tienePermiso(perfil?.rol, 'resolverPrueba')
const puedeUsarProtocolo = tienePermiso(perfil?.rol, 'usarProtocolo')
const puedeEditarProtocolo = tienePermiso(perfil?.rol, 'editarProtocolo')
const puedeEditarDatosProtocolo = tienePermiso(perfil?.rol, 'editarDatosProtocolo')
const puedeEditarDatosModulo = puedeEditarDatosProtocolo
const recibeAvisosPrueba = tienePermiso(perfil?.rol, 'recibirAvisosPrueba')
const puedeDescargarProtocolosDiarios = tienePermiso(perfil?.rol, 'descargarProtocolosDiarios')
const puedeVerPreciosMateriales = tienePermiso(perfil?.rol, 'verPreciosMateriales')
const puedeVerPreciosCompraMateriales = tienePermiso(perfil?.rol, 'verPreciosCompraMateriales')
const puedeEditarPreciosMateriales = tienePermiso(perfil?.rol, 'editarPreciosMateriales')
const puedeVerProtocolosMensuales = tienePermiso(perfil?.rol, 'verProtocolosMensuales')
const puedeEditarProtocolosMensuales = tienePermiso(perfil?.rol, 'editarProtocolosMensuales')
const puedeVerBalanceMateriales = tienePermiso(perfil?.rol, 'verBalanceMateriales')
const puedeEditarConfigBalanceMateriales = tienePermiso(perfil?.rol, 'editarConfigBalanceMateriales')
const puedeVerBalanceMantencion = tienePermiso(perfil?.rol, 'verBalanceMantencion')
const puedeVerValesBodega = tienePermiso(perfil?.rol, 'verValesBodega')
const puedeVerBodega = tienePermiso(perfil?.rol, 'verBodega')
const puedeVerProyeccionMateriales = tienePermiso(perfil?.rol, 'verProyeccionMateriales')
const puedeExportarInventarioBodega = tienePermiso(perfil?.rol, 'exportarInventarioBodega')
const puedeConsultarMermasBodega = tienePermiso(perfil?.rol, 'consultarMermasBodega')
const puedeAdministrarBodega = tienePermiso(perfil?.rol, 'administrarBodega')
const puedeVerPedidosBodegaHoy = tienePermiso(perfil?.rol, 'verPedidosBodegaHoy')
const puedeEditarPedidosBodega = tienePermiso(perfil?.rol, 'editarPedidosBodega')
const puedeEditarPedidosEntregadosBodega = perfil?.rol === 'admin'
const puedeEditarDatosValeBodega = ['admin', 'analista'].includes(perfil?.rol)
const puedeCrearPedidoBodega = ['admin', 'operador', 'electrico'].includes(perfil?.rol)
const puedeEliminarProtocolosMensuales = tienePermiso(perfil?.rol, 'eliminarProtocolosMensuales')
const puedeAjustarValoresProtocolos = tienePermiso(perfil?.rol, 'ajustarValoresProtocolos')
const puedeVerAuditoria = perfil?.rol === 'admin'
const puedeVerMenuAcciones = puedeAgregarModulos || puedeDescargarProtocolosDiarios || puedeVerPreciosMateriales || puedeVerBodega || puedeVerAuditoria
const puedeVerMenuModulo = tienePermiso(perfil?.rol, 'verMenuModulo')
const esRolBodega = perfil?.rol === 'bodega'
const puedeOperarComoBodega = esRolBodega || perfil?.rol === 'analista'
const puedeEntregarPedidosBodega = puedeOperarComoBodega || perfil?.rol === 'admin'
const puedeRevisarSolicitudesBodega = ['admin', 'operador'].includes(perfil?.rol)
const puedeRecibirAvisosBodega = puedeRevisarSolicitudesBodega || puedeOperarComoBodega
const puedeConsultarTraspasosBodega = ['admin', 'analista', 'bodega'].includes(perfil?.rol)
const puedeAdministrarUsuariosBodega = perfil?.rol === 'admin'
const puedeAdministrarEquivalenciasMateriales = perfil?.rol === 'admin'
const bodegaPerfil = obtenerCodigoBodega(perfil?.bodega_asignada || BODEGA_BAYONA)
const bodegaActiva = perfil?.rol === 'admin' ? bodegaSeleccionadaAdmin : bodegaPerfil
const plantaPerfil = obtenerCodigoPlanta(perfil?.planta_asignada || PLANTA_BAYONA)
const plantaActiva = perfil?.rol === 'admin' ? plantaSeleccionadaAdmin : plantaPerfil
const nombreBodegaActiva = obtenerNombreBodega(bodegaActiva)
const inventarioParaProyeccion = inventariosBodega.find((item) => item.id === inventarioBodegaSeleccionadoId) || inventariosBodega[0]
const nombrePlantaActiva = obtenerNombrePlanta(plantaActiva)
const configuracionPlantaActiva = obtenerConfiguracionPlanta(plantaActiva)
const lineasPlantaActiva = configuracionPlantaActiva.lineas
const limiteModulosLineaActivo = configuracionPlantaActiva.limiteModulosPorLinea
const extremosIngresoPlantaActiva = configuracionPlantaActiva.extremosIngreso
const protocolosHabilitadosPlanta = plantaActiva === PLANTA_BAYONA
const puedeUsarProtocoloPlanta = puedeUsarProtocolo && protocolosHabilitadosPlanta
const puedeVerProtocolosMensualesPlanta = puedeVerProtocolosMensuales && protocolosHabilitadosPlanta
const puedeVerResumenGerencial = puedeVerProtocolosMensualesPlanta && ['admin', 'visor'].includes(perfil?.rol)
const puedeDescargarProtocolosPlanta = puedeDescargarProtocolosDiarios && protocolosHabilitadosPlanta
const puedeVerBalanceMaterialesPlanta = puedeVerBalanceMateriales && protocolosHabilitadosPlanta
const puedeVerBalanceMantencionPlanta = puedeVerBalanceMantencion && protocolosHabilitadosPlanta
const puedeVerPreciosMaterialesPlanta = puedeVerPreciosMateriales && protocolosHabilitadosPlanta
const puedeAdministrarEquivalenciasPlanta = puedeAdministrarEquivalenciasMateriales && protocolosHabilitadosPlanta
const plantaActivaRef = useRef(plantaActiva)
plantaActivaRef.current = plantaActiva

async function cargarCatalogoBodegas() {
  if (!session?.user?.id) return BODEGAS_DISPONIBLES_BASE
  const { bodegas, error } = await cargarBodegasDisponibles({ supabase })
  if (error) {
    console.error('No se pudo cargar el catálogo de bodegas', error)
    return BODEGAS_DISPONIBLES_BASE
  }
  setBodegasDisponibles(bodegas)
  if (perfil?.rol === 'admin' && !bodegas.some((bodega) => bodega.valor === bodegaSeleccionadaAdmin)) {
    setBodegaSeleccionadaAdmin(BODEGA_BAYONA)
    window.localStorage.setItem('bodega-admin-activa', BODEGA_BAYONA)
  }
  return bodegas
}

async function crearNuevaBodegaObra(nombre) {
  if (perfil?.rol !== 'admin') return false
  const { bodega, error } = await crearBodegaObra({ supabase, nombre })
  if (error || !bodega) {
    const detalle = error?.code === '23505'
      ? 'Ya existe una bodega con ese nombre.'
      : error?.code === '42P01' || String(error?.message || '').includes('bodegas_config')
        ? 'Falta instalar la configuración de bodegas en Supabase.'
        : error?.message || 'No se pudo crear la bodega.'
    mostrarNotificacion(detalle)
    return false
  }
  setBodegasDisponibles((actuales) => [...actuales.filter((item) => item.valor !== bodega.valor), bodega])
  mostrarNotificacion(`${bodega.etiqueta} creada. Ahora puedes cargarle un inventario y asignar usuarios.`)
  cambiarBodegaActivaAdmin(bodega.valor, true)
  return true
}

async function eliminarBodegaObraActual(codigo) {
  if (perfil?.rol !== 'admin') return false
  const bodega = bodegasDisponibles.find((item) => item.valor === codigo)
  if (!bodega || bodega.tipo !== 'obra') {
    mostrarNotificacion('Solo se pueden eliminar bodegas de obra.')
    return false
  }

  const { error } = await eliminarBodegaObra({ supabase, codigo })
  if (error) {
    mostrarNotificacion(error.message || 'No se pudo eliminar la bodega.')
    return false
  }

  setBodegasDisponibles((actuales) => actuales.filter((item) => item.valor !== codigo))
  mostrarNotificacion(`${bodega.etiqueta} fue eliminada del catálogo.`)
  if (codigo === bodegaActiva) cambiarBodegaActivaAdmin(BODEGA_BAYONA)
  return true
}

function cambiarBodegaActivaAdmin(nuevaBodega, permitirNueva = false) {
  if (perfil?.rol !== 'admin') return

  const codigoBodega = obtenerCodigoBodega(nuevaBodega)
  if (!permitirNueva && !bodegasDisponibles.some((bodega) => bodega.valor === codigoBodega)) return
  if (codigoBodega === bodegaActiva) return

  window.localStorage.setItem('bodega-admin-activa', codigoBodega)
  setBodegaSeleccionadaAdmin(codigoBodega)

  // Evita mostrar datos de la bodega anterior mientras se consulta la nueva.
  setArchivoInventarioBodega(null)
  setInventariosBodega([])
  setInventarioBodegaSeleccionadoId('')
  setAlertasBodega([])
  setPedidosBodegaHoy([])
  setDevolucionesBodegaHoy([])
  setHistorialValesBodega([])
  setRecepcionesBodega([])
  setDespachosBodega([])
  setHistorialCorreccionesInventario([])
  setCodigosBarraBodega([])
  setSolicitudMaterialBodegaInicial(null)
  setSeccionBodegaInicial(null)
}

function cambiarPlantaActivaAdmin(nuevaPlanta) {
  if (perfil?.rol !== 'admin') return

  const codigoPlanta = obtenerCodigoPlanta(nuevaPlanta)
  if (!PLANTAS_DISPONIBLES.some((planta) => planta.valor === codigoPlanta)) return
  if (codigoPlanta === plantaActiva) return

  cerrarVentanasEmergentes()
  window.localStorage.setItem('planta-admin-activa', codigoPlanta)
  setPlantaSeleccionadaAdmin(codigoPlanta)
  setDatos([])
  setHistorial([])
  setModuloEnDrag(null)
  setSolicitantesPendientes({})
  setAvisoPruebaElectrica(null)
  setLineaReintegrar(obtenerConfiguracionPlanta(codigoPlanta).lineas[0])
}
const puedeDejarObservacionAlerta = puedeVerMenuModulo && esEstadoConObservacionAlerta(moduloSeleccionado?.estado)
const normalizarProyectoFiltro = (proyecto) => String(proyecto || '')
  .replace(/\s*\([^)]*\)\s*$/g, '')
  .replace(/\s+/g, ' ')
  .trim()
const proyectosEnLinea = [...new Set(
  datos
    .filter((modulo) => modulo.serie && normalizarProyectoFiltro(modulo.proyecto))
    .map((modulo) => normalizarProyectoFiltro(modulo.proyecto))
)]
  .sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }))
const proyectosFiltroActivos = proyectosFiltrados.filter((proyecto) => proyectosEnLinea.includes(proyecto))
const datosFiltradosPorProyecto = proyectosFiltroActivos.length
  ? datos.filter((modulo) => !modulo.serie || proyectosFiltroActivos.includes(normalizarProyectoFiltro(modulo.proyecto)))
  : datos
const llamadosPendientes = datos.filter(
  (modulo) => modulo.serie && esSolicitudPruebaActiva(modulo.solicitud_prueba)
)
const avisosBodega = puedeRecibirAvisosBodega ? alertasBodega : []
const totalAvisosPendientes = (recibeAvisosPrueba ? llamadosPendientes.length : 0) + avisosBodega.length
const ingresosProtocolosMensuales = protocolosMensuales.reduce(
  (total, registro) => total + Number(registro.valorTotal || 0),
  0
)
const busquedaProtocoloNormalizada = normalizarTexto(busquedaProtocolosMensuales)
const protocolosMensualesFiltrados = protocolosMensuales.filter((registro) => {
  const idOtLimpio = String(registro.idOt || '').trim()
  const idOtPendiente = !idOtLimpio || idOtLimpio === '-' || separarIdsOt(idOtLimpio).filter(Boolean).length === 0
  const tieneAlertaMensual = Boolean(String(registro.notaAlertaMensual || '').trim())
  if (mostrarSoloIdOtPendiente && !idOtPendiente) return false
  if (mostrarSoloConAlertaMensual && !tieneAlertaMensual) return false
  if (!busquedaProtocoloNormalizada) return true
  return [registro.serie, registro.idOt, registro.proyecto].some((valor) =>
    normalizarTexto(valor).includes(busquedaProtocoloNormalizada)
  )
})
const conteoClavesProtocolos = protocolosMensuales.reduce((conteo, registro) => {
  if (registro.esGarantia) return conteo
  const clave = claveProtocoloUnico(registro.serie, registro.fecha_prueba_electrica)
  if (!clave) return conteo
  conteo[clave] = (conteo[clave] || 0) + 1
  return conteo
}, {})
const catalogoMaterialesGuardadoActivos = catalogoMaterialesGuardado.filter((item) => item.activo !== false)
const primerPrecioDisponible = (...valores) => {
  const valoresNormalizados = valores.map((valor) => normalizarPrecioMaterial(valor))
  return valoresNormalizados.find((valor) => Number(valor) > 0) ?? 0
}
const materialPrecioEliminado = (itemBase) => catalogoMaterialesGuardado.some((itemGuardado) => (
  itemGuardado.activo === false &&
  (
    (itemGuardado.idArt && itemBase.idArt && String(itemGuardado.idArt) === String(itemBase.idArt)) ||
    normalizarTextoComparacion(itemGuardado.materialOriginal || itemGuardado.material) === normalizarTextoComparacion(itemBase.material)
  )
))
const catalogoPreciosBaseYGuardado = [
  ...catalogoPreciosProtocolo
    .filter((itemBase) => !materialPrecioEliminado(itemBase))
    .map((itemBase) => {
    const itemGuardadoPorId = catalogoMaterialesGuardadoActivos.find((item) => (
      item.idArt && itemBase.idArt && String(item.idArt) === String(itemBase.idArt)
    ))
    const itemGuardadoPorNombre = catalogoMaterialesGuardadoActivos.find((item) => (
      !item.idArt &&
      normalizarTextoComparacion(item.materialOriginal || item.material) === normalizarTextoComparacion(itemBase.material)
    ))
    const itemGuardado = itemGuardadoPorId || itemGuardadoPorNombre
    return itemGuardado
      ? {
          ...itemBase,
          materialOriginal: itemGuardado.materialOriginal || itemBase.material,
          idArtInterno: itemGuardado.idArtInterno || itemBase.idArtInterno || '',
          material: itemGuardado.material || itemBase.material,
          seccion: seccionCatalogoPrecios(itemGuardado),
          codigoBodega: itemGuardado.codigoBodega || itemBase.codigoBodega || '',
          precio: primerPrecioDisponible(itemGuardado.precio, itemBase.precio),
          precioCompra: primerPrecioDisponible(itemGuardado.precioCompra, itemBase.precioCompra),
        }
      : itemBase
  }),
  ...catalogoMaterialesGuardadoActivos.filter((itemGuardado) => {
    const existePorId = itemGuardado.idArt && catalogoPreciosProtocolo.some(
      (itemBase) => itemBase.idArt && String(itemBase.idArt) === String(itemGuardado.idArt)
    )
    if (existePorId) return false
    return !catalogoPreciosProtocolo.some(
      (itemBase) => normalizarTextoComparacion(itemBase.material) === normalizarTextoComparacion(itemGuardado.material)
    )
  }),
]
const catalogoPreciosParaBalance = catalogoPreciosBaseYGuardado.map((item) => ({
  ...item,
  codigoBodega: codigosBodegaMateriales[item.material] ?? codigosBodegaMateriales[item.materialOriginal] ?? item.codigoBodega ?? '',
  precio: primerPrecioDisponible(preciosMateriales[item.material], preciosMateriales[item.materialOriginal], item.precio),
  precioCompra: primerPrecioDisponible(
    preciosCompraMateriales[item.material],
    preciosCompraMateriales[item.materialOriginal],
    item.precioCompra
  ),
}))
const balanceMateriales = compilarBalanceMateriales(protocolosBalanceMateriales, valesBalanceMateriales, {
  configMateriales: configBalanceMateriales,
  catalogoPreciosProtocolo: catalogoPreciosParaBalance,
  equivalenciasPrecioProtocolo,
  equivalenciasValeBodega,
  equivalenciasMateriales,
  normalizarTextoComparacion,
})
const trazabilidadMaterialesSolicitante = compilarTrazabilidadMaterialesPorSolicitante({
  registros: protocolosBalanceMateriales,
  vales: valesBalanceMateriales,
  catalogoPrecios: catalogoPreciosParaBalance,
  equivalenciasMateriales,
  normalizarTextoComparacion,
})
const catalogoPreciosMaterialesBaseCompleto = construirCatalogoPreciosMaterialesCompleto({
  catalogoBase: catalogoPreciosBaseYGuardado,
  balanceMateriales,
  configMateriales: configBalanceMateriales,
  equivalenciasPrecioProtocolo,
  normalizarPrecioMaterial,
})
const catalogoPreciosMaterialesCompleto = asignarIdsInternosMateriales(catalogoPreciosMaterialesBaseCompleto)
const seccionesCatalogoPreciosCompleto = [
  ...new Set(catalogoPreciosMaterialesCompleto.map((item) => item.seccion)),
]
const inventarioBodegaActivo = inventariosBodega.find((item) => item.id === inventarioBodegaSeleccionadoId)
  || inventariosBodega[0]
const opcionesMaterialesInventarioActivo = (inventarioBodegaActivo?.items || [])
  .map((item) => String(item.descripcion || item.codigo || '').trim())
  .filter(Boolean)
const opcionesMaterialesBalance = [...new Set(catalogoPreciosMaterialesCompleto
  .filter((item) => item.activo !== false)
  .map((item) => item.material)
  .filter(Boolean)
  .concat(
    variantesCableBodega.flatMap((grupo) => grupo.nombres),
    opcionesMaterialesInventarioActivo
  ))]
  .sort((a, b) => a.localeCompare(b, 'es', {
    numeric: true,
    sensitivity: 'base',
  }))
const materialesModuloSeleccionado = formulariosElectricos[moduloSeleccionado?.id] || {}
const resumenMateriales = Object.entries(materialesModuloSeleccionado)
  .map(([material, valor]) => {
    const cantidades = valor && typeof valor === 'object'
      ? valor
      : { nuevo: valor ?? '', reutilizado: '' }

    return [material, cantidades.nuevo || 0, cantidades.reutilizado || 0]
  })
  .filter(([, nuevo, reutilizado]) => Number(nuevo) > 0 || Number(reutilizado) > 0)

useEffect(() => {
  if (!notificacion) return

  const duracion = Number(notificacion.duracion || 3000)
  if (duracion <= 0) return undefined
  const timer = window.setTimeout(() => setNotificacion(null), duracion)

  return () => window.clearTimeout(timer)
}, [notificacion])

useEffect(() => {
  if (!avisoPruebaElectrica) return

  const timer = window.setTimeout(() => setAvisoPruebaElectrica(null), 6000)
  return () => window.clearTimeout(timer)
}, [avisoPruebaElectrica])

function mostrarNotificacion(mensaje, opciones = {}) {
  setNotificacion({
    mensaje: String(mensaje || ''),
    tipo: opciones.tipo || 'info',
    duracion: Number(opciones.duracion || 3000),
  })
}

async function alternarNotificacionesPush() {
  if (!session?.user?.id || configurandoNotificacionesPush) return
  setConfigurandoNotificacionesPush(true)

  const resultado = estadoNotificacionesPush === 'activa'
    ? await desactivarNotificacionesPush({ supabase })
    : await activarNotificacionesPush({ supabase, usuarioId: session.user.id })

  setConfigurandoNotificacionesPush(false)
  setEstadoNotificacionesPush(resultado.estado)

  if (resultado.error) {
    const faltaSql = String(resultado.error.message || '').includes('registrar_suscripcion_push')
    mostrarNotificacion(
      faltaSql
        ? 'Falta instalar las notificaciones en Supabase. Ejecuta supabase_notificaciones_push.sql.'
        : resultado.error.message,
      { tipo: 'error', duracion: 6000 }
    )
    return
  }

  mostrarNotificacion(
    resultado.estado === 'activa'
      ? 'Notificaciones activadas en este teléfono'
      : 'Notificaciones desactivadas en este teléfono'
  )
}

function fechaActualLocalInput() {
  const fecha = new Date()
  const zonaLocal = new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60000)
  return zonaLocal.toISOString().slice(0, 10)
}

function fechaLocalDiasAtras(dias = 0) {
  const fecha = new Date()
  fecha.setDate(fecha.getDate() - Number(dias || 0))
  const zonaLocal = new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60000)
  return zonaLocal.toISOString().slice(0, 10)
}

async function recalcularResumenOperacionalPorFecha(fecha) {
  const periodo = String(fecha || fechaActualLocalInput()).slice(0, 7).replace('-', '/')
  if (!/^\d{4}\/\d{2}$/.test(periodo)) return

  try {
    const { error } = await supabase.rpc('recalcular_resumen_operacional_mensual', {
      p_periodo: periodo,
    })
    if (error) {
      console.warn(`No se pudo actualizar el resumen operacional de ${periodo}.`, error)
    }
  } catch (error) {
    console.warn(`No se pudo actualizar el resumen operacional de ${periodo}.`, error)
  }
}

function nombreTipoAccion(tipo) {
  return nombreTipoAccionModulo(tipo)
}

async function cargarAccionesDia() {
  if (perfil?.rol !== 'admin') return

  setCargandoAccionesDia(true)
  const { data, error } = await cargarRegistroAccionesDia()
  setCargandoAccionesDia(false)

  if (error) {
    console.error(error)
    mostrarNotificacion('No se pudo cargar el registro de acciones. Revisa si existe la tabla en Supabase.')
    return
  }

  setAccionesDia(data || [])
}

async function registrarAccionModulo({ tipo, modulo = {}, datosAntes = null, datosDespues = null, descripcion = '' }) {
  const { error } = await registrarRegistroAccionModulo({
    tipo,
    descripcion,
    modulo,
    datosAntes,
    datosDespues,
    usuarioId: session?.user?.id || null,
    usuarioNombre: perfil?.nombre || perfil?.email || session?.user?.email || perfil?.rol || '',
  })

  if (error) {
    console.error(error)
    if (!error.message?.includes('registro_acciones_modulos')) {
      mostrarNotificacion('La acción se realizó, pero no se pudo guardar en el registro: ' + error.message)
    }
  }
}

async function marcarAccionDeshecha(accion) {
  const { error } = await marcarRegistroAccionDeshecha(
    accion.id,
    perfil?.nombre || session?.user?.email || ''
  )

  if (error) {
    mostrarNotificacion('La acción se deshizo, pero no se pudo marcar en el registro: ' + error.message)
    return
  }

  await cargarAccionesDia()
}

async function deshacerAccionModulo(accion) {
  if (perfil?.rol !== 'admin' || !accion || accion.deshecho) return

  const confirmado = window.confirm(`¿Deshacer ${nombreTipoAccion(accion.tipo).toLowerCase()} de la serie ${accion.serie || ''}?`)
  if (!confirmado) return

  const resultado = await deshacerAccionModuloSupabase({
    supabase,
    accion,
  })

  if (!resultado.ok) {
    mostrarNotificacion(resultado.mensaje || 'No se pudo deshacer la acción')
    return
  }

  await marcarAccionDeshecha(accion)
  await cargarTablero()
  await cargarHistorial()
  mostrarNotificacion('Acción deshecha correctamente')
}

function detenerAutoScrollArrastre() {
  if (autoScrollArrastreRef.current) {
    window.cancelAnimationFrame(autoScrollArrastreRef.current)
    autoScrollArrastreRef.current = null
  }
}

function autoScrollLineaDuranteArrastre(contenedor, posicionX) {
  if (!contenedor) return

  const rect = contenedor.getBoundingClientRect()
  const margenActivo = 90
  const velocidadMaxima = 22
  let velocidad = 0

  if (posicionX < rect.left + margenActivo) {
    const intensidad = (rect.left + margenActivo - posicionX) / margenActivo
    velocidad = -Math.ceil(intensidad * velocidadMaxima)
  } else if (posicionX > rect.right - margenActivo) {
    const intensidad = (posicionX - (rect.right - margenActivo)) / margenActivo
    velocidad = Math.ceil(intensidad * velocidadMaxima)
  }

  detenerAutoScrollArrastre()

  if (!velocidad) return

  const desplazar = () => {
    contenedor.scrollLeft += velocidad
    autoScrollArrastreRef.current = window.requestAnimationFrame(desplazar)
  }

  autoScrollArrastreRef.current = window.requestAnimationFrame(desplazar)
}

useEffect(() => {
  return () => detenerAutoScrollArrastre()
}, [])

function cerrarPanelesFlotantes() {
  ejecutarSetters([
    setMostrarLlamadosPendientes,
    setMostrarRegistroAcciones,
    setMostrarTodasAccionesDia,
    setMostrarMenuAcciones,
    setMostrarMenuModulo,
    setMostrarFiltroProyectos,
  ])
}

function cerrarPanelesYModulo() {
  limpiarBusquedaSerie()
  cerrarVentanasEmergentes()
}

function hayMaterialesPendientes(moduloId = moduloSeleccionado?.id) {
  return hayCambiosPendientesPorId(materialesEditados, moduloId)
}

function cerrarEditorMateriales({ forzar = false } = {}) {
  if (!forzar && hayMaterialesPendientes()) {
    const confirmar = window.confirm('Hay cambios de materiales sin guardar. ¿Cerrar de todas formas?')
    if (!confirmar) return
  }
  if (moduloSeleccionado?.id) {
    setMaterialesEditados((actuales) => eliminarEntradaPorId(actuales, moduloSeleccionado.id))
  }
  setMostrarEditorMateriales(false)
}

function limpiarBusquedaSerie() {
  setSerieBusqueda('')
  setResultadoBusqueda([])
  setBusquedaRealizada(false)
  setBuscandoSerie(false)
  setErrorBusquedaSerie('')
}

function cerrarVentanasEmergentes({ conservarModulo = false, conservarListadoProtocolos = false, forzarCerrarMateriales = false } = {}) {
  cerrarPanelesFlotantes()
  setInventarioParaExportar(null)
  if (!conservarListadoProtocolos) setMostrarProtocolosMensuales(false)
  const bloqueoCierreMateriales = mostrarEditorMateriales && hayMaterialesPendientes() && !forzarCerrarMateriales
  setMostrarResumenMateriales(false)
  setMostrarMaterialSolicitadoSerie(false)
  setMostrarSolicitadoVsCobrado(false)
  if (bloqueoCierreMateriales) {
    mostrarNotificacion('Hay materiales sin guardar. Guarda o cierra el editor antes de tocar el tablero.')
  } else {
    setMostrarEditorMateriales(false)
  }
  ejecutarSetters([
    setMostrarProtocoloEntrega,
    setProtocoloSoloLecturaBusqueda,
    setProtocoloDesdeHistorial,
    setProtocoloManualMensual,
    setMostrarNuevoModulo,
    setCreandoModulo,
    setMostrarReintegrar,
    setMostrarDescargaProtocolos,
    setMostrarPreciosMateriales,
    setMostrarUsuariosBodega,
    setMostrarAuditoria,
    setMostrarEquivalenciasMateriales,
    setMostrarBalanceMateriales,
    setMostrarBalanceMantencion,
    setMostrarValesBodega,
    setMostrarBodega,
    setMostrarProyeccionMateriales,
    setMostrarResumenGerencial,
    setMostrarHorasHombre,
  ])
  setPrecioMaterialEnEdicion(null)
  setDetalleCobroSeleccionado(null)

  if (!conservarModulo && !bloqueoCierreMateriales) {
    limpiarEstadosModal()
  }
}

useEffect(() => {
  supabase.auth.getSession().then(({ data }) => {
    setSession(data.session)
  })

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(
    (_event, session) => {
      setSession(session)
    }
  )
  return () => subscription.unsubscribe()
}, [])

useEffect(() => {
  if (session) {
    cargarPerfil()
  }
}, [session])

useEffect(() => {
  if (!session?.user?.id || !perfil?.id) return
  cargarCatalogoBodegas()
}, [session?.user?.id, perfil?.id])

useEffect(() => {
  if (!session?.user?.id) return
  consultarEstadoNotificacionesPush().then(setEstadoNotificacionesPush)
}, [session?.user?.id])

useEffect(() => {
  if (!perfil?.id) return
  const temporizador = window.setTimeout(() => {
    const url = new URL(window.location.href)
    const destinoPush = url.searchParams.get('push')
    if (!destinoPush) return

    if (destinoPush === 'traspaso' && puedeVerBodega) {
      abrirBodega({ alertaId: url.searchParams.get('traspaso') || '' })
    } else if (destinoPush === 'material' && puedeVerBodega) {
      abrirBodega()
    } else if (destinoPush === 'prueba' || destinoPush === 'avisos') {
      setMostrarLlamadosPendientes(true)
    }

    url.searchParams.delete('push')
    url.searchParams.delete('traspaso')
    window.history.replaceState({}, document.title, `${url.pathname}${url.search}${url.hash}`)
  }, 0)

  return () => window.clearTimeout(temporizador)
  // El destino se procesa una sola vez al terminar de cargar el perfil.
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [perfil?.id])

useEffect(() => {
  cargarTablero()
  cargarHistorial()
}, [plantaActiva])

useEffect(() => {
  const intervalo = setInterval(() => {
    cargarTablero()
  }, 30000)

  return () => clearInterval(intervalo)
}, [plantaActiva])

useEffect(() => {
  const canalModulos = supabase
    .channel('cambios-modulos-tablero')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'modulos' },
      (cambio) => {
        const moduloActualizado = cambio.new?.id ? cambio.new : cambio.old
        if (obtenerCodigoPlanta(moduloActualizado?.planta || PLANTA_BAYONA) !== plantaActiva) return

        if (
          recibeAvisosPrueba &&
          esSolicitudPruebaActiva(moduloActualizado?.solicitud_prueba) &&
          !solicitudesPendientesRef.current.has(moduloActualizado.id)
        ) {
          setAvisoPruebaElectrica({
            linea: moduloActualizado.linea,
            id: moduloActualizado.id,
          })
        }

        if (esSolicitudPruebaActiva(moduloActualizado?.solicitud_prueba)) {
          solicitudesPendientesRef.current.add(moduloActualizado.id)
        } else if (moduloActualizado?.id) {
          solicitudesPendientesRef.current.delete(moduloActualizado.id)
        }

        cargarTablero()
      }
    )
    .subscribe()

  return () => {
    supabase.removeChannel(canalModulos)
  }
}, [perfil?.rol, recibeAvisosPrueba, plantaActiva])

useEffect(() => {
  if (!recibeAvisosPrueba) return

  const modulosPendientes = datos.filter(
    (modulo) => modulo.id && esSolicitudPruebaActiva(modulo.solicitud_prueba)
  )

  if (modulosPendientes.length === 0) {
    return
  }

  async function cargarSolicitantesPendientes() {
    const idsModulos = modulosPendientes.map((modulo) => modulo.id)
    const { data, error } = await cargarSolicitantesPruebaPendiente({
      supabase,
      idsModulos,
    })

    if (error) {
      console.error(error)
      return
    }

    setSolicitantesPendientes(data || {})
  }

  cargarSolicitantesPendientes()
}, [datos, recibeAvisosPrueba])

useEffect(() => {
  const debeCargarBodega = esRolBodega || mostrarBodega || puedeRecibirAvisosBodega
  if (!puedeVerBodega || !debeCargarBodega) return

  if (esRolBodega) setMostrarBodega(true)
  cargarInventariosBodega()
  cargarAlertasBodega()
  if (esRolBodega || mostrarBodega) {
    cargarRecepcionesBodega()
    cargarDespachosBodega()
    cargarCodigosBarraBodega()
    if (mostrarHistorialValesBodega) cargarHistorialValesBodega(fechaHistorialValesBodega)
  }

  const actualizarBodegaVisible = () => {
    if (document.visibilityState === 'hidden') return
    cargarAlertasBodega()
    if (esRolBodega || mostrarBodega) {
      cargarRecepcionesBodega()
      cargarDespachosBodega()
    }
  }

  const intervalo = setInterval(actualizarBodegaVisible, 15000)
  const actualizarAlVolver = () => {
    if (document.visibilityState === 'visible') actualizarBodegaVisible()
  }

  window.addEventListener('focus', actualizarBodegaVisible)
  document.addEventListener('visibilitychange', actualizarAlVolver)

  return () => {
    clearInterval(intervalo)
    window.removeEventListener('focus', actualizarBodegaVisible)
    document.removeEventListener('visibilitychange', actualizarAlVolver)
  }
}, [esRolBodega, puedeVerBodega, mostrarBodega, puedeRecibirAvisosBodega, bodegaActiva])

useEffect(() => {
  const debeEscucharPedidos = puedeVerBodega && (esRolBodega || mostrarBodega || puedeRecibirAvisosBodega)
  if (!debeEscucharPedidos || !bodegaActiva) return

  let temporizador = null
  let segundaComprobacion = null

  const actualizarPedidos = () => {
    window.clearTimeout(temporizador)
    window.clearTimeout(segundaComprobacion)
    temporizador = window.setTimeout(() => {
      cargarAlertasBodega()
      if (mostrarHistorialValesBodega) cargarHistorialValesBodega(fechaHistorialValesBodega)
    }, 250)

    // La cabecera del pedido puede llegar unas décimas antes que sus materiales.
    segundaComprobacion = window.setTimeout(() => {
      cargarAlertasBodega()
    }, 1200)
  }

  const canalPedidosBodega = supabase
    .channel(`pedidos-bodega-${bodegaActiva}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'vales_bodega',
        filter: `bodega=eq.${bodegaActiva}`,
      },
      actualizarPedidos
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'vales_bodega_items' },
      actualizarPedidos
    )
    .subscribe()

  return () => {
    window.clearTimeout(temporizador)
    window.clearTimeout(segundaComprobacion)
    supabase.removeChannel(canalPedidosBodega)
  }
}, [
  esRolBodega,
  puedeVerBodega,
  mostrarBodega,
  puedeRecibirAvisosBodega,
  bodegaActiva,
  mostrarHistorialValesBodega,
  fechaHistorialValesBodega,
])

if (!session) {
  return <Login supabase={supabase} />
}

async function cargarPerfil() {
  const usuario = session?.user

  if (!usuario) return

  const { data, error } = await cargarPerfilUsuario({
    supabase,
    usuarioId: usuario.id,
  })

  if (error) {
    console.error(error)
    return
  }

  setPerfil(data)
}
  
  async function cargarTablero() {
    const plantaConsultada = plantaActiva
    const { data: mergedData, error } = await cargarDatosTablero({
      supabase,
      esSolicitudPruebaActiva,
      planta: plantaConsultada,
    })

    if (error) {
      console.error(error)
      return
    }
    if (plantaActivaRef.current !== plantaConsultada) return

    solicitudesPendientesRef.current = new Set(
      mergedData
        .filter((modulo) => esSolicitudPruebaActiva(modulo.solicitud_prueba))
        .map((modulo) => modulo.id)
    )

    setDatos(mergedData)
  }

  async function cargarHistorial() {
  try {
    const plantaConsultada = plantaActiva
    const data = await obtenerHistorial(plantaConsultada)
    if (plantaActivaRef.current !== plantaConsultada) return
    setHistorial(data || [])
  } catch (error) {
    console.error(error)
  }
  }

  async function guardarCorreccionHorasHombre(registro, horas, motivo) {
    if (perfil?.rol !== 'admin' || !registro?.id) return false
    const clave = `${registro.origen_hh}-${registro.id}`
    setGuardandoCorreccionHorasHombre(clave)
    const { error } = await corregirHorasHombreModulo({
      supabase,
      origen: registro.origen_hh,
      id: registro.id,
      horas,
      motivo,
    })
    setGuardandoCorreccionHorasHombre(null)

    if (error) {
      mostrarNotificacion(
        error.code === 'PGRST202'
          ? 'Falta instalar la corrección de H/H en Supabase. Ejecuta el archivo supabase_horas_hombre_modulos.sql.'
          : `No se pudo guardar la corrección de H/H: ${error.message}`
      )
      return false
    }

    await Promise.all([cargarTablero(), cargarHistorial()])
    mostrarNotificacion(horas === null ? 'Se restableció el cálculo automático de H/H' : 'Corrección de H/H guardada')
    return true
  }

async function buscarSerie() {
  const serie = serieBusqueda.trim()

  if (!serie) {
    setResultadoBusqueda([])
    setBusquedaRealizada(false)
    setErrorBusquedaSerie('Ingresa una serie para buscar.')
    return
  }

  setBuscandoSerie(true)
  setErrorBusquedaSerie('')

  try {
    const { data, error } = await buscarRegistrosPorSerie({
      supabase,
      serie,
    })

    if (error) {
      setResultadoBusqueda([])
      setBusquedaRealizada(true)
      setErrorBusquedaSerie(`No se pudo realizar la búsqueda: ${error.message}`)
      return
    }

    setResultadoBusqueda(data || [])
    setBusquedaRealizada(true)
  } finally {
    setBuscandoSerie(false)
    window.setTimeout(() => {
      resultadosBusquedaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 100)
  }
}

function exportarHistorialExcelHandler() {
  exportarHistorialExcel(historial, fechaDesde, fechaHasta)
}

async function crearModulo() {
  if (creandoModulo) return

  if (!puedeAgregarModulos) {
    mostrarNotificacion('No tienes permisos para agregar módulos')
    setMostrarNuevoModulo(false)
    return
  }

  if (
    !serieNueva.trim() ||
    !tipoNuevo.trim() ||
    !proyectoNuevo.trim()
  ) {
    mostrarNotificacion('Debe completar serie, tipo y proyecto')
    return
  }

  setCreandoModulo(true)

  const serieIngreso = serieNueva.trim()
  const tipoIngreso = tipoNuevo.trim()
  const proyectoIngreso = proyectoNuevo.trim()
  const responsableIngreso = responsableNuevo.trim()
  const {
    data: moduloExistente,
    error: errorModuloExistente,
  } = await buscarModuloActivoPorSerie({
    supabase,
    serie: serieIngreso,
  })

  if (errorModuloExistente) {
    mostrarNotificacion('No se pudo comprobar si el módulo ya existe: ' + errorModuloExistente.message)
    setCreandoModulo(false)
    return
  }

  if (moduloExistente) {
    const plantaExistente = moduloExistente.planta
      ? ` de ${obtenerNombrePlanta(moduloExistente.planta)}`
      : ''
    mostrarNotificacion(
      `Este módulo ya existe en la línea ${etiquetaLinea(moduloExistente.linea)}${plantaExistente}`
    )
    setCreandoModulo(false)
    return
  }

  const {
    data: pruebaAnteriorGarantia,
    error: errorValidacionGarantia,
  } = await buscarPruebaRecienteGarantiaPorSerie({
    supabase,
    serie: serieIngreso,
  })

  if (errorValidacionGarantia) {
    mostrarNotificacion('No se pudo validar la garantía del módulo: ' + errorValidacionGarantia.message)
    setCreandoModulo(false)
    return
  }

  let lineaIngreso = posicionSeleccionada.linea
  let posicionIngreso = posicionSeleccionada.posicion

  if (posicionSeleccionada.extremo) {
    try {
      posicionIngreso = await prepararLineaParaIngresoModulo({
        supabase,
        linea: posicionSeleccionada.linea,
        extremo: posicionSeleccionada.extremo,
        planta: plantaActiva,
        limiteModulos: limiteModulosLineaActivo,
      })
    } catch (error) {
      mostrarNotificacion(error.message)
      await cargarTablero()
      setCreandoModulo(false)
      return
    }
  }

  const fechaPruebaAnterior = pruebaAnteriorGarantia?.fechaPruebaAnterior || null
  const moduloEnGarantia = Boolean(fechaPruebaAnterior)
  const estadoInicial = moduloEnGarantia ? 'En garantía' : 'Sin iniciar'
  const fechaIngresoGarantia = moduloEnGarantia ? new Date().toISOString() : null
  const protocoloGarantia = moduloEnGarantia && protocolosHabilitadosPlanta
    ? agregarNotaGarantiaProtocolo({
        fecha: fechaParaInput(fechaIngresoGarantia),
        serie: serieIngreso,
        tipo: tipoIngreso,
        proyecto: proyectoIngreso,
        linea: lineaIngreso,
        responsable: responsableIngreso,
        estado: estadoInicial,
      }, fechaPruebaAnterior)
    : null

  const { data: moduloCreado, error } = await crearModuloActivo({
    supabase,
    serie: serieIngreso,
    tipo: tipoIngreso,
    proyecto: proyectoIngreso,
    responsable: responsableIngreso,
    linea: lineaIngreso,
    posicion: posicionIngreso,
    planta: plantaActiva,
    estado: estadoInicial,
    fechaPruebaElectrica: fechaIngresoGarantia,
    protocoloEntrega: protocoloGarantia,
  })

  if (error) {
    const serieDuplicada = error.code === '23505'
      || String(error.message || '').includes('modulos_serie_unica')

    if (serieDuplicada) {
      const { data: existente } = await buscarModuloActivoPorSerie({
        supabase,
        serie: serieIngreso,
      })
      const plantaExistente = existente?.planta
        ? ` de ${obtenerNombrePlanta(existente.planta)}`
        : ''
      mostrarNotificacion(
        existente
          ? `Este módulo ya existe en la línea ${etiquetaLinea(existente.linea)}${plantaExistente}`
          : 'Este módulo ya existe en una línea de la planta'
      )
    } else {
      mostrarNotificacion('No se pudo crear el módulo: ' + error.message)
    }
    setCreandoModulo(false)
    return
  }

  await cargarTablero()

  await registrarAccionModulo({
    tipo: 'ingreso',
    modulo: moduloCreado || { serie: serieIngreso, linea: lineaIngreso },
    datosAntes: null,
    datosDespues: moduloCreado,
    descripcion: moduloEnGarantia
      ? `Ingresó módulo en garantía en línea ${etiquetaLinea(lineaIngreso)}; prueba anterior ${formatearFecha(fechaPruebaAnterior)}`
      : `Ingresó módulo en línea ${etiquetaLinea(lineaIngreso)}`,
  })

  setMostrarNuevoModulo(false)
  setCreandoModulo(false)

  mostrarNotificacion(
    moduloEnGarantia
      ? `Módulo creado en garantía. Prueba anterior: ${formatearFecha(fechaPruebaAnterior)}`
      : 'Módulo creado correctamente'
  )
}

function abrirIngresoModuloEnExtremo(linea, extremo) {
  if (!puedeAgregarModulos) return
  if (!extremosIngresoPlantaActiva.includes(extremo)) return
  cerrarVentanasEmergentes()

  const cantidadModulos = datos.filter((x) => Number(x.linea) === Number(linea) && x.serie).length
  if (Number.isFinite(limiteModulosLineaActivo) && cantidadModulos >= limiteModulosLineaActivo) {
    mostrarNotificacion(`La línea ${etiquetaLinea(linea)} ya está completa`)
    return
  }

  setPosicionSeleccionada({
    linea,
    posicion: extremo === 'inicio' ? 1 : cantidadModulos + 1,
    extremo,
  })
  setMostrarNuevoModulo(true)
}

function abrirReintegrarModulo() {
  cerrarVentanasEmergentes()
  setMostrarReintegrar(true)
  setSerieReintegrar('')
  setHistorialSeleccionadoReintegrar(null)
  setLineaReintegrar(lineasPlantaActiva[0])
  setExtremoReintegrar(extremosIngresoPlantaActiva[0])
}

function seleccionarHistorialParaReintegrar(item) {
  setHistorialSeleccionadoReintegrar(item)
  setSerieReintegrar(item?.serie || '')
}

function descargarProtocolosDiarios() {
  if (!puedeDescargarProtocolosPlanta) return
  cerrarVentanasEmergentes()
  setFechaProtocolosDiarios(new Date().toISOString().slice(0, 10))
  setMostrarDescargaProtocolos(true)
}

async function cargarPreciosMateriales(catalogo = catalogoPreciosMaterialesCompleto, { forzar = false } = {}) {
  const claveCache = `materiales-v2:${session?.user?.id || 'sin-usuario'}`
  const firmaCatalogo = catalogo.map((item) => [
    item.idArt || item.idArtInterno || '',
    item.material || '',
    item.activo === false ? '0' : '1',
  ].join(':')).join('|')
  if (!forzar) {
    const cache = leerCacheDatos(claveCache, 5 * 60 * 1000)
    if (cache?.catalogo && cache?.precios && cache.firmaCatalogo === firmaCatalogo) {
      setCatalogoMaterialesGuardado(cache.catalogoGuardado || [])
      setPreciosMateriales(cache.precios)
      setPreciosCompraMateriales(cache.preciosCompra || {})
      setCodigosBodegaMateriales(cache.codigosBodega || {})
      return cache
    }
  }

  setCargandoPreciosMateriales(true)
  const { catalogo: catalogoGuardado, error: errorCatalogoGuardado } = await cargarCatalogoMaterialesGuardado({
    supabase,
  })
  if (!errorCatalogoGuardado) {
    setCatalogoMaterialesGuardado(catalogoGuardado)
  }
  const catalogoGuardadoActivo = (catalogoGuardado || []).filter((item) => item.activo !== false)
  const catalogoConGuardado = [
    ...catalogo.map((itemBase) => {
      const itemGuardadoPorId = catalogoGuardadoActivo.find((item) => (
        item.idArt && itemBase.idArt && String(item.idArt) === String(itemBase.idArt)
      ))
      const itemGuardadoPorNombre = catalogoGuardadoActivo.find((item) => (
        normalizarTextoComparacion(item.material) === normalizarTextoComparacion(itemBase.material)
      ))
      const itemGuardado = itemGuardadoPorId || itemGuardadoPorNombre
      return itemGuardado
        ? {
            ...itemBase,
            materialOriginal: itemGuardado.materialOriginal || itemBase.material,
            idArtInterno: itemGuardado.idArtInterno || itemBase.idArtInterno || '',
            material: itemGuardado.material || itemBase.material,
            seccion: itemGuardado.seccion || itemBase.seccion,
            codigoBodega: itemGuardado.codigoBodega || itemBase.codigoBodega || '',
            precio: primerPrecioDisponible(itemGuardado.precio, itemBase.precio),
            precioCompra: primerPrecioDisponible(itemGuardado.precioCompra, itemBase.precioCompra),
          }
        : itemBase
    }),
    ...catalogoGuardadoActivo.filter((itemGuardado) => !catalogo.some((itemBase) => (
      (itemGuardado.idArt && itemBase.idArt && String(itemGuardado.idArt) === String(itemBase.idArt)) ||
      normalizarTextoComparacion(itemGuardado.material) === normalizarTextoComparacion(itemBase.material)
    ))),
  ]

  const { precios, preciosCompra, codigosBodega, error } = await cargarPreciosMaterialesSupabase({
    supabase,
    catalogo: catalogoConGuardado,
  })
  setCargandoPreciosMateriales(false)

  if (error) {
    mostrarNotificacion('No se pudieron cargar los precios: ' + error.message)
    setPreciosMateriales(precios)
    setPreciosCompraMateriales(preciosCompra || {})
    setCodigosBodegaMateriales(codigosBodega || {})
    return { precios, preciosCompra: preciosCompra || {}, codigosBodega: codigosBodega || {}, catalogo: catalogoConGuardado }
  }

  setPreciosMateriales(precios)
  setPreciosCompraMateriales(preciosCompra || {})
  setCodigosBodegaMateriales(codigosBodega || {})
  const resultado = {
    precios,
    preciosCompra: preciosCompra || {},
    codigosBodega: codigosBodega || {},
    catalogo: catalogoConGuardado,
    catalogoGuardado: catalogoGuardado || [],
    firmaCatalogo,
  }
  guardarCacheDatos(claveCache, resultado)
  return resultado
}

async function abrirPreciosMateriales() {
  if (!puedeVerPreciosMaterialesPlanta) return
  const debeAbrir = !mostrarPreciosMateriales
  cerrarVentanasEmergentes()
  setMostrarMenuAcciones(false)
  if (!debeAbrir) return
  setMostrarPreciosMateriales(true)
  await cargarPreciosMateriales(catalogoPreciosMaterialesCompleto)
}

async function abrirUsuariosBodega() {
  if (!puedeAdministrarUsuariosBodega) return
  cerrarVentanasEmergentes()
  setMostrarMenuAcciones(false)
  setMostrarUsuariosBodega(true)
  await cargarUsuariosBodega()
}

async function abrirAuditoria() {
  if (!puedeVerAuditoria) return
  cerrarVentanasEmergentes()
  setMostrarMenuAcciones(false)
  setMostrarAuditoria(true)
  await consultarAuditoria({
    fechaDesde: fechaLocalDiasAtras(30),
    fechaHasta: fechaActualLocalInput(),
    tabla: '',
    accion: '',
  })
}

async function consultarAuditoria(filtros = {}) {
  if (!puedeVerAuditoria) return
  setCargandoAuditoria(true)
  setErrorAuditoria('')
  const { data, error, limite } = await cargarEventosAuditoria({ supabase, ...filtros })
  setCargandoAuditoria(false)
  setLimiteAuditoria(limite || 1000)

  if (error) {
    setEventosAuditoria([])
    setErrorAuditoria(`No se pudo consultar la auditoría: ${error.message || 'error desconocido'}`)
    return
  }

  setEventosAuditoria(data || [])
}

async function abrirEquivalenciasMateriales() {
  if (!puedeAdministrarEquivalenciasPlanta) return
  cerrarVentanasEmergentes()
  setMostrarMenuAcciones(false)
  setMostrarEquivalenciasMateriales(true)
  await cargarEquivalenciasMateriales()
}

async function cargarEquivalenciasMateriales() {
  const claveCache = `equivalencias-v1:${session?.user?.id || 'sin-usuario'}`
  const cache = leerCacheDatos(claveCache, 10 * 60 * 1000)
  if (cache) {
    setEquivalenciasMateriales(cache)
    return cache
  }

  setCargandoEquivalenciasMateriales(true)
  const { data, error } = await cargarEquivalenciasMaterialesSupabase({ supabase })
  setCargandoEquivalenciasMateriales(false)

  setEquivalenciasMateriales(data || equivalenciasMaterialesBase)

  if (error) {
    mostrarNotificacion('No se pudieron cargar equivalencias desde Supabase. Se usarán las equivalencias base.')
  }

  const equivalencias = data || equivalenciasMaterialesBase
  if (!error) guardarCacheDatos(claveCache, equivalencias)
  return equivalencias
}

async function guardarEquivalenciasMateriales(filas = []) {
  if (!puedeAdministrarEquivalenciasPlanta) return

  const equivalenciasLimpias = combinarEquivalenciasMateriales(filas)
  setGuardandoEquivalenciasMateriales(true)
  const { data, error } = await guardarEquivalenciasMaterialesSupabase({
    supabase,
    equivalencias: equivalenciasLimpias,
  })
  setGuardandoEquivalenciasMateriales(false)

  if (error) {
    mostrarNotificacion(`No se pudieron guardar equivalencias: ${error.message || 'error desconocido'}`)
    return
  }

  eliminarCacheDatos(`equivalencias-v1:${session?.user?.id || 'sin-usuario'}`)

  setEquivalenciasMateriales(data || equivalenciasLimpias)
  mostrarNotificacion('Equivalencias de materiales guardadas')
}

async function cargarUsuariosBodega() {
  if (!puedeAdministrarUsuariosBodega) return

  setCargandoUsuariosBodega(true)
  const { data, error } = await cargarUsuariosBodegaSupabase({ supabase })
  setCargandoUsuariosBodega(false)

  if (error) {
    mostrarNotificacion('No se pudieron cargar usuarios: ' + error.message)
    setUsuariosBodega([])
    return
  }

  setUsuariosBodega(data || [])
}

async function guardarAsignacionesUsuarios(cambios = []) {
  if (!puedeAdministrarUsuariosBodega || cambios.length === 0) return

  setGuardandoUsuariosBodega(true)

  for (const cambio of cambios) {
    const usuario = cambio.usuario
    const datos = cambio.cambios || {}
    if (!usuario?.id) continue

    setGuardandoUsuarioBodegaId(usuario.id)
    const resultado = await actualizarUsuarioAdministrado({
      supabase,
      usuarioId: usuario.id,
      cambios: {
        rol: datos.rol || usuario.rol,
        bodega_asignada: datos.bodega_asignada || null,
        planta_asignada: datos.planta_asignada || null,
      },
    })

    if (resultado.error) {
      setGuardandoUsuarioBodegaId(null)
      setGuardandoUsuariosBodega(false)
      mostrarNotificacion(`No se pudo actualizar a ${usuario.nombre || 'usuario'}: ${resultado.error.message}`)
      return
    }
  }

  setGuardandoUsuarioBodegaId(null)
  setGuardandoUsuariosBodega(false)
  await cargarUsuariosBodega()
  mostrarNotificacion(`Usuarios actualizados correctamente (${cambios.length})`)
}

async function crearUsuarioDesdePanel(datosUsuario) {
  if (!puedeAdministrarUsuariosBodega) return false

  setGuardandoUsuariosBodega(true)
  const { error } = await crearUsuarioAdministrado({ supabase, usuario: datosUsuario })
  setGuardandoUsuariosBodega(false)

  if (error) {
    mostrarNotificacion(`No se pudo crear el usuario: ${error.message}`)
    return false
  }

  await cargarUsuariosBodega()
  mostrarNotificacion('Usuario creado correctamente')
  return true
}

async function cambiarEstadoUsuarioDesdePanel(usuario, bloquear) {
  if (!puedeAdministrarUsuariosBodega || !usuario?.id) return
  if (usuario.id === session?.user?.id) {
    mostrarNotificacion('No puedes bloquear tu propia cuenta')
    return
  }

  const accion = bloquear ? 'bloquear' : 'reactivar'
  if (!window.confirm(`¿Confirmas que deseas ${accion} el acceso de ${usuario.nombre || usuario.email || 'este usuario'}?`)) return

  setGuardandoUsuariosBodega(true)
  setGuardandoUsuarioBodegaId(usuario.id)
  const { error } = await cambiarEstadoUsuarioAdministrado({
    supabase,
    usuarioId: usuario.id,
    bloquear,
  })
  setGuardandoUsuarioBodegaId(null)
  setGuardandoUsuariosBodega(false)

  if (error) {
    mostrarNotificacion(`No se pudo ${accion} el acceso: ${error.message}`)
    return
  }

  await cargarUsuariosBodega()
  mostrarNotificacion(bloquear ? 'Acceso bloqueado correctamente' : 'Acceso reactivado correctamente')
}

async function cambiarPasswordUsuarioDesdePanel(usuario, password) {
  if (!puedeAdministrarUsuariosBodega || !usuario?.id) return false
  if (String(password || '').length < 8) {
    mostrarNotificacion('La nueva contraseña debe tener al menos 8 caracteres')
    return false
  }

  setGuardandoUsuariosBodega(true)
  setGuardandoUsuarioBodegaId(usuario.id)
  const { error } = await cambiarPasswordUsuarioAdministrado({
    supabase,
    usuarioId: usuario.id,
    password,
  })
  setGuardandoUsuarioBodegaId(null)
  setGuardandoUsuariosBodega(false)

  if (error) {
    mostrarNotificacion(`No se pudo cambiar la contraseña: ${error.message}`)
    return false
  }

  mostrarNotificacion(`Contraseña actualizada para ${usuario.nombre || usuario.email || 'el usuario'}`)
  return true
}

async function eliminarUsuarioDesdePanel(usuario) {
  if (!puedeAdministrarUsuariosBodega || !usuario?.id) return false
  if (usuario.id === session?.user?.id) {
    mostrarNotificacion('No puedes eliminar tu propia cuenta')
    return false
  }

  const nombreUsuario = usuario.nombre || usuario.email || 'este usuario'
  const confirmado = window.confirm(
    `¿Eliminar permanentemente a ${nombreUsuario}?\n\n` +
    `La cuenta perderá el acceso inmediatamente. Esta acción no se puede deshacer.`
  )
  if (!confirmado) return false

  setGuardandoUsuariosBodega(true)
  setGuardandoUsuarioBodegaId(usuario.id)
  const { error } = await eliminarUsuarioAdministrado({
    supabase,
    usuarioId: usuario.id,
  })
  setGuardandoUsuarioBodegaId(null)
  setGuardandoUsuariosBodega(false)

  if (error) {
    mostrarNotificacion(`No se pudo eliminar el usuario: ${error.message}`)
    return false
  }

  await cargarUsuariosBodega()
  mostrarNotificacion(`Usuario eliminado: ${nombreUsuario}`)
  return true
}

function prepararRegistroProtocoloMensual(registro, origen, precios = preciosMateriales) {
  return prepararRegistroProtocoloMensualBase({
    registro,
    origen,
    precios,
    catalogoPreciosProtocolo: catalogoPreciosMaterialesCompleto,
    camposMateriales,
    equivalenciasPrecioProtocolo,
    normalizarTextoComparacion,
    normalizarPrecioMaterial,
    parsearCantidadProtocolo,
    esEstadoGarantia,
    fechaDocumentoProtocolo,
  })
}

function abrirDetalleCobro(registro, tipo) {
  const detalleMantencion = registro.detalleCobro?.mantencion || []
  const detalleModificacion = registro.detalleCobro?.modificacion || []
  const detalleAjustePago = registro.detalleCobro?.ajustePago || []
  const lineas = tipo === 'mantencion'
    ? detalleMantencion
    : tipo === 'modificacion'
      ? detalleModificacion
      : [...detalleMantencion, ...detalleModificacion, ...detalleAjustePago]
  const total = lineas.reduce((suma, item) => suma + Number(item.subtotal || 0), 0)

  setDetalleCobroSeleccionado({
    registro,
    tipo,
    serie: registro.serie,
    lineas,
    total,
  })
  setAjusteCobroMensual({
    itemKey: '',
    itemLabel: '',
    tipoCobro: '',
    valor: '',
    motivo: '',
  })
}

async function guardarAjusteValorizacionProtocolo() {
  const registro = detalleCobroSeleccionado?.registro
  if (!puedeAjustarValoresProtocolos || !registro?.id) return

  if (!ajusteCobroMensual.itemKey) {
    mostrarNotificacion('Debe seleccionar un item para modificar')
    return
  }

  const motivo = ajusteCobroMensual.motivo.trim()
  if (!motivo) {
    mostrarNotificacion('Debe ingresar el motivo de la modificación')
    return
  }

  const {
    data: registroGuardado,
    error,
    mensaje,
    protocoloActualizado,
  } = await guardarAjusteValorizacionProtocoloSupabase({
    supabase,
    registro,
    ajuste: {
      ...ajusteCobroMensual,
      motivo,
    },
    perfil,
    normalizarPrecioMaterial,
  })

  if (error) {
    mostrarNotificacion(mensaje || ('No se pudo guardar el ajuste de valorización: ' + error.message))
    return
  }

  const actualizado = prepararRegistroProtocoloMensual({
    ...registro,
    ...(registroGuardado || {}),
    protocolo_entrega: protocoloActualizado,
    materiales: registroGuardado?.materiales || registro.materiales,
  }, registro.origen, preciosMateriales)

  setProtocolosMensuales((actuales) => actuales.map((item) => (
    item.origen === registro.origen && item.id === registro.id ? actualizado : item
  )))
  setDetalleCobroSeleccionado((actual) => actual ? {
    ...actual,
    registro: actualizado,
    lineas: actual.tipo === 'mantencion'
      ? actualizado.detalleCobro.mantencion
      : actual.tipo === 'modificacion'
        ? actualizado.detalleCobro.modificacion
        : [
          ...actualizado.detalleCobro.mantencion,
          ...actualizado.detalleCobro.modificacion,
          ...actualizado.detalleCobro.ajustePago,
        ],
    total: actual.tipo === 'mantencion'
      ? actualizado.valorMantencion
      : actual.tipo === 'modificacion'
        ? actualizado.valorModificacion
        : actualizado.valorTotal,
  } : actual)
  setAjusteCobroMensual({ itemKey: '', itemLabel: '', tipoCobro: '', valor: '', motivo: '' })
  mostrarNotificacion('Ajuste de valorización guardado')
}

async function obtenerRegistrosProtocolosPorRango(valor, rango) {
  const preciosCargados = Object.keys(preciosMateriales).length === 0
    ? await cargarPreciosMateriales()
    : null
  const preciosParaCalculo = preciosCargados?.precios || preciosMateriales

  const { inicio, fin: finTexto } = obtenerRangoFechasProtocolos(rango, valor)

  const {
    registrosActivos,
    registrosHistorial,
    registrosManuales,
    error,
  } = await cargarRegistrosProtocolosPorRango({
    supabase,
    inicio,
    fin: finTexto,
    fechaDocumentoProtocolo,
    fechaDentroDeRangoProtocolo,
  })

  if (error) {
    return { error, registros: [] }
  }

  const preciosActuales = Object.keys(preciosParaCalculo || {}).length > 0
    ? preciosParaCalculo
    : Object.fromEntries(catalogoPreciosMaterialesCompleto.map((item) => [item.material, item.precio]))

  const registros = [
    ...registrosActivos.map((item) => prepararRegistroProtocoloMensual(item, 'actual', preciosActuales)),
    ...registrosHistorial.map((item) => prepararRegistroProtocoloMensual(item, 'historial', preciosActuales)),
    ...registrosManuales.map((item) => prepararRegistroProtocoloMensual(item, 'manual', preciosActuales)),
  ].sort((a, b) => new Date(b.fecha_prueba_electrica || 0) - new Date(a.fecha_prueba_electrica || 0))

  return { registros, error: null }
}

async function cargarProtocolosMensuales(valor = fechaProtocolosMensuales, rango = rangoProtocolosMensuales) {
  if (!puedeVerProtocolosMensualesPlanta || !valor) return

  setCargandoProtocolosMensuales(true)
  const { registros, error } = await obtenerRegistrosProtocolosPorRango(valor, rango)
  setCargandoProtocolosMensuales(false)

  if (error) {
    mostrarNotificacion('No se pudieron cargar los protocolos mensuales: ' + error.message)
    return
  }

  setProtocolosMensuales(registros)
}

async function abrirProtocolosMensuales() {
  if (!puedeVerProtocolosMensualesPlanta) return
  cerrarVentanasEmergentes()
  setMostrarMenuAcciones(false)
  setMostrarProtocolosMensuales(true)
  await cargarProtocolosMensuales()
}

function agregarCostoMaterialesResumen(registros = [], preciosCompraActuales = {}, catalogoActual = []) {
  const costosPorClave = {}
  catalogoActual.forEach((material) => {
    const costo = normalizarPrecioMaterial(
      preciosCompraActuales[material.material]
      ?? preciosCompraActuales[material.materialOriginal]
      ?? material.precioCompra
      ?? 0
    )
    ;[material.material, material.materialOriginal, material.codigoBodega, material.idArt]
      .filter(Boolean)
      .forEach((clave) => { costosPorClave[normalizarTextoComparacion(clave)] = costo })
  })

  return registros.map((registro) => {
    const items = [
      ...(registro.detalleCobro?.mantencion || []),
      ...(registro.detalleCobro?.modificacion || []),
    ]
    let itemsMaterialesSinCosto = 0
    const costoMateriales = items.reduce((total, item) => {
      if (normalizarTextoComparacion(`${item.tipoCantidad || ''} ${item.material || ''}`).includes('reutilizado')) return total
      const claves = [item.materialPrecio, item.material, item.idArt].filter(Boolean)
      const costoUnitario = claves
        .map((clave) => costosPorClave[normalizarTextoComparacion(clave)])
        .find((valor) => Number.isFinite(Number(valor)) && Number(valor) > 0) || 0
      if (Number(item.cantidad || 0) > 0 && !costoUnitario) itemsMaterialesSinCosto += 1
      return total + (Number(item.cantidad || 0) * Number(costoUnitario))
    }, 0)
    return { ...registro, costoMateriales, itemsMaterialesSinCosto }
  })
}

async function cargarResumenGerencial(anio = anioResumenGerencial) {
  if (!puedeVerResumenGerencial || !anio) return
  setCargandoResumenGerencial(true)
  setErrorResumenGerencial('')
  const { inicio, fin } = obtenerRangoFechasProtocolos('anio', String(anio))
  const [resultadoProtocolosBase, vales, equivalenciasActuales] = await Promise.all([
    cargarRegistrosResumenGerencial({
      supabase,
      inicio,
      fin,
      respaldo: () => cargarRegistrosProtocolosPorRango({
        supabase,
        inicio,
        fin,
        fechaDocumentoProtocolo,
        fechaDentroDeRangoProtocolo,
      }),
    }),
    cargarValesBodegaPorRango(String(anio), 'anio'),
    cargarEquivalenciasMateriales(),
  ])
  const { registrosActivos = [], registrosHistorial = [], registrosManuales = [], error } = resultadoProtocolosBase
  if (error) {
    setCargandoResumenGerencial(false)
    setErrorResumenGerencial('No se pudo preparar el consolidado: ' + error.message)
    setRegistrosResumenGerencial([])
    setMaterialesResumenGerencial([])
    return
  }
  const preciosCargados = await cargarPreciosMateriales(catalogoPreciosMaterialesCompleto)
  const preciosActuales = preciosCargados?.precios || preciosMateriales
  const registros = [
    ...registrosActivos.map((item) => prepararRegistroProtocoloMensual(item, 'actual', preciosActuales)),
    ...registrosHistorial.map((item) => prepararRegistroProtocoloMensual(item, 'historial', preciosActuales)),
    ...registrosManuales.map((item) => prepararRegistroProtocoloMensual(item, 'manual', preciosActuales)),
  ].sort((a, b) => new Date(b.fecha_prueba_electrica || 0) - new Date(a.fecha_prueba_electrica || 0))
  const registrosConCostos = agregarCostoMaterialesResumen(
    registros,
    preciosCargados?.preciosCompra || preciosCompraMateriales,
    preciosCargados?.catalogo || catalogoPreciosMaterialesCompleto
  )
  setCargandoResumenGerencial(false)
  setRegistrosResumenGerencial(registrosConCostos)
  setMaterialesResumenGerencial(compilarBalanceMateriales(registros, vales, {
    configMateriales: configBalanceMateriales,
    catalogoPreciosProtocolo: catalogoPreciosParaBalance,
    equivalenciasPrecioProtocolo,
    equivalenciasValeBodega,
    equivalenciasMateriales: equivalenciasActuales,
    normalizarTextoComparacion,
  }))
}

async function abrirResumenGerencial() {
  if (!puedeVerResumenGerencial) return
  const abrir = !mostrarResumenGerencial
  cerrarVentanasEmergentes()
  setMostrarResumenGerencial(abrir)
  if (abrir) await cargarResumenGerencial(anioResumenGerencial)
}

async function cargarConfigBalanceMateriales() {
  if (!puedeVerBalanceMaterialesPlanta) return {}

  const { config, error } = await cargarConfigBalanceMaterialesSupabase({
    supabase,
    normalizarPrecioMaterial,
  })

  if (error) {
    if (!error.message?.includes('balance_materiales_config')) {
      mostrarNotificacion('No se pudo cargar la configuración de balance: ' + error.message)
    }
    return {}
  }

  setConfigBalanceMateriales(config)
  return config
}

function guardarConfigBalanceMaterialesDebounced(clave, config) {
  programarGuardadoConfigBalance({
    refGuardado: guardadoBalanceMaterialesRef,
    clave,
    config,
    guardar: (claveGuardar, configGuardar) => guardarConfigBalanceMaterial({
      supabase,
      clave: claveGuardar,
      config: configGuardar,
      normalizarPrecioMaterial,
    }),
    onError: (error) => mostrarNotificacion('No se pudo guardar la configuración de balance en Supabase: ' + error.message),
  })
}

function actualizarConfigBalanceMaterial(clave, cambios) {
  setConfigBalanceMateriales((actual) => {
    const { configActualizada, configCompleta } = actualizarConfigBalanceMaterialLista({
      configActual: actual,
      clave,
      cambios,
    })

    guardarConfigBalanceMaterialesDebounced(clave, configActualizada)

    return configCompleta
  })
}

async function cargarBalanceMateriales(
  valor = fechaBalanceMateriales,
  rango = rangoBalanceMateriales,
  equivalenciasActuales = equivalenciasMateriales
) {
  if (!puedeVerBalanceMaterialesPlanta || !valor) return { registros: [], vales: [] }

  setCargandoBalanceMateriales(true)
  const { catalogo: catalogoGuardado, error: errorCatalogoGuardado } = await cargarCatalogoMaterialesGuardado({ supabase })
  if (!errorCatalogoGuardado) {
    setCatalogoMaterialesGuardado(catalogoGuardado)
  }
  const catalogoGuardadoActivo = (catalogoGuardado || []).filter((item) => item.activo !== false)
  const catalogoParaBalanceActualizado = [
    ...catalogoPreciosProtocolo.map((itemBase) => {
      const itemGuardado = catalogoGuardadoActivo.find((item) => (
        (item.idArt && itemBase.idArt && String(item.idArt) === String(itemBase.idArt)) ||
        normalizarTextoComparacion(item.material) === normalizarTextoComparacion(itemBase.material)
      ))
      return itemGuardado
        ? {
            ...itemBase,
            materialOriginal: itemGuardado.materialOriginal || itemBase.material,
            idArtInterno: itemGuardado.idArtInterno || itemBase.idArtInterno || '',
            material: itemGuardado.material || itemBase.material,
            seccion: itemGuardado.seccion || itemBase.seccion,
            precio: primerPrecioDisponible(itemGuardado.precio, itemBase.precio),
            precioCompra: primerPrecioDisponible(itemGuardado.precioCompra, itemBase.precioCompra),
          }
        : itemBase
    }),
    ...catalogoGuardadoActivo.filter((itemGuardado) => !catalogoPreciosProtocolo.some((itemBase) => (
      (itemGuardado.idArt && itemBase.idArt && String(itemGuardado.idArt) === String(itemBase.idArt)) ||
      normalizarTextoComparacion(itemBase.material) === normalizarTextoComparacion(itemGuardado.material)
    ))),
  ]
  setCatalogoBalanceMateriales(catalogoParaBalanceActualizado)
  await cargarPreciosMateriales(catalogoParaBalanceActualizado)
  const [{ registros, error }, vales] = await Promise.all([
    obtenerRegistrosProtocolosPorRango(valor, rango),
    cargarValesBodegaPorRango(valor, rango),
  ])
  setCargandoBalanceMateriales(false)

  if (error) {
    mostrarNotificacion('No se pudo cargar el balance de materiales: ' + error.message)
    return { registros: [], vales: [] }
  }

  setProtocolosBalanceMateriales(registros)
  setValesBalanceMateriales(vales)
  return { registros, vales }
}

async function abrirBalanceMateriales() {
  if (!puedeVerBalanceMaterialesPlanta) return
  cerrarVentanasEmergentes()
  setMostrarMenuAcciones(false)
  setMostrarBalanceMateriales(true)
  const equivalenciasActuales = await cargarEquivalenciasMateriales()
  await Promise.all([
    cargarConfigBalanceMateriales(),
    cargarSolicitantesValesBodega(),
    cargarBalanceMateriales(fechaBalanceMateriales, rangoBalanceMateriales, equivalenciasActuales),
  ])
}

function completarCompraMaterialesBalance(filas = [], preciosCompraActuales = preciosCompraMateriales, catalogoActual = catalogoPreciosMaterialesCompleto) {
  const preciosCompraPorNombre = {}
  const preciosCompraPorId = {}
  catalogoActual.forEach((item) => {
    const valorCompra = normalizarPrecioMaterial(
      preciosCompraActuales[item.material] ??
      preciosCompraActuales[item.materialOriginal] ??
      item.precioCompra ??
      0
    )
    ;[item.material, item.materialOriginal].filter(Boolean).forEach((nombre) => {
      preciosCompraPorNombre[normalizarTextoComparacion(nombre)] = valorCompra
    })
    if (item.idArt) preciosCompraPorId[String(item.idArt)] = valorCompra
  })

  return filas.map((fila) => {
    const valorCatalogo = (fila.idArt ? preciosCompraPorId[String(fila.idArt)] : undefined)
      ?? preciosCompraPorNombre[normalizarTextoComparacion(fila.material)]
    return {
      ...fila,
      precioUnitarioCompra: Number(valorCatalogo || fila.precioUnitarioCompra || 0),
    }
  })
}

async function cargarBalanceMantencion(
  valor = fechaBalanceMantencion,
  rango = rangoBalanceMantencion,
  equivalenciasActuales = equivalenciasMateriales
) {
  if (!puedeVerBalanceMantencionPlanta || !valor) return

  setCargandoBalanceMantencion(true)
  const preciosCargados = await cargarPreciosMateriales(catalogoPreciosMaterialesCompleto)
  const [{ registros, error }, vales] = await Promise.all([
    obtenerRegistrosProtocolosPorRango(valor, rango),
    cargarValesBodegaPorRango(valor, rango),
  ])
  setCargandoBalanceMantencion(false)

  if (error) {
    mostrarNotificacion('No se pudo cargar el balance mantención: ' + error.message)
    return
  }

  const materiales = compilarBalanceMateriales(registros || [], vales || [], {
    configMateriales: configBalanceMateriales,
    catalogoPreciosProtocolo: catalogoPreciosParaBalance,
    equivalenciasPrecioProtocolo,
    equivalenciasValeBodega,
    equivalenciasMateriales: equivalenciasActuales,
    normalizarTextoComparacion,
  })

  setProtocolosBalanceMantencion(registros || [])
  setMaterialesBalanceMantencion(completarCompraMaterialesBalance(
    materiales,
    preciosCargados?.preciosCompra || preciosCompraMateriales,
    preciosCargados?.catalogo || catalogoPreciosMaterialesCompleto
  ))
}

async function abrirBalanceMantencion() {
  if (!puedeVerBalanceMantencionPlanta) return
  cerrarVentanasEmergentes()
  setMostrarMenuAcciones(false)
  setMostrarBalanceMantencion(true)
  const equivalenciasActuales = await cargarEquivalenciasMateriales()
  await cargarBalanceMantencion(fechaBalanceMantencion, rangoBalanceMantencion, equivalenciasActuales)
}

async function cargarValesBodegaPorRango(valor = fechaBalanceMateriales, rango = rangoBalanceMateriales) {
  const { inicio, fin } = obtenerRangoFechasProtocolos(rango, valor)
  const fechaInicio = inicio.slice(0, 10)
  const fechaFin = fin.slice(0, 10)

  const { items, error } = await cargarItemsValesBodegaPorRango({
    supabase,
    fechaInicio,
    fechaFin,
    bodega: bodegaActiva,
  })

  if (error) {
    if (error.message?.includes('vales_bodega_items')) return []
    mostrarNotificacion('No se pudieron cargar los vales de bodega: ' + error.message)
    return []
  }

  return items
}

async function cargarValesBodegaDia(fecha = fechaValeBodega) {
  if (!fecha || !puedeVerValesBodega) return

  setCargandoValesBodegaDia(true)

  const { vales, error } = await cargarValesBodegaDiaSupabase({
    supabase,
    fecha,
    bodega: bodegaActiva,
  })

  setCargandoValesBodegaDia(false)

  if (error) {
    if (!error.message?.includes('vales_bodega')) {
      mostrarNotificacion('No se pudieron cargar los vales del día: ' + error.message)
    }
    setValesBodegaDia(vales)
    return
  }

  setValesBodegaDia(vales)
}

async function cargarAlertasBodega(fecha = fechaActualLocalInput()) {
  if (!fecha || !puedeVerBodega) return

  const consultaTraspasos = puedeConsultarTraspasosBodega
    ? cargarTraspasosPendientesBodega({
        supabase,
        bodegaDestino: bodegaActiva,
      })
    : Promise.resolve({ traspasos: [], error: null })

  const [{ vales, error }, { traspasos, error: errorTraspasos }, { vales: devolucionesPendientes }] = await Promise.all([
    cargarValesBodegaDiaSupabase({
      supabase,
      fecha,
      bodega: bodegaActiva,
    }),
    consultaTraspasos,
    puedeOperarComoBodega
      ? cargarDevolucionesVinculadasPendientes({ supabase, bodega: bodegaActiva })
      : Promise.resolve({ vales: [] }),
  ])

  if (error) {
    console.error(error)
  }
  if (errorTraspasos && !errorTraspasos.message?.includes('destino_tipo')) {
    console.error(errorTraspasos)
    mostrarNotificacion(`No se pudieron consultar los traspasos pendientes: ${errorTraspasos.message}`)
  }

  const solicitudesApp = (error ? [] : vales || []).filter((vale) => (
    vale.tipo_ingreso === 'pedido_app' || vale.tipo_ingreso === 'devolucion_app'
  ))
  const solicitudesFiltradas = filtrarSolicitudesPorBodegaAsignada(solicitudesApp, perfil)
    .map((vale) => esSolicitudPendienteRevisionBodega(vale) ? { ...vale, estado_bodega: 'solicitado' } : vale)
  const solicitudesVisibles = puedeRevisarSolicitudesBodega
    ? solicitudesFiltradas
    : solicitudesFiltradas.filter((vale) => !esSolicitudPendienteRevisionBodega(vale))
  const alertasVisibles = puedeRevisarSolicitudesBodega
    ? solicitudesFiltradas.filter((vale) => esSolicitudPendienteRevisionBodega(vale))
    : solicitudesFiltradas.filter((vale) => !esSolicitudPendienteRevisionBodega(vale) && !esSolicitudCerradaBodega(vale))

  setPedidosBodegaHoy(solicitudesVisibles.filter((vale) => vale.tipo_ingreso === 'pedido_app'))
  setDevolucionesBodegaHoy(solicitudesVisibles.filter((vale) => vale.tipo_ingreso === 'devolucion_app'))
  const idsAvisos = new Set(alertasVisibles.map((vale) => vale.id))
  setAlertasBodega([
    ...alertasVisibles,
    ...devolucionesPendientes.filter((vale) => !idsAvisos.has(vale.id)),
    ...(errorTraspasos ? [] : traspasos || []),
  ])
}

async function gestionarValeBodega(accion, datos = {}) {
  const operaciones = {
    consultar: ['consultar_gestion_vale_bodega', { p_vale_id: datos.valeId }],
    devolver: ['solicitar_devolucion_vinculada', { p_vale_id: datos.valeId, p_motivo: datos.motivo, p_items: datos.items }],
    solicitarAnulacion: ['solicitar_anulacion_entrega_vale', { p_vale_id: datos.valeId, p_motivo: datos.motivo }],
    resolverAnulacion: ['resolver_anulacion_entrega_vale', { p_solicitud_id: datos.solicitudId, p_aprobar: datos.aprobar, p_motivo: datos.motivo }],
    listarAnulaciones: ['listar_anulaciones_entrega_pendientes', {}],
    corregirEntrega: ['corregir_entrega_vale', {
      p_vale_id: datos.valeId, p_items_esperados: datos.itemsEsperados, p_items: datos.items,
    }],
    listarCorreccionesEntrega: ['listar_correcciones_entrega_vale', { p_vale_id: datos.valeId }],
  }
  const [nombre, parametros] = operaciones[accion]
  const { data, error } = await supabase.rpc(nombre, parametros)
  if (error) {
    throw new Error(error.code === 'PGRST202'
      ? (['corregirEntrega', 'listarCorreccionesEntrega'].includes(accion)
        ? 'Falta activar la corrección de entregas en Supabase.'
        : 'Falta activar las devoluciones vinculadas y anulaciones en Supabase.')
      : error.code === '23505' && accion === 'solicitarAnulacion'
        ? 'Ya existe una solicitud de anulación para este vale.'
        : error.message)
  }
  if (accion === 'corregirEntrega') {
    const actualizar = (vales) => vales.map((vale) => vale.id === datos.valeId ? { ...vale, items: data.items } : vale)
    setPedidosBodegaHoy(actualizar)
    setHistorialValesBodega(actualizar)
    setAlertasBodega(actualizar)
    mostrarNotificacion('Entrega corregida. El inventario y el historial se actualizaron.')
    void Promise.allSettled([cargarInventariosBodega(), cargarAlertasBodega(), recalcularResumenOperacionalPorFecha(data.fecha_entrega)])
  } else if (accion === 'devolver') {
    mostrarNotificacion('Devolución solicitada. Bodega debe confirmar la recepción.')
  } else if (accion === 'solicitarAnulacion') {
    mostrarNotificacion('Anulación solicitada. El inventario no se modificó.')
  } else if (accion === 'resolverAnulacion') {
    if (datos.aprobar) {
      setPedidosBodegaHoy((vales) => vales.map((vale) => vale.id === data.vale_id ? { ...vale, estado_bodega: 'anulado' } : vale))
      setHistorialValesBodega((vales) => vales.map((vale) => vale.id === data.vale_id ? { ...vale, estado_bodega: 'anulado' } : vale))
      mostrarNotificacion('Entrega anulada. Se revirtió el descuento registrado.')
      void Promise.allSettled([cargarInventariosBodega(), cargarAlertasBodega(), recalcularResumenOperacionalPorFecha(data.fecha_entrega)])
    } else {
      mostrarNotificacion('Anulación rechazada. El inventario no se modificó.')
    }
  }
  return data
}

async function cargarMisPedidosBodega() {
  if (perfil?.rol !== 'electrico' || !session?.user?.id) return []

  setCargandoMisPedidosBodega(true)
  setErrorMisPedidosBodega('')
  const { pedidos, error } = await cargarMisPedidosBodegaSupabase({
    supabase,
    usuarioId: session.user.id,
    limite: 100,
  })
  setCargandoMisPedidosBodega(false)

  if (error) {
    setMisPedidosBodega([])
    setErrorMisPedidosBodega('No se pudieron consultar tus pedidos: ' + error.message)
    return []
  }

  setMisPedidosBodega(pedidos)
  return pedidos
}

async function cargarHistorialValesBodega(fecha = fechaHistorialValesBodega) {
  if (!fecha || !puedeVerBodega) return []

  setCargandoHistorialValesBodega(true)
  const { vales, error } = await cargarValesBodegaDiaSupabase({
    supabase,
    fecha,
    bodega: bodegaActiva,
  })
  setCargandoHistorialValesBodega(false)

  if (error) {
    mostrarNotificacion('No se pudo cargar el historial de vales: ' + error.message)
    setHistorialValesBodega([])
    return []
  }

  const solicitudesApp = (vales || []).filter((vale) => vale.tipo_ingreso === 'pedido_app')
  const solicitudesFiltradas = filtrarSolicitudesPorBodegaAsignada(solicitudesApp, perfil)
    .map((vale) => esSolicitudPendienteRevisionBodega(vale) ? { ...vale, estado_bodega: 'solicitado' } : vale)
  const solicitudesVisibles = puedeRevisarSolicitudesBodega
    ? solicitudesFiltradas
    : solicitudesFiltradas.filter((vale) => !esSolicitudPendienteRevisionBodega(vale))
  setHistorialValesBodega(solicitudesVisibles)
  return solicitudesVisibles
}

function alternarPanelPedidosBodegaHoy() {
  setMostrarPedidosBodegaHoy((actual) => {
    const abrir = !actual
    if (abrir) {
      setMostrarDevolucionesBodegaHoy(false)
      setMostrarRecepcionesBodega(false)
      setMostrarDespachosBodega(false)
    }
    return abrir
  })
}

function alternarPanelDevolucionesBodegaHoy() {
  setMostrarDevolucionesBodegaHoy((actual) => {
    const abrir = !actual
    if (abrir) {
      setMostrarPedidosBodegaHoy(false)
      setMostrarRecepcionesBodega(false)
      setMostrarDespachosBodega(false)
    }
    return abrir
  })
}

function alternarPanelRecepcionesBodega() {
  setMostrarRecepcionesBodega((actual) => {
    const abrir = !actual
    if (abrir) {
      setMostrarPedidosBodegaHoy(false)
      setMostrarDevolucionesBodegaHoy(false)
      setMostrarDespachosBodega(false)
    }
    return abrir
  })
}

function alternarPanelDespachosBodega() {
  setMostrarDespachosBodega((actual) => {
    const abrir = !actual
    if (abrir) {
      setMostrarPedidosBodegaHoy(false)
      setMostrarDevolucionesBodegaHoy(false)
      setMostrarRecepcionesBodega(false)
    }
    return abrir
  })
}

async function cargarRecepcionesBodega(valor = fechaRecepcionesBodega, rango = rangoRecepcionesBodega) {
  if (!valor || !puedeVerBodega) return

  const { inicio, fin } = obtenerRangoFechasProtocolos(rango, valor)

  const { recepciones, error } = await cargarRecepcionesBodegaRangoSupabase({
    supabase,
    bodega: bodegaActiva,
    fechaInicio: inicio.slice(0, 10),
    fechaFin: fin.slice(0, 10),
  })

  if (error) {
    console.error(error)
    setRecepcionesBodega([])
    return
  }

  setRecepcionesBodega(recepciones || [])
}

async function cargarProximoNumeroRecepcionBodega() {
  setCargandoProximoNumeroRecepcion(true)
  const { numero, error } = await cargarProximoNumeroRecepcionBodegaSupabase({ supabase })
  setCargandoProximoNumeroRecepcion(false)

  if (error) {
    console.error(error)
    setProximoNumeroRecepcionBodega('')
    return ''
  }

  setProximoNumeroRecepcionBodega(numero)
  return numero
}

function cambiarRangoRecepcionesBodega(rango) {
  const valor = obtenerValorInicialRangoProtocolo(rango)
  setRangoRecepcionesBodega(rango)
  setFechaRecepcionesBodega(valor)
  cargarRecepcionesBodega(valor, rango)
}

function cambiarFechaRecepcionesBodega(valor) {
  setFechaRecepcionesBodega(valor)
  cargarRecepcionesBodega(valor, rangoRecepcionesBodega)
}

async function cargarDespachosBodega(valor = fechaDespachosBodega, rango = rangoDespachosBodega) {
  if (!valor || !puedeVerBodega) return

  const { inicio, fin } = obtenerRangoFechasProtocolos(rango, valor)

  const { despachos, error } = await cargarDespachosBodegaRangoSupabase({
    supabase,
    bodega: bodegaActiva,
    fechaInicio: inicio.slice(0, 10),
    fechaFin: fin.slice(0, 10),
  })

  if (error) {
    console.error(error)
    setDespachosBodega([])
    return
  }

  setDespachosBodega(despachos || [])
}

async function cargarProximoNumeroDespachoBodega() {
  setCargandoProximoNumeroDespacho(true)
  const { numero, error } = await cargarProximoNumeroDespachoBodegaSupabase({ supabase })
  setCargandoProximoNumeroDespacho(false)

  if (error) {
    console.error(error)
    setProximoNumeroDespachoBodega('')
    return ''
  }

  setProximoNumeroDespachoBodega(numero)
  return numero
}

function cambiarRangoDespachosBodega(rango) {
  const valor = obtenerValorInicialRangoProtocolo(rango)
  setRangoDespachosBodega(rango)
  setFechaDespachosBodega(valor)
  cargarDespachosBodega(valor, rango)
}

function cambiarFechaDespachosBodega(valor) {
  setFechaDespachosBodega(valor)
  cargarDespachosBodega(valor, rangoDespachosBodega)
}

async function cargarCodigosBarraBodega() {
  if (!puedeVerBodega) return []

  setCargandoCodigosBarraBodega(true)
  const { codigos, error } = await cargarCodigosBarraBodegaSupabase({ supabase, bodega: bodegaActiva })
  setCargandoCodigosBarraBodega(false)

  if (error) {
    console.error(error)
    if (!error.message?.includes('bodega_codigos_barra')) {
      mostrarNotificacion('No se pudieron cargar los códigos de barra: ' + error.message)
    }
    setCodigosBarraBodega([])
    return []
  }

  setCodigosBarraBodega(codigos || [])
  return codigos || []
}

async function guardarCodigoBarraBodega(datos = {}) {
  if (!puedeExportarInventarioBodega) {
    mostrarNotificacion('Tu rol no tiene permiso para guardar códigos de barra.')
    return { ok: false, error: 'Tu rol no tiene permiso para guardar códigos de barra.' }
  }

  setGuardandoCodigoBarraBodega(true)
  const { data, error } = await guardarCodigoBarraBodegaSupabase({
    supabase,
    id: datos.id,
    codigoBodega: datos.codigoBodega,
    codigoBarra: datos.codigoBarra,
    descripcion: datos.descripcion,
    cantidadPorEscaneo: datos.cantidadPorEscaneo,
    bodega: bodegaActiva,
  })
  setGuardandoCodigoBarraBodega(false)

  if (error) {
    mostrarNotificacion('No se pudo guardar el código de barra: ' + error.message)
    return { ok: false, error: error.message }
  }

  setCodigosBarraBodega((actuales) => {
    const sinDuplicado = actuales.filter((item) => item.id !== data?.id && item.codigoBarra !== data?.codigoBarra)
    return [...sinDuplicado, data].filter(Boolean).sort((a, b) => (
      String(a.codigoBodega || '').localeCompare(String(b.codigoBodega || ''), 'es') ||
      String(a.codigoBarra || '').localeCompare(String(b.codigoBarra || ''), 'es')
    ))
  })
  cargarCodigosBarraBodega()
  mostrarNotificacion('Código de barra guardado.')
  return { ok: true }
}

async function eliminarCodigoBarraBodega(id) {
  if (!puedeExportarInventarioBodega || !id) return false

  const { error } = await eliminarCodigoBarraBodegaSupabase({ supabase, id })
  if (error) {
    mostrarNotificacion('No se pudo eliminar el código de barra: ' + error.message)
    return false
  }

  setCodigosBarraBodega((actuales) => actuales.filter((item) => item.id !== id))
  mostrarNotificacion('Código de barra eliminado.')
  return true
}

async function guardarRecepcionBodega(datosRecepcion, materialesRecepcion) {
  if (!puedeExportarInventarioBodega) return false

  const inventarioActual = inventariosBodega.find((item) => item.id === inventarioBodegaSeleccionadoId) || inventariosBodega[0]
  if (!inventarioActual?.id) {
    mostrarNotificacion('No hay inventario seleccionado para recepcionar material')
    return false
  }

  const fecha = datosRecepcion?.fecha || new Date().toISOString().slice(0, 10)
  const ordenCompra = String(datosRecepcion?.ordenCompra || '').trim()
  const numeroFactura = String(datosRecepcion?.factura || '').trim()
  const bodega = obtenerBodegaInventario(inventarioActual) || 'bayona'

  const items = (materialesRecepcion || [])
    .map((item) => ({
      codigo: String(item.codigo || '').trim(),
      descripcion: String(item.descripcion || '').trim(),
      unidad: String(item.unidad || '').trim(),
      cantidad: Number(item.cantidad || 0),
    }))
    .filter((item) => (item.codigo || item.descripcion) && item.cantidad > 0)

  if (!fecha) {
    mostrarNotificacion('Debes ingresar la fecha de recepción')
    return false
  }

  if (items.length === 0) {
    mostrarNotificacion('Debes ingresar al menos un material recepcionado con cantidad')
    return false
  }

  const actualizacionesPorItem = new Map()
  const nuevosPorClave = new Map()

  for (const itemRecepcion of items) {
    const itemInventario = (inventarioActual.items || []).find((item) => (
      normalizarTextoComparacion(item.codigo) === normalizarTextoComparacion(itemRecepcion.codigo) ||
      normalizarTextoComparacion(item.descripcion) === normalizarTextoComparacion(itemRecepcion.descripcion)
    ))

    if (!itemInventario?.id) {
      const claveNuevo = normalizarTextoComparacion(itemRecepcion.codigo || itemRecepcion.descripcion)
      const nuevoPrevio = nuevosPorClave.get(claveNuevo)

      if (nuevoPrevio) {
        nuevoPrevio.cantidad += itemRecepcion.cantidad
      } else {
        nuevosPorClave.set(claveNuevo, {
          codigo: itemRecepcion.codigo,
          descripcion: itemRecepcion.descripcion,
          unidad: itemRecepcion.unidad,
          cantidad: itemRecepcion.cantidad,
        })
      }
      continue
    }

    const actualizacionPrevia = actualizacionesPorItem.get(itemInventario.id)
    const cantidadAcumulada = (actualizacionPrevia?.cantidad || 0) + itemRecepcion.cantidad

    actualizacionesPorItem.set(itemInventario.id, {
      itemInventario,
      cantidad: cantidadAcumulada,
      nuevasEntradas: Number(itemInventario.entradas || 0) + cantidadAcumulada,
      nuevoSaldoFinal: Number(itemInventario.saldoFinal || 0) + cantidadAcumulada,
    })
  }

  const actualizaciones = Array.from(actualizacionesPorItem.values())
  const nuevosItemsInventario = Array.from(nuevosPorClave.values())

  setGuardandoRecepcionBodega(true)

  const { recepcion, error, etapa } = await guardarRecepcionBodegaSupabase({
    supabase,
    fecha,
    ordenCompra,
    numeroFactura,
    bodega,
    usuarioNombre: perfil?.nombre || perfil?.email || session?.user?.email || '',
    items,
  })

  if (error) {
    setGuardandoRecepcionBodega(false)
    mostrarNotificacion(
      `No se pudo guardar la recepción${etapa ? ` (${etapa})` : ''}. Detalle: ${error.message}`
    )
    return false
  }

  for (const actualizacion of actualizaciones) {
    const { error: errorInventario } = await supabase
      .from('bodega_inventario_items')
      .update({
        entradas: actualizacion.nuevasEntradas,
        saldo_final: actualizacion.nuevoSaldoFinal,
      })
      .eq('id', actualizacion.itemInventario.id)

    if (errorInventario) {
      setGuardandoRecepcionBodega(false)
      mostrarNotificacion('La recepción se guardó, pero no se pudo actualizar inventario: ' + errorInventario.message)
      await cargarRecepcionesBodega()
      return false
    }
  }

  if (nuevosItemsInventario.length > 0) {
    const filasNuevasInventario = nuevosItemsInventario.map((item) => ({
      inventario_id: inventarioActual.id,
      codigo_bodega: item.codigo,
      descripcion: item.descripcion,
      unidad: item.unidad || '',
      entradas: item.cantidad,
      salidas: 0,
      saldo_inicial: 0,
      stock_container: 0,
      saldo_final: item.cantidad,
      fila_excel: null,
    }))

    const { error: errorInsertarInventario } = await supabase
      .from('bodega_inventario_items')
      .insert(filasNuevasInventario)

    if (errorInsertarInventario) {
      setGuardandoRecepcionBodega(false)
      mostrarNotificacion('La recepción se guardó, pero no se pudo crear el material en inventario: ' + errorInsertarInventario.message)
      await cargarRecepcionesBodega()
      return false
    }
  }

  setGuardandoRecepcionBodega(false)
  mostrarNotificacion(
    nuevosItemsInventario.length > 0
      ? `Recepción N° ${recepcion?.numero_recepcion || '-'} guardada. Nuevos materiales creados: ${nuevosItemsInventario.length}`
      : `Recepción N° ${recepcion?.numero_recepcion || '-'} guardada y sumada al inventario`
  )
  await refrescarItemsInventarioBodega({
    inventarioId: inventarioActual.id,
    codigos: items.map((item) => item.codigo),
  })
  await cargarRecepcionesBodega()
  return true
}

async function guardarDespachoBodega(datosSalida, materialesSalida) {
  if (!puedeAdministrarBodega && !puedeOperarComoBodega) return false

  const inventarioActual = inventariosBodega.find((item) => item.id === inventarioBodegaSeleccionadoId) || inventariosBodega[0]
  if (!inventarioActual?.id) {
    mostrarNotificacion('No hay inventario seleccionado para despachar material')
    return false
  }

  const fecha = datosSalida?.fecha || new Date().toISOString().slice(0, 10)
  const documento = ''
  const bodega = obtenerBodegaInventario(inventarioActual) || 'bayona'
  const destino = obtenerCodigoBodega(datosSalida?.destino || '')
  const esTraspasoBodega = datosSalida?.destino && datosSalida.destino !== 'obra'
  const nombreObra = String(datosSalida?.nombreObra || '').trim()

  const items = (materialesSalida || [])
    .map((item) => ({
      codigo: String(item.codigo || '').trim(),
      descripcion: String(item.descripcion || '').trim(),
      unidad: String(item.unidad || '').trim(),
      cantidad: Number(item.cantidad || 0),
    }))
    .filter((item) => (item.codigo || item.descripcion) && item.cantidad > 0)

  if (!fecha) {
    mostrarNotificacion('Debes ingresar la fecha del despacho')
    return false
  }

  if (!datosSalida?.destino) {
    mostrarNotificacion('Debes seleccionar dónde se enviará el material')
    return false
  }

  if (esTraspasoBodega && destino === bodega) {
    mostrarNotificacion('La bodega de destino debe ser diferente de la bodega de origen')
    return false
  }

  if (!esTraspasoBodega && !nombreObra) {
    mostrarNotificacion('Debes indicar el nombre de la obra a la que se enviará el material')
    return false
  }

  if (items.length === 0) {
    mostrarNotificacion('Debes ingresar al menos un material despachado con cantidad')
    return false
  }

  const actualizacionesPorItem = new Map()
  const noEncontrados = []
  const sinStock = []

  for (const itemSalida of items) {
    const itemInventario = (inventarioActual.items || []).find((item) => (
      normalizarTextoComparacion(item.codigo) === normalizarTextoComparacion(itemSalida.codigo) ||
      normalizarTextoComparacion(item.descripcion) === normalizarTextoComparacion(itemSalida.descripcion)
    ))

    if (!itemInventario?.id) {
      noEncontrados.push(itemSalida.descripcion || itemSalida.codigo)
      continue
    }

    const acumuladaPrevia = actualizacionesPorItem.get(itemInventario.id)?.cantidad || 0
    const cantidadAcumulada = acumuladaPrevia + itemSalida.cantidad
    const saldoActual = Number(itemInventario.saldoFinal || 0)
    const nuevaSalida = Number(itemInventario.salidas || 0) + cantidadAcumulada
    const nuevoSaldoFinal = saldoActual - cantidadAcumulada

    if (nuevoSaldoFinal < -0.000001) {
      sinStock.push(`${itemInventario.descripcion || itemSalida.descripcion}: stock ${saldoActual}, solicitado ${cantidadAcumulada}`)
      continue
    }

    actualizacionesPorItem.set(itemInventario.id, {
      itemInventario,
      cantidad: cantidadAcumulada,
      nuevasSalidas: nuevaSalida,
      nuevoSaldoFinal,
    })
  }

  if (noEncontrados.length > 0) {
    mostrarNotificacion('No se encontraron en el inventario: ' + noEncontrados.join(', '))
    return false
  }

  if (sinStock.length > 0) {
    mostrarNotificacion('Stock insuficiente: ' + sinStock.join(' | '))
    return false
  }

  setGuardandoDespachoBodega(true)

  if (esTraspasoBodega) {
    const { despacho, error } = await guardarTraspasoBodegaSupabase({
      supabase,
      inventarioOrigenId: inventarioActual.id,
      fecha,
      documento,
      bodegaOrigen: bodega,
      bodegaDestino: destino,
      usuarioNombre: perfil?.nombre || perfil?.email || session?.user?.email || '',
      items,
    })

    setGuardandoDespachoBodega(false)

    if (error) {
      const funcionNoInstalada = error?.code === 'PGRST202'
      mostrarNotificacion(
        funcionNoInstalada
          ? 'Falta habilitar los traspasos en Supabase. Ejecuta el archivo supabase_traspasos_bodega.sql.'
          : `No se pudo crear el traspaso. No se aplicaron cambios. Detalle: ${error.message}`
      )
      return false
    }

    const despachoId = despacho?.despacho_id || despacho?.id
    if (despachoId) {
      void enviarEventoPush({ supabase, tipo: 'traspaso_bodega', recursoId: despachoId })
    }
    mostrarNotificacion(`Traspaso N° ${despacho?.documento || '-'} enviado a ${obtenerNombreBodega(destino)}. Quedará pendiente hasta su recepción.`)
    await refrescarItemsInventarioBodega({
      inventarioId: inventarioActual.id,
      codigos: items.map((item) => item.codigo),
    })
    await cargarDespachosBodega()
    return true
  }

  const { despacho, error, etapa } = await guardarDespachoBodegaSupabase({
    supabase,
    inventarioId: inventarioActual.id,
    fecha,
    documento,
    bodega,
    obraDestino: nombreObra,
    usuarioNombre: perfil?.nombre || perfil?.email || session?.user?.email || '',
    items,
  })

  if (error) {
    setGuardandoDespachoBodega(false)
    const funcionNoInstalada = error?.code === 'PGRST202'
    mostrarNotificacion(
      funcionNoInstalada
        ? 'Falta habilitar el despacho seguro hacia obras en Supabase. Ejecuta el archivo supabase_despachos_obra_seguro.sql.'
        : `No se pudo guardar el despacho${etapa ? ` (${etapa})` : ''}. No se aplicaron cambios. Detalle: ${error.message}`
    )
    return false
  }

  setGuardandoDespachoBodega(false)
  mostrarNotificacion(`Despacho N° ${despacho?.documento || '-'} registrado y descontado del inventario`)
  await refrescarItemsInventarioBodega({
    inventarioId: inventarioActual.id,
    codigos: items.map((item) => item.codigo),
  })
  await cargarDespachosBodega()
  return true
}

async function recepcionarTraspasoBodega(traspaso) {
  if (!puedeOperarComoBodega || !traspaso?.id) return false

  const inventarioDestino = inventariosBodega.find((item) => item.id === inventarioBodegaSeleccionadoId)
    || inventariosBodega[0]
  if (!inventarioDestino?.id) {
    mostrarNotificacion(`No hay inventario cargado para ${nombreBodegaActiva}`)
    return false
  }

  if (obtenerCodigoBodega(traspaso.bodega_destino) !== bodegaActiva) {
    mostrarNotificacion('Este traspaso pertenece a otra bodega de destino')
    return false
  }

  setRecepcionandoTraspasoBodega(true)
  const { resultado, error } = await recepcionarTraspasoBodegaSupabase({
    supabase,
    despachoId: traspaso.id,
    inventarioDestinoId: inventarioDestino.id,
    usuarioNombre: perfil?.nombre || perfil?.email || session?.user?.email || '',
  })
  setRecepcionandoTraspasoBodega(false)

  if (error) {
    const funcionNoInstalada = error?.code === 'PGRST202'
    mostrarNotificacion(
      funcionNoInstalada
        ? 'Falta habilitar la recepción de traspasos en Supabase. Ejecuta el archivo supabase_traspasos_bodega.sql.'
        : `No se pudo recepcionar el traspaso. No se aplicaron cambios. Detalle: ${error.message}`
    )
    await cargarAlertasBodega()
    return false
  }

  mostrarNotificacion(
    resultado?.ya_recepcionado
      ? 'Este traspaso ya había sido recepcionado; no se volvió a sumar al inventario.'
      : `Traspaso recepcionado y agregado al inventario de ${nombreBodegaActiva}`
  )
  await refrescarItemsInventarioBodega({
    inventarioId: inventarioDestino.id,
    codigos: (traspaso.items || []).map((item) => item.codigo_bodega || item.codigo),
  })
  await cargarAlertasBodega()
  await cargarRecepcionesBodega()
  return true
}

function cambiarFechaValeBodega(fecha) {
  setFechaValeBodega(fecha)
  cargarValesBodegaDia(fecha)
}

function agregarFilaValeBodega(fila = {}) {
  setFilasValeBodega((actuales) => agregarFilaValeBodegaLista(actuales, fila))
}

function actualizarFilaValeBodega(index, cambios) {
  setFilasValeBodega((actuales) => actualizarFilaValeBodegaLista(actuales, index, cambios))
}

function eliminarFilaValeBodega(index) {
  setFilasValeBodega((actuales) => eliminarFilaValeBodegaLista(actuales, index))
}

function obtenerSolicitanteValeSeleccionado() {
  if (solicitanteValeBodega === '__sin_asignar__') {
    return { id: null, nombre: 'No asignado' }
  }

  const encontrado = solicitantesValeBodega.find((item) => String(item.id || item.nombre) === String(solicitanteValeBodega))
  return {
    id: encontrado?.id || null,
    nombre: encontrado?.nombre || '',
  }
}

async function cargarSolicitantesValesBodega() {
  const { data, error } = await supabase
    .from('perfiles')
    .select('id, nombre, rol')
    .in('rol', ['electrico', 'operador', 'colaborador'])
    .order('nombre')

  if (error) {
    console.error(error)
    setSolicitantesValeBodega([])
    return
  }

  setSolicitantesValeBodega(data || [])
}

function prepararValeManualBodega() {
  setModoValeManual(true)
  setArchivoValeBodega(null)
  if (filasValeBodega.length === 0) {
    agregarFilaValeBodega()
  }
}

async function leerValeBodega() {
  if (!archivoValeBodega) return

  setModoValeManual(false)
  setLeyendoValeBodega(true)
  await cargarPreciosMateriales(catalogoPreciosMaterialesCompleto)
  let filas = []
  try {
    filas = await leerFilasValeBodegaDesdeArchivo(archivoValeBodega, {
      equivalenciasValeBodega,
      normalizarTextoComparacion,
    })
  } catch (error) {
    console.error(error)
    mostrarNotificacion(error.message || 'No se pudo leer el archivo automáticamente. Puedes ingresar los materiales manualmente.')
  } finally {
    setLeyendoValeBodega(false)
  }

  if (filas.length === 0) {
    mostrarNotificacion('No se pudieron detectar materiales autom?ticamente. Puedes ingresarlos manualmente.')
    return
  }

  setFilasValeBodega(filas)
  mostrarNotificacion(`Se detectaron ${filas.length} materiales del vale`)
}

async function guardarValeBodega() {
  if (!fechaValeBodega || filasValeBodega.length === 0) return

  const solicitante = obtenerSolicitanteValeSeleccionado()
  if (!solicitante.nombre) {
    mostrarNotificacion('Debes seleccionar el solicitante del vale')
    return
  }

  if (!serieValeBodega.trim()) {
    mostrarNotificacion('Debes ingresar la serie asociada al vale')
    return
  }

  const items = prepararItemsValeBodega(filasValeBodega)

  if (items.length === 0) {
    mostrarNotificacion('No hay materiales válidos para guardar')
    return
  }

  setGuardandoValeBodega(true)

  const { error, etapa } = await guardarValeBodegaSupabase({
    supabase,
    bodega: bodegaActiva,
    fecha: fechaValeBodega,
    archivoNombre: archivoValeBodega?.name || '',
    usuarioNombre: perfil?.nombre || perfil?.email || session?.user?.email || '',
    serie: serieValeBodega.trim(),
    solicitanteId: solicitante.id,
    solicitanteNombre: solicitante.nombre,
    tipoIngreso: modoValeManual || !archivoValeBodega ? 'manual' : 'archivo',
    observacion: observacionValeBodega,
    items,
  })

  setGuardandoValeBodega(false)

  if (error && etapa === 'vale') {
    mostrarNotificacion('No se pudo guardar el vale. Si el error menciona serie/solicitante/tipo_ingreso/observacion, ejecuta el SQL supabase_vales_solicitante.sql. Detalle: ' + error.message)
    return
  }

  if (error) {
    mostrarNotificacion('No se pudieron guardar los materiales del vale: ' + error.message)
    return
  }

  mostrarNotificacion('Vale de bodega guardado')
  setFilasValeBodega([])
  setArchivoValeBodega(null)
  setSerieValeBodega('')
  setSolicitanteValeBodega('')
  setObservacionValeBodega('')
  setModoValeManual(false)
  await cargarValesBodegaDia(fechaValeBodega)
  setMostrarValesBodega(false)

  if (mostrarBalanceMateriales) {
    await cargarBalanceMateriales(fechaBalanceMateriales, rangoBalanceMateriales)
  }
}

async function abrirValesBodega() {
  if (!puedeVerValesBodega) return
  cerrarVentanasEmergentes()
  setMostrarMenuAcciones(false)
  setFechaValeBodega(new Date().toISOString().slice(0, 10))
  setArchivoValeBodega(null)
  setFilasValeBodega([])
  setSerieValeBodega('')
  setSolicitanteValeBodega('')
  setObservacionValeBodega('')
  setModoValeManual(false)
  await cargarPreciosMateriales(catalogoPreciosMaterialesCompleto)
  await cargarInventariosBodega()
  await cargarSolicitantesValesBodega()
  setMostrarValesBodega(true)
  await cargarValesBodegaDia(new Date().toISOString().slice(0, 10))
}

function cargarInventariosBodegaLocalesRespaldo() {
  try {
    const guardado = localStorage.getItem('inventariosBodega')
    if (!guardado) return
    const inventarios = JSON.parse(guardado)
    if (!Array.isArray(inventarios)) return
    const inventariosBodegaActiva = inventarios.filter((inventario) => (
      obtenerBodegaInventario(inventario) || BODEGA_BAYONA
    ) === bodegaActiva)
    setInventariosBodega(inventariosBodegaActiva)
    setInventarioBodegaSeleccionadoId((actual) => actual || inventariosBodegaActiva[0]?.id || '')
  } catch (error) {
    console.error(error)
  }
}

async function cargarInventariosBodega(preferido = null) {
  if (!puedeVerBodega && !puedeVerProyeccionMateriales) return []

  setErrorInventariosBodega('')
  setCargandoInventariosBodega(true)
  const { inventarios, error } = await cargarInventariosBodegaSupabase({
    supabase,
    bodega: bodegaActiva,
  })
  setCargandoInventariosBodega(false)

  if (error) {
    const mensajeError = 'No se pudieron cargar los inventarios de bodega: ' + error.message
    setErrorInventariosBodega(mensajeError)
    mostrarNotificacion(mensajeError)
    cargarInventariosBodegaLocalesRespaldo()
    return []
  }

  // La consulta de Supabase ya viene limitada a la bodega activa. Conservamos
  // este filtro defensivo usando esa misma bodega, nunca la asignación del perfil,
  // para que operadores y administradores obtengan exactamente el mismo inventario.
  const inventariosFiltrados = filtrarInventariosPorBodega(inventarios, bodegaActiva)
  setInventariosBodega(inventariosFiltrados)
  const inventarioPreferido = preferido
    ? inventariosFiltrados.find((inventario) => (
      (!preferido.fecha || inventario.fecha === preferido.fecha) &&
      (!preferido.hoja || inventario.hoja === preferido.hoja)
    ))
    : null
  setInventarioBodegaSeleccionadoId(inventarioPreferido?.id || inventariosFiltrados[0]?.id || '')

  if (inventariosFiltrados.length === 0) {
    cargarInventariosBodegaLocalesRespaldo()
  }
  return inventariosFiltrados
}

function actualizarInventarioBodegaLocal({ inventarioId, items = [], eliminarIds = [] }) {
  const idsEliminar = new Set(eliminarIds.filter(Boolean))
  const itemsPorId = new Map(items.filter((item) => item?.id).map((item) => [item.id, item]))
  const itemsPorCodigo = new Map(items.filter((item) => item?.codigo).map((item) => [normalizarTextoComparacion(item.codigo), item]))

  setInventariosBodega((actuales) => actuales.map((inventario) => {
    if (inventario.id !== inventarioId) return inventario
    const idsAplicados = new Set()
    const codigosAplicados = new Set()
    const siguientes = (inventario.items || [])
      .filter((item) => !idsEliminar.has(item.id))
      .map((item) => {
        const reemplazo = itemsPorId.get(item.id) || itemsPorCodigo.get(normalizarTextoComparacion(item.codigo))
        if (!reemplazo) return item
        if (reemplazo.id) idsAplicados.add(reemplazo.id)
        if (reemplazo.codigo) codigosAplicados.add(normalizarTextoComparacion(reemplazo.codigo))
        return reemplazo
      })

    items.forEach((item) => {
      const codigo = normalizarTextoComparacion(item.codigo)
      if ((item.id && idsAplicados.has(item.id)) || (codigo && codigosAplicados.has(codigo))) return
      siguientes.push(item)
    })
    siguientes.sort((a, b) => String(a.descripcion || '').localeCompare(String(b.descripcion || ''), 'es'))
    const resumen = siguientes.reduce((total, item) => ({
      entradas: total.entradas + Number(item.entradas || 0),
      salidas: total.salidas + Number(item.salidas || 0),
      saldoInicial: total.saldoInicial + Number(item.saldoInicial || 0),
      saldoFinal: total.saldoFinal + Number(item.saldoFinal || 0),
    }), { entradas: 0, salidas: 0, saldoInicial: 0, saldoFinal: 0 })
    return { ...inventario, items: siguientes, totalItems: siguientes.length, resumen }
  }))
}

async function refrescarItemsInventarioBodega({ inventarioId, ids = [], codigos = [] }) {
  const { items, error } = await cargarItemsInventarioBodegaSupabase({
    supabase,
    inventarioId,
    ids,
    codigos,
  })
  if (error) {
    console.error('No se pudieron refrescar los materiales modificados', error)
    return false
  }
  actualizarInventarioBodegaLocal({ inventarioId, items })
  return true
}

async function buscarMaterialesBodega(texto, soloConStock = false) {
  const inventarioActual = inventariosBodega.find((item) => item.id === inventarioBodegaSeleccionadoId) || inventariosBodega[0]
  if (!inventarioActual?.id) return []
  const { items, error } = await buscarMaterialesInventarioBodegaSupabase({
    supabase,
    inventarioId: inventarioActual.id,
    bodega: bodegaActiva,
    texto,
    soloConStock,
    limite: 100,
  })
  if (error) throw error
  return items
}

async function abrirBodega({ abrirSolicitudMaterial = false, datosSolicitud = null, seccion = null, alertaId = '' } = {}) {
  if (!puedeVerBodega) return
  if (seccion === 'mermas' && !puedeConsultarMermasBodega) return
  const seccionesMovimientosAdmin = ['recepcionar-material', 'material-recepcionado', 'despachar-material', 'material-despachado']
  if (seccionesMovimientosAdmin.includes(seccion) && !puedeAdministrarBodega) return
  const esSeccionAlternable = [...seccionesMovimientosAdmin, 'historial-vales', 'mermas', 'historial-correcciones', 'codigos-barra', 'mis-pedidos'].includes(seccion)
  const seccionSiguiente = esSeccionAlternable && seccionBodegaInicial?.nombre === seccion
    ? ''
    : seccion
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  cerrarVentanasEmergentes()
  setMostrarMenuAcciones(false)
  setAlertaBodegaInicialId(alertaId)
  setSeccionBodegaInicial(seccion === null ? null : { nombre: seccionSiguiente, id: Date.now() })
  if (abrirSolicitudMaterial) {
    setSolicitudMaterialBodegaInicial({
      id: Date.now(),
      proyecto: datosSolicitud?.proyecto || '',
      tipoModulo: datosSolicitud?.tipoModulo || '',
      serie: datosSolicitud?.serie || '',
    })
  }
  setMostrarBodega(true)
  if (seccionSiguiente === 'mermas') return
  if (seccionSiguiente === 'material-recepcionado') {
    await cargarRecepcionesBodega()
    return
  }
  if (seccionSiguiente === 'material-despachado') {
    await cargarDespachosBodega()
    return
  }
  await cargarSolicitantesValesBodega()
  await cargarInventariosBodega()
  await cargarAlertasBodega()
  await cargarRecepcionesBodega()
  if (perfil?.rol === 'electrico') await cargarMisPedidosBodega()
}

function abrirSolicitudMaterialDesdeModulo() {
  if (perfil?.rol !== 'electrico' || !moduloSeleccionado) return
  const datosSolicitud = {
    proyecto: moduloSeleccionado.proyecto || '',
    tipoModulo: moduloSeleccionado.tipo || '',
    serie: moduloSeleccionado.serie || '',
  }
  abrirBodega({ abrirSolicitudMaterial: true, datosSolicitud })
}

function periodoMesDesplazado(desplazamiento) {
  const hoy = new Date()
  const fecha = new Date(hoy.getFullYear(), hoy.getMonth() + desplazamiento, 1)
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`
}

function fechaLocalDesplazadaDias(desplazamiento) {
  const fecha = new Date()
  fecha.setDate(fecha.getDate() + desplazamiento)
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`
}

async function cargarProyeccionMateriales(inventariosDisponibles = inventariosBodega) {
  if (!puedeVerProyeccionMateriales) return
  const periodos = [-2, -1, 0].map(periodoMesDesplazado)
  const periodosFuturos = [1, 2, 3].map(periodoMesDesplazado)
  setPeriodosProyeccionMateriales(periodos)
  setPeriodosFuturosProyeccion(periodosFuturos)
  setCargandoProyeccionMateriales(true)
  setErrorProyeccionMateriales('')

  const inventarioActual = inventariosDisponibles.find((item) => item.id === inventarioBodegaSeleccionadoId) || inventariosDisponibles[0]
  const bodegaActual = obtenerBodegaInventario(inventarioActual)
  const { resumen, error: errorResumen } = await cargarResumenOperacionalMensual({
    supabase,
    periodos: periodos.map((periodo) => periodo.replace('-', '/')),
    bodega: bodegaActual,
  })

  if (!errorResumen && resumen.length > 0) {
    setResumenProyeccionMateriales(resumen)
    setPedidosProyeccionMateriales([])
    setCargandoProyeccionMateriales(false)
    return
  }

  setResumenProyeccionMateriales([])
  if (errorResumen) console.warn('La tabla resumen mensual aún no está disponible; se usará el historial paginado.', errorResumen)

  const { pedidos, error } = await cargarPedidosEntregadosBodegaPorRango({
    supabase,
    bodega: bodegaActiva,
    fechaInicio: `${periodos[0]}-01`,
    fechaFin: fechaLocalDesplazadaDias(1),
  })
  setCargandoProyeccionMateriales(false)
  if (error) {
    setPedidosProyeccionMateriales([])
    setErrorProyeccionMateriales(`No se pudo calcular la proyección: ${error.message}`)
    return
  }

  setPedidosProyeccionMateriales(
    bodegaActual
      ? pedidos.filter((pedido) => (
          normalizarBodega(pedido.bodega) || obtenerBodegaDesdeObservacion(pedido.observacion)
        ) === bodegaActual)
      : pedidos
  )
}

async function abrirProyeccionMateriales() {
  if (!puedeVerProyeccionMateriales) return
  cerrarVentanasEmergentes()
  setMostrarMenuAcciones(false)
  setMostrarProyeccionMateriales(true)
  const inventariosDisponibles = inventariosBodega.length > 0 ? inventariosBodega : await cargarInventariosBodega()
  await cargarProyeccionMateriales(inventariosDisponibles)
}

async function leerInventarioBodega() {
  if (!puedeAdministrarBodega || !archivoInventarioBodega) return

  setLeyendoInventarioBodega(true)
  try {
    const inventarios = await leerInventariosBodegaDesdeExcel(archivoInventarioBodega)
    if (inventarios.length === 0) {
      mostrarNotificacion('No se detectaron hojas de inventario con fecha en el nombre')
      return
    }

    const {
      error,
      etapa,
      inventarios: inventariosGuardados = [],
      duplicados: duplicadosDepurados = [],
    } = await guardarInventariosBodegaSupabase({
      supabase,
      inventarios,
      archivoNombre: archivoInventarioBodega?.name || '',
      cargadoPor: perfil?.nombre || perfil?.email || session?.user?.email || '',
      bodega: bodegaActiva,
    })

    if (error) {
      if (error.codigo === 'CODIGOS_DUPLICADOS_CON_CANTIDAD') {
        mostrarNotificacion(
          `No se pudo cargar el inventario porque contiene ${error.totalCodigos} código(s) duplicado(s) con cantidades:\n` +
          `${(error.codigos || []).join(', ')}\nEl inventario anterior se conservó sin cambios.`,
          { tipo: 'error', duracion: 12000 }
        )
      } else {
        mostrarNotificacion(`No se pudo guardar inventario de bodega (${etapa}): ${error.message}`, {
          tipo: 'error',
          duracion: 8000,
        })
      }
      return
    }

    const inventariosFinales = inventariosGuardados.length > 0 ? inventariosGuardados : inventarios
    localStorage.setItem('inventariosBodega', JSON.stringify(inventariosFinales))
    const totalItemsImportados = inventariosFinales.reduce((total, inventario) => total + Number(inventario.items?.length || 0), 0)
    mostrarNotificacion(
      duplicadosDepurados.length > 0
        ? `Se guardaron ${inventariosFinales.length} inventarios (${totalItemsImportados.toLocaleString('es-CL')} materiales). ` +
          `Se omitieron ${duplicadosDepurados.length} código(s) duplicado(s) sin cantidades: ` +
          duplicadosDepurados.map((item) => item.codigo).join(', ')
        : `Se guardaron ${inventariosFinales.length} inventarios de bodega (${totalItemsImportados.toLocaleString('es-CL')} materiales)`,
      duplicadosDepurados.length > 0
        ? { tipo: 'advertencia', duracion: 10000 }
        : undefined
    )
    setArchivoInventarioBodega(null)
    await cargarInventariosBodega({
      fecha: inventariosFinales[0]?.fecha || '',
      hoja: inventariosFinales[0]?.hoja || '',
    })
  } catch (error) {
    console.error(error)
    mostrarNotificacion(error.message || 'No se pudo leer el inventario de bodega')
  } finally {
    setLeyendoInventarioBodega(false)
  }
}

function abrirExportacionInventarioBodega() {
  if (!puedeExportarInventarioBodega) return
  const inventarioActual = inventariosBodega.find((item) => item.id === inventarioBodegaSeleccionadoId) || inventariosBodega[0]
  if (!inventarioActual?.items?.length) {
    mostrarNotificacion('No hay inventario para exportar.')
    return
  }
  setInventarioParaExportar(inventarioActual)
}

async function exportarInventarioBodegaActual(inventario, soloConStock) {
  if (!puedeExportarInventarioBodega || !inventario?.items?.length) return
  setInventarioParaExportar(null)
  try {
    await exportarInventarioBodegaExcel(inventario, { soloConStock })
  } catch (error) {
    mostrarNotificacion('No se pudo exportar el inventario: ' + error.message)
  }
}

async function corregirInventarioBodega({ item, nuevoSaldo, nuevoCodigo, nuevaDescripcion, motivo }) {
  if (perfil?.rol !== 'admin' || !item?.id) return false

  const saldoActual = Number(item.saldoFinal || 0)
  const saldoCorregido = Number(nuevoSaldo)
  const codigoActual = String(item.codigo || '').trim()
  const codigoCorregido = String(nuevoCodigo || '').trim()
  const descripcionActual = String(item.descripcion || '').trim()
  const descripcionCorregida = String(nuevaDescripcion || '').trim()
  const motivoLimpio = String(motivo || '').trim()
  const cambiaSaldo = saldoCorregido !== saldoActual
  const cambiaCodigo = codigoCorregido !== codigoActual
  const cambiaDescripcion = descripcionCorregida !== descripcionActual

  if (!Number.isFinite(saldoCorregido) || saldoCorregido < 0) {
    mostrarNotificacion('El saldo corregido debe ser un número igual o mayor que cero')
    return false
  }
  if (descripcionCorregida.length < 3) {
    mostrarNotificacion('La descripción debe tener al menos 3 caracteres')
    return false
  }
  if (codigoCorregido.length < 2) {
    mostrarNotificacion('El código bodega debe tener al menos 2 caracteres')
    return false
  }
  if (!cambiaSaldo && !cambiaCodigo && !cambiaDescripcion) {
    mostrarNotificacion('No se detectaron cambios en el código, la descripción ni el saldo')
    return false
  }
  if (motivoLimpio.length < 5) {
    mostrarNotificacion('Indica el motivo de la corrección (mínimo 5 caracteres)')
    return false
  }

  const diferencia = saldoCorregido - saldoActual
  const detalleSaldo = cambiaSaldo
    ? `Saldo actual: ${saldoActual.toLocaleString('es-CL')}\n` +
      `Saldo corregido: ${saldoCorregido.toLocaleString('es-CL')}\n` +
      `Diferencia: ${diferencia > 0 ? '+' : ''}${diferencia.toLocaleString('es-CL')}\n`
    : ''
  const detalleDescripcion = cambiaDescripcion
    ? `Descripción actual: ${descripcionActual}\n` +
      `Descripción nueva: ${descripcionCorregida}\n`
    : ''
  const detalleCodigo = cambiaCodigo
    ? `Código actual: ${codigoActual}\n` +
      `Código nuevo: ${codigoCorregido}\n`
    : ''
  const confirmado = window.confirm(
    `¿Confirmar corrección de inventario?\n\n` +
    detalleCodigo +
    detalleDescripcion +
    detalleSaldo +
    `\n` +
    `Motivo: ${motivoLimpio}`
  )
  if (!confirmado) return false

  setGuardandoCorreccionInventario(true)
  const { data, error } = await corregirInventarioBodegaSupabase({
    supabase,
    itemId: item.id,
    nuevoSaldo: saldoCorregido,
    nuevoCodigo: codigoCorregido,
    nuevaDescripcion: descripcionCorregida,
    motivo: motivoLimpio,
  })
  setGuardandoCorreccionInventario(false)

  if (error || !data) {
    const detalleError = error?.code === '23505'
      ? `el código “${codigoCorregido}” ya existe en este inventario`
      : error?.code === 'PGRST202'
        ? 'falta instalar el historial de correcciones en Supabase'
        : (error?.message || 'sin permiso para modificar el material')
    mostrarNotificacion(`No se pudo corregir el inventario: ${detalleError}`)
    return false
  }

  const inventarioActual = inventariosBodega.find((inventario) => inventario.id === inventarioBodegaSeleccionadoId) || inventariosBodega[0]
  await Promise.all([
    refrescarItemsInventarioBodega({ inventarioId: inventarioActual?.id, ids: [item.id] }),
    cargarHistorialCorreccionesInventarioBodega(),
  ])
  const cambiosGuardados = [
    cambiaCodigo ? `código actualizado a “${codigoCorregido}”` : '',
    cambiaDescripcion ? `descripción actualizada a “${descripcionCorregida}”` : '',
    cambiaSaldo ? `saldo actualizado a ${saldoCorregido.toLocaleString('es-CL')}` : '',
  ].filter(Boolean).join(' y ')
  mostrarNotificacion(`Inventario corregido: ${item.codigo}, ${cambiosGuardados}`)
  return true
}

async function cargarHistorialCorreccionesInventarioBodega() {
  if (perfil?.rol !== 'admin') return []
  setCargandoHistorialCorreccionesInventario(true)
  const { correcciones, error } = await cargarHistorialCorreccionesInventarioBodegaSupabase({
    supabase,
    bodega: bodegaActiva,
    limite: 200,
  })
  setCargandoHistorialCorreccionesInventario(false)

  if (error) {
    setHistorialCorreccionesInventario([])
    mostrarNotificacion(
      error.code === '42P01'
        ? 'Falta instalar el historial de correcciones en Supabase'
        : `No se pudo cargar el historial de correcciones: ${error.message}`
    )
    return []
  }

  setHistorialCorreccionesInventario(correcciones)
  return correcciones
}

async function eliminarItemInventarioBodega(item) {
  if (perfil?.rol !== 'admin' || !item?.id) return false

  const saldoActual = Number(item.saldoFinal || 0)
  if (saldoActual !== 0) {
    mostrarNotificacion(
      `No se puede eliminar ${item.codigo}: primero debes dejar su saldo en 0 mediante una corrección, merma o despacho`
    )
    return false
  }

  const confirmado = window.confirm(
    `¿Eliminar este material del inventario?\n\n` +
    `${item.codigo} · ${item.descripcion}\n\n` +
    `Dejará de aparecer en el inventario y en la selección de materiales. Su historial anterior no será eliminado.`
  )
  if (!confirmado) return false

  setGuardandoCorreccionInventario(true)
  const { data, error } = await eliminarItemInventarioBodegaSupabase({
    supabase,
    itemId: item.id,
  })
  setGuardandoCorreccionInventario(false)

  if (error) {
    mostrarNotificacion('No se pudo eliminar el material del inventario: ' + error.message)
    return false
  }
  if (!data) {
    mostrarNotificacion('El material no se encontró o no tienes permiso para eliminarlo')
    return false
  }

  const inventarioActual = inventariosBodega.find((inventario) => inventario.id === inventarioBodegaSeleccionadoId) || inventariosBodega[0]
  actualizarInventarioBodegaLocal({ inventarioId: inventarioActual?.id, eliminarIds: [item.id] })
  mostrarNotificacion(`Material eliminado del inventario: ${item.codigo} · ${item.descripcion}`)
  return true
}

async function cargarPaginaMermasBodega(cursor) {
  if (!puedeConsultarMermasBodega) throw new Error('No tienes permiso para consultar las mermas.')
  const { error, ...pagina } = await cargarMermasInventarioBodegaSupabase({ supabase, bodega: bodegaActiva, cursor })
  if (error) throw error
  return pagina
}

async function descargarInformeMermas(periodo, rango) {
  if (!puedeConsultarMermasBodega) throw new Error('No tienes permiso para descargar este informe.')
  const { mermas, error } = await cargarMermasParaInforme({ supabase, bodega: bodegaActiva, ...rango })
  if (error) throw error
  if (!mermas.length) return false

  const { descargarInformeMermasExcel } = await import('./services/informeMermasExcel')
  await descargarInformeMermasExcel(mermas, { bodega: nombreBodegaActiva, planta: nombrePlantaActiva, periodo, ...rango })
  return true
}

async function cargarProximoNumeroMermaBodega() {
  setCargandoProximoNumeroMerma(true)
  const { numero, error } = await cargarProximoNumeroMermaBodegaSupabase({ supabase })
  setCargandoProximoNumeroMerma(false)

  if (error) {
    console.error(error)
    setProximoNumeroMermaBodega('')
    return ''
  }

  setProximoNumeroMermaBodega(numero)
  return numero
}

async function registrarMermaInventarioBodega(merma, filas = []) {
  if (!puedeAdministrarBodega && !puedeOperarComoBodega) return false

  const motivoLimpio = String(merma?.motivo || '').trim()
  if (motivoLimpio.length < 3) {
    mostrarNotificacion('Selecciona el motivo de la merma')
    return false
  }

  const inventarioActual = inventariosBodega.find((item) => item.id === inventarioBodegaSeleccionadoId)
    || inventariosBodega[0]
  const materiales = inventarioActual?.items || []
  const filasCompletas = (filas || []).filter((fila) => (
    String(fila.codigo || fila.descripcion || '').trim() || Number(fila.cantidad || 0) > 0
  ))

  if (filasCompletas.length === 0) {
    mostrarNotificacion('Agrega al menos un material a la merma')
    return false
  }

  const itemsAgrupados = new Map()
  const errores = []
  for (const fila of filasCompletas) {
    const material = materiales.find((item) => (
      normalizarTextoComparacion(item.codigo) === normalizarTextoComparacion(fila.codigo)
    )) || materiales.find((item) => (
      normalizarTextoComparacion(item.descripcion) === normalizarTextoComparacion(fila.descripcion)
    ))
    const cantidad = Number(fila.cantidad)

    if (!material?.id) {
      errores.push(`${fila.codigo || fila.descripcion || 'Material'}: no existe en el inventario activo`)
      continue
    }
    if (!Number.isFinite(cantidad) || cantidad <= 0) {
      errores.push(`${material.codigo}: cantidad inválida`)
      continue
    }

    const anterior = itemsAgrupados.get(material.id)
    itemsAgrupados.set(material.id, {
      material,
      cantidad: Number(anterior?.cantidad || 0) + cantidad,
    })
  }

  const items = Array.from(itemsAgrupados.values())
  for (const item of items) {
    const saldo = Number(item.material.saldoFinal || 0)
    if (item.cantidad > saldo) {
      errores.push(`${item.material.codigo}: merma ${item.cantidad.toLocaleString('es-CL')}, stock ${saldo.toLocaleString('es-CL')}`)
    }
  }

  if (errores.length > 0) {
    mostrarNotificacion('Revisa los materiales de la merma:\n' + errores.join('\n'))
    return false
  }

  const totalUnidades = items.reduce((total, item) => total + item.cantidad, 0)
  const detalle = items
    .slice(0, 8)
    .map((item) => `${item.material.codigo}: ${item.cantidad.toLocaleString('es-CL')} ${item.material.unidad || ''}`)
    .join('\n')

  const confirmado = window.confirm(
    `¿Confirmar registro de merma?\n\n` +
    `Materiales: ${items.length}\n` +
    `Cantidad total: ${totalUnidades.toLocaleString('es-CL')}\n` +
    `Motivo: ${motivoLimpio}\n\n${detalle}` +
    `${items.length > 8 ? `\n... y ${items.length - 8} material(es) más` : ''}`
  )
  if (!confirmado) return false

  setGuardandoMermaInventario(true)
  const { data, error } = await registrarMermasInventarioBodegaSupabase({
    supabase,
    items: items.map((item) => ({
      item_id: item.material.id,
      cantidad: item.cantidad,
    })),
    fecha: merma?.fecha || fechaActualLocalInput(),
    motivo: motivoLimpio,
    observacion: merma?.observacion,
  })
  setGuardandoMermaInventario(false)

  if (error) {
    mostrarNotificacion('No se pudo registrar la merma: ' + error.message)
    return false
  }

  await refrescarItemsInventarioBodega({
    inventarioId: inventarioActual.id,
    ids: items.map((item) => item.material.id),
  })
  mostrarNotificacion(
    `Merma N° ${data?.numero_documento || '-'} registrada: ${items.length} material(es) descontados del inventario`
  )
  return true
}

function obtenerMaterialesInventarioBodegaActual() {
  const inventarioActual = inventariosBodega.find((item) => item.id === inventarioBodegaSeleccionadoId) || inventariosBodega[0]
  return inventarioActual?.items || []
}

async function imprimirPedidosBodegaHoy() {
  if (!puedeVerPedidosBodegaHoy) return
  try {
    await exportarPedidosBodegaExcel(pedidosBodegaHoy, {
      modo: 'detalle',
      materialesInventario: obtenerMaterialesInventarioBodegaActual(),
    })
  } catch (error) {
    console.error(error)
    mostrarNotificacion('No se pudo generar el vale de bodega')
  }
}

function filtrarPedidosEntregadosParaImpresionGeneral(pedidos = []) {
  const pedidosEntregados = (pedidos || []).filter((pedido) => (
    String(pedido.estado_bodega || '').toLowerCase() === 'entregado'
  ))
  const pedidosPendientes = (pedidos || []).filter((pedido) => (
    String(pedido.estado_bodega || '').toLowerCase() !== 'entregado'
  ))

  if (pedidosPendientes.length > 0) {
    const confirmar = window.confirm(
      `Existen ${pedidosPendientes.length} pedidos no aprobados por bodega, ` +
      'los cuales no serán sumados a la impresión. ¿Desea imprimir de todas formas?'
    )
    if (!confirmar) return []
  }

  if (pedidosEntregados.length === 0) {
    mostrarNotificacion('No hay pedidos con entrega confirmada para imprimir')
    return []
  }

  return pedidosEntregados
}

async function imprimirPedidosBodegaHoyGeneral() {
  if (!puedeVerPedidosBodegaHoy) return
  try {
    const pedidosEntregados = filtrarPedidosEntregadosParaImpresionGeneral(pedidosBodegaHoy)
    if (pedidosEntregados.length === 0) return
    await exportarPedidosBodegaExcel(pedidosEntregados, {
      modo: 'general',
      materialesInventario: obtenerMaterialesInventarioBodegaActual(),
    })
  } catch (error) {
    console.error(error)
    mostrarNotificacion('No se pudo generar el vale general de bodega')
  }
}

async function imprimirHistorialValesBodega() {
  if (!puedeVerPedidosBodegaHoy) return
  try {
    await exportarPedidosBodegaExcel(historialValesBodega, {
      modo: 'detalle',
      materialesInventario: obtenerMaterialesInventarioBodegaActual(),
    })
  } catch (error) {
    console.error(error)
    mostrarNotificacion('No se pudo generar el vale de bodega del historial')
  }
}

async function imprimirHistorialValesBodegaGeneral() {
  if (!puedeVerPedidosBodegaHoy) return
  try {
    const pedidosEntregados = filtrarPedidosEntregadosParaImpresionGeneral(historialValesBodega)
    if (pedidosEntregados.length === 0) return
    await exportarPedidosBodegaExcel(pedidosEntregados, {
      modo: 'general',
      materialesInventario: obtenerMaterialesInventarioBodegaActual(),
    })
  } catch (error) {
    console.error(error)
    mostrarNotificacion('No se pudo generar el vale general de bodega del historial')
  }
}

async function guardarPedidoBodega(datosPedido, materialesPedido) {
  if (!puedeVerBodega) return false

  const pedido = {
    fecha: datosPedido?.fecha || new Date().toISOString().slice(0, 10),
    proyecto: String(datosPedido?.proyecto || '').trim(),
    tipoModulo: String(datosPedido?.tipoModulo || '').trim(),
    serie: String(datosPedido?.serie || datosPedido?.linea || '').trim(),
    bodega: bodegaActiva,
  }

  const retiraOtraPersona = perfil?.rol !== 'electrico' && datosPedido?.retira === '__otro__'
  const retiraSeleccionado = !retiraOtraPersona && solicitantesValeBodega.find((item) => (
    String(item.id || item.nombre) === String(datosPedido?.retira)
  ))

  pedido.retiraId = perfil?.rol === 'electrico'
    ? session?.user?.id || null
    : retiraSeleccionado?.id || null
  pedido.retiraNombre = perfil?.rol === 'electrico'
    ? perfil?.nombre || perfil?.email || session?.user?.email || ''
    : retiraOtraPersona
      ? String(datosPedido?.retiraOtro || '').trim()
      : retiraSeleccionado?.nombre || String(datosPedido?.retira || '').trim()

  const items = (materialesPedido || [])
    .map((item) => ({
      material_vale: String(item.codigo || item.descripcion || '').trim(),
      material_balance: String(item.descripcion || item.codigo || '').trim(),
      cantidad: Number(item.cantidad || 0),
    }))
    .filter((item) => item.material_balance && item.cantidad > 0)

  if (!pedido.fecha) {
    mostrarNotificacion('Debes ingresar la fecha del pedido')
    return false
  }

  if (!pedido.retiraNombre) {
    mostrarNotificacion(retiraOtraPersona
      ? 'Escribe el nombre de la persona que retira el material'
      : 'Debes seleccionar quién retira el material')
    return false
  }

  if (items.length === 0) {
    mostrarNotificacion('Debes ingresar al menos un material con cantidad')
    return false
  }

  const solicitudRequiereRevision = perfil?.rol === 'electrico'
  const observacionPedidoBase = [
    pedido.proyecto ? `Proyecto: ${pedido.proyecto}` : '',
    pedido.tipoModulo ? `Tipo modulo: ${pedido.tipoModulo}` : '',
    pedido.serie ? `Serie: ${pedido.serie}` : '',
    pedido.bodega ? `Bodega: ${pedido.bodega}` : '',
  ].filter(Boolean).join(' | ')
  const nombreCreadorPedido = perfil?.nombre || perfil?.email || session?.user?.email || 'usuario'
  const observacionPedido = agregarMarcaRevisionVale(
    observacionPedidoBase,
    solicitudRequiereRevision
      ? 'Revision: solicitado'
      : `Revision: aprobado por ${nombreCreadorPedido}`,
  )

  setGuardandoPedidoBodega(true)
  const { vale, error, etapa } = await guardarValeBodegaSupabase({
    supabase,
    bodega: pedido.bodega || bodegaActiva,
    fecha: pedido.fecha,
    archivoNombre: '',
    usuarioNombre: perfil?.nombre || perfil?.email || session?.user?.email || '',
    serie: pedido.serie,
    solicitanteId: pedido.retiraId,
    solicitanteNombre: pedido.retiraNombre,
    tipoIngreso: 'pedido_app',
    observacion: observacionPedido,
    estadoBodega: solicitudRequiereRevision ? 'solicitado' : 'pendiente',
    items,
  })
  setGuardandoPedidoBodega(false)

  if (error) {
    mostrarNotificacion(
      `No se pudo guardar el pedido como vale bodega${etapa ? ` (${etapa})` : ''}. ` +
      'Revisa que estén ejecutados los SQL de vales bodega. Detalle: ' +
      error.message
    )
    return false
  }

  mostrarNotificacion(
    solicitudRequiereRevision
      ? 'Solicitud de material enviada para revisión'
      : 'Pedido guardado como vale de bodega'
  )
  if (vale?.id) {
    void enviarEventoPush({ supabase, tipo: 'solicitud_material', recursoId: vale.id })
  }
  if (mostrarValesBodega && fechaValeBodega === pedido.fecha) {
    await cargarValesBodegaDia(pedido.fecha)
  }
  if (mostrarBalanceMateriales) {
    await cargarBalanceMateriales(fechaBalanceMateriales, rangoBalanceMateriales)
  }
  if (perfil?.rol === 'electrico') await cargarMisPedidosBodega()
  return true
}

async function guardarDevolucionBodega(datosDevolucion) {
  if (!puedeVerBodega) return false

  const fecha = datosDevolucion?.fecha || new Date().toISOString().slice(0, 10)
  const bodega = bodegaActiva
  const motivo = String(datosDevolucion?.motivo || '').trim()

  if (!fecha) {
    mostrarNotificacion('Debes ingresar la fecha de la devolución')
    return false
  }

  if (!bodega) {
    mostrarNotificacion('Debes seleccionar la bodega de la devolución')
    return false
  }

  if (!motivo) {
    mostrarNotificacion('Debes ingresar el motivo de la devolución')
    return false
  }

  const observacion = [
    'Devolución generada desde app',
    `Bodega: ${bodega}`,
    `Motivo: ${motivo}`,
  ].join(' | ')

  setGuardandoDevolucionBodega(true)
  const { error } = await supabase
    .from('vales_bodega')
    .insert([{
      fecha,
      serie: '',
      archivo_nombre: '',
      usuario_nombre: perfil?.nombre || perfil?.email || session?.user?.email || '',
      solicitante_id: null,
      solicitante_nombre: '',
      tipo_ingreso: 'devolucion_app',
      observacion,
    }])
  setGuardandoDevolucionBodega(false)

  if (error) {
    mostrarNotificacion(
      'No se pudo registrar la devolución. Revisa que estén ejecutados los SQL de vales bodega. Detalle: ' +
      error.message
    )
    return false
  }

  mostrarNotificacion('Devolución registrada')
  if (mostrarValesBodega && fechaValeBodega === fecha) {
    await cargarValesBodegaDia(fecha)
  }
  return true
}

async function guardarDevolucionBodegaConMateriales(datosDevolucion, materialesDevolucion) {
  if (!puedeVerBodega) return false

  const fecha = datosDevolucion?.fecha || new Date().toISOString().slice(0, 10)
  const bodega = String(datosDevolucion?.bodega || '').trim()
  const motivo = String(datosDevolucion?.motivo || '').trim()
  const items = (materialesDevolucion || [])
    .map((item) => ({
      material_vale: String(item.codigo || item.descripcion || '').trim(),
      material_balance: String(item.descripcion || item.codigo || '').trim(),
      cantidad: Number(item.cantidad || 0),
    }))
    .filter((item) => item.material_balance && item.cantidad > 0)

  if (!fecha) {
    mostrarNotificacion('Debes ingresar la fecha de la devolución')
    return false
  }

  if (!bodega) {
    mostrarNotificacion('Debes seleccionar la bodega de la devolución')
    return false
  }

  if (!motivo) {
    mostrarNotificacion('Debes ingresar el motivo de la devolución')
    return false
  }

  if (items.length === 0) {
    mostrarNotificacion('Debes ingresar al menos un material devuelto con cantidad')
    return false
  }

  const observacion = [
    'Devolución generada desde app',
    `Bodega: ${bodega}`,
    `Motivo: ${motivo}`,
  ].join(' | ')

  setGuardandoDevolucionBodega(true)
  const { error, etapa } = await guardarValeBodegaSupabase({
    supabase,
    bodega: bodega || bodegaActiva,
    fecha,
    archivoNombre: '',
    usuarioNombre: perfil?.nombre || perfil?.email || session?.user?.email || '',
    serie: '',
    solicitanteId: null,
    solicitanteNombre: '',
    tipoIngreso: 'devolucion_app',
    observacion,
    items,
  })
  setGuardandoDevolucionBodega(false)

  if (error) {
    mostrarNotificacion(
      `No se pudo registrar la devolución${etapa ? ` (${etapa})` : ''}. Revisa que estén ejecutados los SQL de vales bodega. Detalle: ` +
      error.message
    )
    return false
  }

  mostrarNotificacion('Devolución registrada')
  if (mostrarValesBodega && fechaValeBodega === fecha) {
    await cargarValesBodegaDia(fecha)
  }
  if (fecha === fechaActualLocalInput()) {
    await cargarAlertasBodega(fecha)
  }
  return true
}

async function entregarSolicitudBodega(alerta, opcionesEntrega = {}) {
  if (!puedeEntregarPedidosBodega || !alerta?.id) return false
  const { pedidoVigente, confirmaciones, sinEscaneo = false, descontarTodo = false } = opcionesEntrega
  if (pedidoVigente?.id !== alerta.id || !Array.isArray(confirmaciones)
    || (sinEscaneo ? confirmaciones.length > 0 || descontarTodo : confirmaciones.length === 0)) {
    mostrarNotificacion('Verifica el pedido y revisa el modo de entrega antes de cerrar el vale.')
    return false
  }
  const bodegaSolicitud = normalizarBodega(pedidoVigente.bodega) || obtenerBodegaDesdeObservacion(pedidoVigente.observacion)
  const inventarioActual = bodegaSolicitud
    ? inventariosBodega.find((item) => obtenerBodegaInventario(item) === bodegaSolicitud)
    : inventariosBodega.find((item) => item.id === inventarioBodegaSeleccionadoId) || inventariosBodega[0]

  if (!inventarioActual?.id) {
    mostrarNotificacion(
      bodegaSolicitud
        ? `No hay inventario cargado para bodega ${bodegaSolicitud}`
        : 'No hay inventario seleccionado para descontar material'
    )
    return false
  }

  setEntregandoSolicitudBodega(true)

  const { data: resultadoEntrega, error: errorEntrega } = await entregarPedidoBodegaTransaccional({
    supabase,
    valeId: pedidoVigente.id,
    inventarioId: inventarioActual.id,
    confirmaciones,
    sinEscaneo,
    descontarTodo,
    itemsEsperados: pedidoVigente.items,
  })

  setEntregandoSolicitudBodega(false)

  if (errorEntrega || !resultadoEntrega?.ok) {
    const detalle = errorEntrega?.message || 'Supabase no confirmó la entrega'
    const pedidoModificado = detalle.includes('PEDIDO_MODIFICADO')
    const funcionNoInstalada = errorEntrega?.code === 'PGRST202'

    mostrarNotificacion(
      pedidoModificado
        ? `El pedido no coincide con el detalle guardado. Se conservó el inventario sin cambios. Detalle: ${detalle.replace(/^.*PEDIDO_MODIFICADO:\s*/i, '')}`
        : funcionNoInstalada
          ? 'Falta activar en Supabase la entrega por cantidades confirmadas.'
          : `No se pudo entregar el pedido. No se aplicó ningún descuento. Detalle: ${detalle}`
    )
    await cargarAlertasBodega()
    return false
  }

  const datosEntrega = {
    estado_bodega: resultadoEntrega.estado_bodega || 'entregado',
    fecha_entrega_bodega: resultadoEntrega.fecha_entrega_bodega,
    entregado_por: resultadoEntrega.entregado_por || '',
  }

  mostrarNotificacion(
    resultadoEntrega.ya_entregado
      ? 'Este pedido ya había sido entregado; no se volvió a descontar inventario.'
      : sinEscaneo ? 'Vale cerrado sin escaneo. Se descontaron las cantidades del vale.'
        : descontarTodo ? 'Vale cerrado. Se descontaron todas las cantidades del vale.'
          : 'Vale cerrado. Solo se descontaron las cantidades escaneadas.'
  )
  setPedidosBodegaHoy((actuales) => actuales.map((vale) => (
    vale.id === pedidoVigente.id
      ? { ...vale, ...datosEntrega, items: resultadoEntrega.items || vale.items }
      : vale
  )))
  setAlertasBodega((actuales) => actuales.filter((vale) => vale.id !== pedidoVigente.id))
  setHistorialValesBodega((actuales) => actuales.map((vale) => vale.id === pedidoVigente.id
    ? { ...vale, ...datosEntrega, items: resultadoEntrega.items || vale.items }
    : vale))
  if (datosEntrega.fecha_entrega_bodega) {
    await recalcularResumenOperacionalPorFecha(datosEntrega.fecha_entrega_bodega)
  }
  await cargarInventariosBodega()
  await cargarAlertasBodega()
  return true
}

async function recepcionarDevolucionBodega(alerta) {
  if (!puedeOperarComoBodega || !alerta?.id) return false
  if (String(alerta.estado_bodega || '').toLowerCase() === 'entregado') {
    mostrarNotificacion('Esta devolución ya fue recepcionada')
    return true
  }

  const bodegaSolicitud = obtenerBodegaDesdeObservacion(alerta.observacion)
  const inventarioActual = bodegaSolicitud
    ? inventariosBodega.find((item) => obtenerBodegaInventario(item) === bodegaSolicitud)
    : inventariosBodega.find((item) => item.id === inventarioBodegaSeleccionadoId) || inventariosBodega[0]

  if (!inventarioActual?.id) {
    mostrarNotificacion(
      bodegaSolicitud
        ? `No hay inventario cargado para bodega ${bodegaSolicitud}`
        : 'No hay inventario seleccionado para recepcionar el material'
    )
    return false
  }

  const itemsDevolucion = alerta.items || []
  if (itemsDevolucion.length === 0) {
    mostrarNotificacion('La devolución no tiene materiales para recepcionar')
    return false
  }

  const actualizacionesPorItem = {}
  const itemsNoEncontrados = []

  for (const itemDevolucion of itemsDevolucion) {
    const itemInventario = buscarItemInventarioParaVale(inventarioActual, itemDevolucion)
    const nombre = itemDevolucion.material_balance || itemDevolucion.material_vale || 'Material'
    const cantidad = Number(itemDevolucion.cantidad || 0)

    if (!itemInventario?.id) {
      itemsNoEncontrados.push(nombre)
      continue
    }
    if (cantidad <= 0) continue

    const clave = itemInventario.id
    actualizacionesPorItem[clave] = actualizacionesPorItem[clave] || {
      itemInventario,
      cantidad: 0,
      itemsVale: [],
    }
    actualizacionesPorItem[clave].cantidad += cantidad
    actualizacionesPorItem[clave].itemsVale.push({ id: itemDevolucion.id, cantidad })
  }

  if (itemsNoEncontrados.length > 0) {
    mostrarNotificacion(`No se puede recepcionar: estos materiales no existen en el inventario seleccionado: ${itemsNoEncontrados.join(', ')}`)
    return false
  }

  const actualizaciones = Object.values(actualizacionesPorItem)
  if (actualizaciones.length === 0) {
    mostrarNotificacion('No hay cantidades válidas para recepcionar')
    return false
  }

  const totalUnidades = actualizaciones.reduce((total, item) => total + Number(item.cantidad || 0), 0)
  const confirmado = window.confirm(
    `¿Confirmar la recepción de ${totalUnidades.toLocaleString('es-CL')} unidades? El material se sumará al inventario ${inventarioActual.nombre || bodegaSolicitud || 'seleccionado'}.`
  )
  if (!confirmado) return false

  setRecepcionandoDevolucionBodega(true)
  const { data: resultado, error } = await recepcionarDevolucionBodegaTransaccional({
    supabase,
    valeId: alerta.id,
    inventarioId: inventarioActual.id,
    actualizaciones,
    itemsEsperados: itemsDevolucion,
  })
  setRecepcionandoDevolucionBodega(false)

  if (error || !resultado?.ok) {
    const detalle = error?.message || 'Supabase no confirmó la recepción'
    const devolucionModificada = detalle.includes('DEVOLUCION_MODIFICADA')
    const funcionNoInstalada = error?.code === 'PGRST202'
    mostrarNotificacion(
      devolucionModificada
        ? 'La devolución cambió mientras se procesaba. El inventario no fue modificado; actualiza el detalle e inténtalo nuevamente.'
        : funcionNoInstalada
          ? 'Falta instalar la recepción segura en Supabase. Ejecuta el archivo supabase_devoluciones_bodega_recepcion.sql.'
          : `No se pudo recepcionar la devolución. El inventario no fue modificado. Detalle: ${detalle}`
    )
    await cargarAlertasBodega()
    return false
  }

  const datosRecepcion = {
    estado_bodega: resultado.estado_bodega || 'entregado',
    fecha_entrega_bodega: resultado.fecha_entrega_bodega,
    entregado_por: resultado.entregado_por || '',
  }
  mostrarNotificacion(
    resultado.ya_recepcionada
      ? 'Esta devolución ya había sido recepcionada; no se volvió a sumar al inventario.'
      : 'Devolución recepcionada y material sumado al inventario'
  )
  setDevolucionesBodegaHoy((actuales) => actuales.map((vale) => (
    vale.id === alerta.id ? { ...vale, ...datosRecepcion } : vale
  )))
  setAlertasBodega((actuales) => actuales.filter((vale) => vale.id !== alerta.id))
  await refrescarItemsInventarioBodega({
    inventarioId: inventarioActual.id,
    ids: actualizaciones.map((item) => item.itemInventario.id),
  })
  await cargarAlertasBodega()
  return true
}

async function denegarSolicitudBodega(alerta) {
  if ((!puedeOperarComoBodega && !puedeRevisarSolicitudesBodega) || !alerta?.id) return false
  const estadoActual = String(alerta.estado_bodega || '').toLowerCase()
  if (estadoActual === 'entregado') {
    mostrarNotificacion('No se puede denegar un pedido ya entregado')
    return false
  }
  if (estadoActual === 'denegado') {
    mostrarNotificacion('Este pedido ya fue denegado')
    return true
  }

  const motivo = window.prompt('Motivo para denegar el pedido:', '')
  if (motivo === null) return false

  const confirmado = window.confirm('¿Confirmar denegación del pedido? No se descontará inventario.')
  if (!confirmado) return false

  setEntregandoSolicitudBodega(true)
  const marcaDenegacion = [
    `Denegado por ${puedeRevisarSolicitudesBodega ? 'revisión' : 'bodega'}: ${perfil?.nombre || perfil?.email || session?.user?.email || 'usuario'}`,
    motivo.trim() ? `Motivo denegación: ${motivo.trim()}` : '',
  ].filter(Boolean).join(' | ')
  const observacionActualizada = agregarMarcaObservacionVale(alerta.observacion, marcaDenegacion)
  const datosDenegacion = {
    estado_bodega: 'denegado',
    fecha_entrega_bodega: new Date().toISOString(),
    entregado_por: perfil?.nombre || perfil?.email || session?.user?.email || '',
    observacion: observacionActualizada,
  }

  const { error } = await supabase
    .from('vales_bodega')
    .update(datosDenegacion)
    .eq('id', alerta.id)

  setEntregandoSolicitudBodega(false)

  if (error) {
    mostrarNotificacion('No se pudo denegar el pedido: ' + error.message)
    await cargarAlertasBodega()
    return false
  }

  mostrarNotificacion('Pedido denegado')
  const pedidoActualizado = { ...alerta, ...datosDenegacion }
  setPedidosBodegaHoy((actuales) => actuales.map((vale) => (
    vale.id === alerta.id ? pedidoActualizado : vale
  )))
  setAlertasBodega((actuales) => actuales.filter((vale) => vale.id !== alerta.id))
  await cargarAlertasBodega()
  return true
}

async function aprobarSolicitudBodega(alerta) {
  if (!puedeRevisarSolicitudesBodega || !alerta?.id) return false
  const estadoActual = String(alerta.estado_bodega || '').toLowerCase()

  if (estadoActual !== 'solicitado' && !esSolicitudPendienteRevisionBodega(alerta)) {
    mostrarNotificacion('Este pedido ya fue aprobado o cerrado')
    return true
  }

  setEntregandoSolicitudBodega(true)
  const marcaAprobacion = `Revision: aprobado por ${perfil?.nombre || perfil?.email || session?.user?.email || 'usuario'}`
  const observacionActualizada = agregarMarcaRevisionVale(alerta.observacion, marcaAprobacion)
  const datosAprobacion = {
    estado_bodega: 'pendiente',
    observacion: observacionActualizada,
  }

  const { data: valeAprobado, error } = await supabase
    .from('vales_bodega')
    .update(datosAprobacion)
    .eq('id', alerta.id)
    .select('id')
    .maybeSingle()

  setEntregandoSolicitudBodega(false)

  if (error || !valeAprobado) {
    mostrarNotificacion('No se pudo aprobar la solicitud: ' + (error?.message || 'Bodega no confirmó el cambio. Actualiza y vuelve a intentar.'))
    await cargarAlertasBodega()
    return false
  }

  mostrarNotificacion('Solicitud aprobada y enviada a bodega')
  const pedidoActualizado = { ...alerta, ...datosAprobacion }
  setPedidosBodegaHoy((actuales) => actuales.map((vale) => (
    vale.id === alerta.id ? pedidoActualizado : vale
  )))
  setAlertasBodega((actuales) => actuales.filter((vale) => vale.id !== alerta.id))
  await cargarAlertasBodega()
  return true
}

function construirAjustesInventarioPorEdicionVale({
  inventarioActual,
  itemsAnteriores = [],
  itemsNuevos = [],
}) {
  const ajustesPorItem = {}
  const itemsSinDescuento = []

  const acumular = (itemSolicitud, factor) => {
    const nombreSolicitud = itemSolicitud.material_balance || itemSolicitud.material_vale || ''
    const codigoSolicitud = String(itemSolicitud.material_vale || '').trim()
    const cantidad = Number(itemSolicitud.cantidad || 0)
    if (cantidad <= 0) return

    if (!esCodigoBodegaDescontable(codigoSolicitud)) {
      if (factor > 0) itemsSinDescuento.push(nombreSolicitud || codigoSolicitud || 'Material sin código')
      return
    }

    const itemInventario = buscarItemInventarioParaVale(inventarioActual, itemSolicitud)
    if (!itemInventario?.id) {
      if (factor > 0) itemsSinDescuento.push(`${nombreSolicitud || codigoSolicitud || 'Material'} (no encontrado en inventario)`)
      return
    }

    const clave = itemInventario.id
    ajustesPorItem[clave] = ajustesPorItem[clave] || {
      itemInventario,
      deltaSalidas: 0,
    }
    ajustesPorItem[clave].deltaSalidas += factor * cantidad
  }

  itemsAnteriores.forEach((item) => acumular(item, -1))
  itemsNuevos.forEach((item) => acumular(item, 1))

  const ajustes = Object.values(ajustesPorItem)
    .filter((ajuste) => Math.abs(Number(ajuste.deltaSalidas || 0)) > 0)
    .map((ajuste) => {
      const salidasActuales = Number(ajuste.itemInventario.salidas || 0)
      const saldoActual = Number(ajuste.itemInventario.saldoFinal || 0)
      const deltaSalidas = Number(ajuste.deltaSalidas || 0)
      return {
        itemInventario: ajuste.itemInventario,
        nuevasSalidas: Math.max(0, salidasActuales + deltaSalidas),
        nuevoSaldoFinal: saldoActual - deltaSalidas,
      }
    })

  return { ajustes, itemsSinDescuento }
}

async function aplicarAjustesInventarioBodega(ajustes = []) {
  for (const ajuste of ajustes) {
    const { error } = await supabase
      .from('bodega_inventario_items')
      .update({
        salidas: ajuste.nuevasSalidas,
        saldo_final: ajuste.nuevoSaldoFinal,
      })
      .eq('id', ajuste.itemInventario.id)

    if (error) return { error }
  }

  return { error: null }
}

async function editarSolicitudBodega(alerta, itemsEditados, datosValeEditados = null) {
  const editaMateriales = Array.isArray(itemsEditados)
  const editaDatosVale = Boolean(datosValeEditados)
  if (!alerta?.id || (!editaMateriales && !editaDatosVale)) return false
  if (editaMateriales && !puedeEditarPedidosBodega) return false
  if (editaDatosVale && !puedeEditarDatosValeBodega) return false
  const pedidoEntregado = String(alerta.estado_bodega || '').toLowerCase() === 'entregado'

  if (editaMateriales && pedidoEntregado && !puedeEditarPedidosEntregadosBodega) {
    mostrarNotificacion('Solo admin puede editar pedidos ya entregados')
    return false
  }
  if (editaMateriales && (alerta.entrega_registrada || alerta.tiene_devoluciones_vinculadas || alerta.vale_origen_id)) {
    return { error: 'El detalle de este vale está protegido. Registra una devolución o solicita anularlo.' }
  }

  const items = (editaMateriales ? itemsEditados : (alerta.items || []))
    .map((item) => ({
      id: item.id,
      material_vale: String(item.material_vale || item.material_balance || '').trim(),
      material_balance: String(item.material_balance || item.material_vale || '').trim(),
      cantidad: Number(item.cantidad || 0),
    }))
    .filter((item) => item.material_balance && item.cantidad > 0)

  if (items.length === 0) {
    mostrarNotificacion('Debes dejar al menos un material con cantidad')
    return false
  }

  let ajustesInventario = []
  let itemsSinDescuento = []

  if (pedidoEntregado && editaMateriales) {
    const bodegaSolicitud = obtenerBodegaDesdeObservacion(alerta.observacion)
    const inventarioActual = bodegaSolicitud
      ? inventariosBodega.find((item) => obtenerBodegaInventario(item) === bodegaSolicitud)
      : inventariosBodega.find((item) => item.id === inventarioBodegaSeleccionadoId) || inventariosBodega[0]

    if (!inventarioActual?.id) {
      mostrarNotificacion(
        bodegaSolicitud
          ? `No hay inventario cargado para bodega ${bodegaSolicitud}`
          : 'No hay inventario seleccionado para corregir el descuento'
      )
      return false
    }

    const calculo = construirAjustesInventarioPorEdicionVale({
      inventarioActual,
      itemsAnteriores: alerta.items || [],
      itemsNuevos: items,
    })
    ajustesInventario = calculo.ajustes
    itemsSinDescuento = calculo.itemsSinDescuento

    const confirmado = window.confirm(
      `Este pedido ya fue entregado.\n\n` +
      `Al guardar, la app restaurará el descuento anterior y aplicará el nuevo descuento de inventario.\n\n` +
      `¿Confirmar corrección del pedido entregado?`
    )
    if (!confirmado) return false
  }

  const valeEditado = editaDatosVale
    ? {
        ...alerta,
        serie: String(datosValeEditados.serie || '').trim(),
        observacion: actualizarDatosObservacionVale(alerta.observacion, datosValeEditados),
      }
    : alerta

  const originales = new Map((alerta.items || []).map((item) => [item.id, item]))
  const soloAjustaCantidades = editaMateriales && !editaDatosVale && puedeEntregarPedidosBodega
    && String(alerta.estado_bodega || '').toLowerCase() === 'pendiente'
    && items.length === originales.size && items.every((item) => {
      const original = originales.get(item.id)
      return item.id && original
        && item.material_vale === String(original.material_vale || original.material_balance || '').trim()
        && item.material_balance === String(original.material_balance || original.material_vale || '').trim()
    })
  const resultadoEdicion = editaDatosVale && !editaMateriales
    ? await actualizarDatosValeBodegaSupabase({
        supabase,
        valeId: valeEditado.id,
        serie: valeEditado.serie,
        observacion: valeEditado.observacion,
      })
    : soloAjustaCantidades
      ? await ajustarCantidadesValePendiente({ supabase, vale: alerta, items })
      : await actualizarItemsValeBodegaSupabase({
        supabase,
        vale: valeEditado,
        items,
      })
  const { error, etapa } = resultadoEdicion
  const itemsGuardados = resultadoEdicion.items || (editaDatosVale
    ? (alerta.items || []).map((item) => ({ ...item, serie: valeEditado.serie }))
    : null)

  if (error) {
    mostrarNotificacion(`No se pudo editar el pedido${etapa ? ` (${etapa})` : ''}: ${error.message}`)
    return { error: `${etapa ? `${etapa}: ` : ''}${error.message}` }
  }

  if (pedidoEntregado && editaMateriales && ajustesInventario.length > 0) {
    const { error: errorInventario } = await aplicarAjustesInventarioBodega(ajustesInventario)
    if (errorInventario) {
      mostrarNotificacion('El pedido se editó, pero no se pudo corregir inventario: ' + errorInventario.message)
      await cargarInventariosBodega()
      await cargarAlertasBodega()
      return false
    }
  }

  const marcaEdicion = puedeOperarComoBodega
    ? `Modificado por bodega: ${perfil?.nombre || perfil?.email || session?.user?.email || 'bodega'}`
    : ''
  const observacionActualizada = marcaEdicion
    ? agregarMarcaObservacionVale(valeEditado.observacion, marcaEdicion)
    : valeEditado.observacion
  const { error: errorMarcaEdicion } = marcaEdicion
    ? await supabase
      .from('vales_bodega')
      .update({ observacion: observacionActualizada })
      .eq('id', alerta.id)
    : { error: null }

  const observacionFinal = errorMarcaEdicion ? valeEditado.observacion : observacionActualizada
  const pedidoActualizado = {
    ...valeEditado,
    ...(resultadoEdicion.vale || {}),
    observacion: observacionFinal,
    items: itemsGuardados || items,
  }
  setPedidosBodegaHoy((actuales) => actuales.map((vale) => (
    vale.id === alerta.id ? pedidoActualizado : vale
  )))
  setAlertasBodega((actuales) => actuales.map((vale) => (
    vale.id === alerta.id ? pedidoActualizado : vale
  )))
  mostrarNotificacion(
    errorMarcaEdicion
      ? 'Pedido actualizado, pero no se pudo marcar como editado'
      : pedidoEntregado && editaMateriales
        ? `Pedido entregado corregido. Inventario recalculado${itemsSinDescuento.length > 0 ? `; ${itemsSinDescuento.length} ítems sin descuento.` : '.'}`
        : editaDatosVale && !editaMateriales
          ? 'Datos del vale actualizados correctamente'
          : 'Pedido actualizado correctamente'
  )
  if (pedidoEntregado && editaMateriales) {
    await recalcularResumenOperacionalPorFecha(alerta.fecha_entrega_bodega || alerta.fecha)
  }
  if (pedidoEntregado && editaMateriales) await cargarInventariosBodega()
  await cargarAlertasBodega()
  return pedidoActualizado
}

function fechaInicialProtocoloManual() {
  return obtenerFechaInicialProtocoloManual({
    fechaProtocolosMensuales,
    rangoProtocolosMensuales,
    obtenerRangoFechasProtocolos,
  })
}

function abrirIngresoManualProtocolo() {
  if (!puedeVerProtocolosMensualesPlanta || !puedeEditarProtocolosMensuales) return

  const fecha = fechaInicialProtocoloManual()
  const moduloManual = crearModuloManualProtocolo({
    fecha,
    responsable: perfil?.nombre || '',
  })

  setModuloSeleccionado(moduloManual)
  setFormulariosElectricos((actuales) => ({
    ...actuales,
    [moduloManual.id]: {},
  }))
  setDatosProtocoloEntrega(moduloManual.protocolo_entrega)
  setResponsableProtocolo(perfil?.nombre || '')
  setProtocoloSoloLecturaBusqueda(false)
  setProtocoloDesdeHistorial(false)
  setProtocoloManualMensual(true)
  setMostrarProtocoloEntrega(true)
}

async function guardarIdOtProtocoloMensual(registro, valor) {
  if (!puedeVerProtocolosMensualesPlanta || !puedeEditarProtocolosMensuales || !registro?.id) return

  const valorIdOt = String(valor ?? '').trim()

  const {
    data: registroGuardado,
    error,
    mensaje,
    registroActual,
    protocoloActualizado,
    tablaDestino,
  } = await guardarIdOtProtocoloMensualSupabase({
    supabase,
    registro,
    valorIdOt,
  })

  if (error) {
    mostrarNotificacion(mensaje || ('No se pudo guardar el ID OT: ' + error.message))
    return
  }

  if (!registroGuardado) {
    mostrarNotificacion(`No se pudo confirmar el guardado del ID OT en ${tablaDestino}. Revisa permisos/RLS de Supabase para actualizar esa tabla.`)
    return
  }

  const idOtConfirmado = String(registroGuardado.id_ot ?? registroGuardado.protocolo_entrega?.id_ot ?? registroGuardado.protocolo_entrega?.idOt ?? '').trim()

  if (idOtConfirmado !== valorIdOt) {
    mostrarNotificacion(`Supabase no confirmó el ID OT en ${tablaDestino}. Valor recibido: ${idOtConfirmado || 'vacío'}`)
    return
  }

  const registroConfirmado = {
    ...registroActual,
    ...registroGuardado,
    id_ot: valorIdOt,
    protocolo_entrega: registroGuardado.protocolo_entrega || protocoloActualizado,
  }

  setProtocolosMensuales((actuales) => actuales.map((item) => (
    item.origen === registro.origen && (
      item.id === registro.id ||
      item.id === registroConfirmado.id
    )
      ? { ...item, ...registroConfirmado, id_ot: valorIdOt, idOt: valorIdOt, protocolo_entrega: registroConfirmado.protocolo_entrega || protocoloActualizado }
      : item
  )))
  setIdOtEnEdicion(null)
  setIdsOtEnEdicion(['', '', ''])
  mostrarNotificacion('ID OT guardado')
}

async function guardarNotaAlertaProtocoloMensual(registro) {
  if (!puedeVerProtocolosMensualesPlanta || !puedeEditarProtocolosMensuales || !registro?.id) return

  const textoActual = registro.notaAlertaMensual || registro.protocolo_entrega?.nota_alerta_mensual || ''
  const nota = window.prompt('Ingrese la nota de alerta del protocolo:', textoActual)

  if (nota === null) return

  const notaAlerta = nota.trim()
  const {
    data: registroGuardado,
    error,
    mensaje,
    registroActual,
    protocoloActualizado,
    tablaDestino,
  } = await guardarNotaAlertaProtocoloMensualSupabase({
    supabase,
    registro,
    notaAlerta,
  })

  if (error) {
    mostrarNotificacion(mensaje || ('No se pudo guardar la alerta: ' + error.message))
    return
  }

  if (!registroGuardado) {
    mostrarNotificacion(`No se pudo confirmar el guardado de la alerta en ${tablaDestino}.`)
    return
  }

  const registroConfirmado = {
    ...registroActual,
    ...registroGuardado,
    protocolo_entrega: registroGuardado.protocolo_entrega || protocoloActualizado,
  }

  setProtocolosMensuales((actuales) => actuales.map((item) => (
    item.origen === registro.origen && (
      item.id === registro.id ||
      item.id === registroConfirmado.id
    )
      ? {
        ...item,
        ...registroConfirmado,
        protocolo_entrega: registroConfirmado.protocolo_entrega || protocoloActualizado,
        notaAlertaMensual: notaAlerta,
      }
      : item
  )))
  mostrarNotificacion(notaAlerta ? 'Alerta guardada' : 'Alerta eliminada')
}

async function buscarProtocoloDuplicado({ serie, fecha, origenActual = '', idActual = '' }) {
  const serieNormalizada = String(serie || '').trim()
  const fechaNormalizada = fechaParaInput(fecha)
  if (!serieNormalizada || !fechaNormalizada) return null

  const inicio = `${fechaNormalizada}T00:00:00`
  const fin = new Date(`${fechaNormalizada}T00:00:00`)
  fin.setDate(fin.getDate() + 1)
  const finTexto = fin.toISOString().slice(0, 19)

  const consultas = [
    {
      origen: 'actual',
      respuesta: supabase
        .from('modulos')
        .select('id, serie, fecha_prueba_electrica')
        .ilike('serie', serieNormalizada)
        .gte('fecha_prueba_electrica', inicio)
        .lt('fecha_prueba_electrica', finTexto),
    },
    {
      origen: 'historial',
      respuesta: supabase
        .from('historial_modulos')
        .select('id, serie, fecha_prueba_electrica')
        .ilike('serie', serieNormalizada)
        .gte('fecha_prueba_electrica', inicio)
        .lt('fecha_prueba_electrica', finTexto),
    },
    {
      origen: 'manual',
      respuesta: supabase
        .from('protocolos_manuales')
        .select('id, serie, fecha_prueba_electrica')
        .ilike('serie', serieNormalizada)
        .gte('fecha_prueba_electrica', inicio)
        .lt('fecha_prueba_electrica', finTexto),
    },
  ]

  const respuestas = await Promise.all(consultas.map((consulta) => consulta.respuesta))

  for (let indice = 0; indice < respuestas.length; indice += 1) {
    const respuesta = respuestas[indice]
    if (respuesta.error) {
      if (respuesta.error.message?.includes('protocolos_manuales')) continue
      throw respuesta.error
    }

    const origen = consultas[indice].origen
    const duplicado = (respuesta.data || []).find((item) => !(
      origen === origenActual && String(item.id) === String(idActual)
    ))

    if (duplicado) return { ...duplicado, origen }
  }

  return null
}

async function eliminarProtocoloMensual(registro) {
  if (!puedeEliminarProtocolosMensuales || !registro?.id) return

  if (registro.origen === 'actual') {
    const confirmadoActual = window.confirm(
      `¿Eliminar el protocolo de la serie ${registro.serie || ''} con fecha ${formatearFecha(registro.fecha_prueba_electrica) || ''}? El módulo seguirá activo en el tablero.`
    )

    if (!confirmadoActual) return

    const { error } = await limpiarProtocoloModuloActivo({
      supabase,
      id: registro.id,
    })

    if (error) {
      mostrarNotificacion('No se pudo eliminar el protocolo: ' + error.message)
      return
    }

    setProtocolosMensuales((actuales) => actuales.filter((item) => !(
      item.origen === registro.origen && item.id === registro.id
    )))
    mostrarNotificacion('Protocolo eliminado. El módulo sigue activo.')
    return
  }

  const confirmado = window.confirm(
    `¿Eliminar el protocolo de la serie ${registro.serie || ''} con fecha ${formatearFecha(registro.fecha_prueba_electrica) || ''}?`
  )

  if (!confirmado) return

  const { error } = await eliminarRegistroProtocoloMensual({
    supabase,
    origen: registro.origen,
    id: registro.id,
  })

  if (error) {
    mostrarNotificacion('No se pudo eliminar el protocolo: ' + error.message)
    return
  }

  setProtocolosMensuales((actuales) => actuales.filter((item) => !(
    item.origen === registro.origen && item.id === registro.id
  )))
  mostrarNotificacion('Protocolo eliminado')
}

function actualizarPrecioMaterial(material, tipo, valor) {
  const setter = tipo === 'compra'
    ? setPreciosCompraMateriales
    : setPreciosMateriales

  setter((actuales) => ({
    ...actuales,
    [material]: limpiarPrecioMaterial(valor),
  }))
}

function actualizarCodigoBodegaMaterial(material, valor) {
  setCodigosBodegaMateriales((actuales) => ({
    ...actuales,
    [material]: valor,
  }))
}

function renombrarClaveObjetoMaterialesLocal(valor, materialAnterior, materialNuevo) {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return valor

  const claveAnterior = normalizarTextoComparacion(materialAnterior)
  return Object.fromEntries(Object.entries(valor).map(([clave, contenido]) => (
    normalizarTextoComparacion(clave) === claveAnterior
      ? [materialNuevo, contenido]
      : [clave, contenido]
  )))
}

function renombrarMaterialEnProtocoloLocal(protocolo, materialAnterior, materialNuevo) {
  if (!protocolo || typeof protocolo !== 'object' || Array.isArray(protocolo)) return protocolo

  return {
    ...protocolo,
    materiales: renombrarClaveObjetoMaterialesLocal(protocolo.materiales, materialAnterior, materialNuevo),
    detalleMateriales: renombrarClaveObjetoMaterialesLocal(protocolo.detalleMateriales, materialAnterior, materialNuevo),
  }
}

function renombrarMaterialEnEstadoLocal(materialAnterior, materialNuevo) {
  setFormulariosElectricos((actuales) => Object.fromEntries(Object.entries(actuales || {}).map(([moduloId, materiales]) => [
    moduloId,
    renombrarClaveObjetoMaterialesLocal(materiales, materialAnterior, materialNuevo),
  ])))

  setDatos((actuales) => actuales.map((modulo) => ({
    ...modulo,
    materiales: renombrarClaveObjetoMaterialesLocal(modulo.materiales, materialAnterior, materialNuevo),
    protocolo_entrega: renombrarMaterialEnProtocoloLocal(modulo.protocolo_entrega, materialAnterior, materialNuevo),
  })))

  setProtocolosMensuales((actuales) => actuales.map((registro) => ({
    ...registro,
    materiales: renombrarClaveObjetoMaterialesLocal(registro.materiales, materialAnterior, materialNuevo),
    protocolo_entrega: renombrarMaterialEnProtocoloLocal(registro.protocolo_entrega, materialAnterior, materialNuevo),
  })))

  setProtocolosBalanceMateriales((actuales) => actuales.map((registro) => ({
    ...registro,
    materiales: renombrarClaveObjetoMaterialesLocal(registro.materiales, materialAnterior, materialNuevo),
    protocolo_entrega: renombrarMaterialEnProtocoloLocal(registro.protocolo_entrega, materialAnterior, materialNuevo),
  })))

  setValesBalanceMateriales((actuales) => actuales.map((item) => (
    normalizarTextoComparacion(item.material_balance) === normalizarTextoComparacion(materialAnterior)
      ? { ...item, material_balance: materialNuevo }
      : item
  )))

  setValesBodegaDia((actuales) => actuales.map((vale) => ({
    ...vale,
    items: (vale.items || []).map((item) => (
      normalizarTextoComparacion(item.material_balance) === normalizarTextoComparacion(materialAnterior)
        ? { ...item, material_balance: materialNuevo }
        : item
    )),
  })))

  setConfigBalanceMateriales((actuales) => {
    const claveAnterior = normalizarTextoComparacion(materialAnterior)
    const claveNueva = normalizarTextoComparacion(materialNuevo)
    const actualizados = { ...actuales }
    Object.entries(actuales || {}).forEach(([clave, config]) => {
      if (clave === claveAnterior) {
        actualizados[claveNueva] = { ...config, nombreVisible: materialNuevo }
        delete actualizados[claveAnterior]
      } else if (normalizarTextoComparacion(config?.nombreVisible) === claveAnterior) {
        actualizados[clave] = { ...config, nombreVisible: materialNuevo }
      }
    })
    return actualizados
  })
}

function agregarMaterialCatalogoPrecios(seccion) {
  if (!puedeEditarPreciosMateriales) return

  const nombre = window.prompt(`Nombre del nuevo material para ${seccion}:`)
  const material = String(nombre || '').trim()
  if (!material) return

  const existe = catalogoPreciosMaterialesCompleto.some(
    (item) => normalizarTextoComparacion(item.material) === normalizarTextoComparacion(material)
  )

  if (existe) {
    mostrarNotificacion('Ese material ya existe en la tabla de precios')
    return
  }

  const idArtInterno = obtenerSiguienteIdInternoMaterial(catalogoPreciosMaterialesCompleto)
  const nuevoMaterial = {
    material,
    idArt: '',
    idArtInterno,
    idArtVisible: idArtInterno,
    seccion,
    precio: 0,
    precioCompra: 0,
  }

  setCatalogoMaterialesGuardado((actuales) => [...actuales, nuevoMaterial])
  setPreciosMateriales((actuales) => ({
    ...actuales,
    [material]: 0,
  }))
  setPreciosCompraMateriales((actuales) => ({
    ...actuales,
    [material]: 0,
  }))
  setPrecioMaterialEnEdicion(`venta::${material}`)
  mostrarNotificacion('Material agregado. Recuerda guardar precios para conservarlo.')
}

async function renombrarMaterialCatalogoPrecios(item, nuevoNombre) {
  if (!puedeEditarPreciosMateriales) return

  const material = String(nuevoNombre || '').trim()
  const materialActual = String(item?.material || '').trim()
  if (!material || !materialActual) return

  const claveActual = normalizarTextoComparacion(materialActual)
  const claveNueva = normalizarTextoComparacion(material)
  if (claveActual === claveNueva) return

  const existe = catalogoPreciosMaterialesCompleto.some((otro) => (
    normalizarTextoComparacion(otro.material) === claveNueva &&
    !(
      item.idArt &&
      otro.idArt &&
      String(otro.idArt) === String(item.idArt)
    )
  ))

  if (existe) {
    mostrarNotificacion('Ese material ya existe en la tabla de precios')
    return
  }

  const precioVentaActual = normalizarPrecioMaterial(preciosMateriales[materialActual] ?? item.precio ?? 0)
  const precioCompraActual = normalizarPrecioMaterial(preciosCompraMateriales[materialActual] ?? item.precioCompra ?? 0)
  const itemRenombrado = {
    ...item,
    materialOriginal: item.materialOriginal || materialActual,
    idArtInterno: item.idArtInterno || '',
    idArtVisible: item.idArtVisible || item.idArtInterno || '',
    material,
    seccion: seccionCatalogoPrecios(item),
    precio: precioVentaActual,
    precioCompra: precioCompraActual,
  }

  const { error, requierePermisoInsert } = await renombrarMaterialPrecio({
    supabase,
    itemAnterior: item,
    itemNuevo: itemRenombrado,
    precioVenta: precioVentaActual,
    precioCompra: precioCompraActual,
    normalizarPrecioMaterial,
  })

  if (error) {
    if (requierePermisoInsert) {
      mostrarNotificacion('No se pudo renombrar: Supabase no permite crear el registro base en material_precios. Detalle: ' + error.message)
    } else {
      mostrarNotificacion('No se pudo renombrar el material: ' + error.message)
    }
    return
  }

  const propagacion = await propagarRenombradoMaterial({
    supabase,
    materialAnterior: materialActual,
    materialNuevo: material,
  })

  if (propagacion.error) {
    mostrarNotificacion('El nombre cambió en el catálogo, pero no se pudo actualizar todos los registros: ' + propagacion.error.message)
    return
  }

  const actualizarListaCatalogo = (actuales) => {
    const indice = actuales.findIndex((actual) => (
      (item.idArt && actual.idArt && String(actual.idArt) === String(item.idArt)) ||
      normalizarTextoComparacion(actual.materialOriginal || actual.material) === claveActual ||
      normalizarTextoComparacion(actual.material) === claveActual
    ))

    if (indice >= 0) {
      return actuales.map((actual, posicion) => (
        posicion === indice
          ? { ...actual, ...itemRenombrado }
          : actual
      ))
    }

    return [...actuales, itemRenombrado]
  }

  setCatalogoMaterialesGuardado(actualizarListaCatalogo)
  setCatalogoBalanceMateriales(actualizarListaCatalogo)
  renombrarMaterialEnEstadoLocal(materialActual, material)

  setPreciosMateriales((actuales) => {
    const actualizados = {
      ...actuales,
      [material]: precioVentaActual,
    }
    if (!item.idArt) delete actualizados[materialActual]
    return actualizados
  })

  setPreciosCompraMateriales((actuales) => {
    const actualizados = {
      ...actuales,
      [material]: precioCompraActual,
    }
    if (!item.idArt) delete actualizados[materialActual]
    return actualizados
  })

  setPrecioMaterialEnEdicion(null)
  mostrarNotificacion(`Nombre de material actualizado en catálogo y registros (${propagacion.actualizados} cambio(s)).`)
}

async function eliminarMaterialCatalogoPrecios(item) {
  if (!puedeEditarPreciosMateriales) return

  const confirmado = window.confirm(`¿Eliminar el material "${item.material}" del catálogo de precios?`)
  if (!confirmado) return

  const itemEliminado = {
    ...item,
    materialOriginal: item.materialOriginal || item.material,
    activo: false,
  }

  const { error, requiereColumnaActivo } = await eliminarMaterialPrecio({
    supabase,
    item: itemEliminado,
    precios: preciosMateriales,
    preciosCompra: preciosCompraMateriales,
    normalizarPrecioMaterial,
  })

  if (error) {
    if (requiereColumnaActivo) {
      mostrarNotificacion('Para ocultar materiales base falta agregar la columna activo en Supabase.')
    } else {
      mostrarNotificacion('No se pudo eliminar el material: ' + error.message)
    }
    return
  }

  const quitarDeLista = (actuales) => {
    if (item.idArt) {
      const sinDuplicado = actuales.filter((actual) => !(
        actual.idArt && String(actual.idArt) === String(item.idArt)
      ))
      return [...sinDuplicado, itemEliminado]
    }

    return actuales.filter((actual) => (
      normalizarTextoComparacion(actual.material) !== normalizarTextoComparacion(item.material)
    ))
  }

  setCatalogoMaterialesGuardado(quitarDeLista)
  setCatalogoBalanceMateriales(quitarDeLista)
  setPreciosMateriales((actuales) => {
    const actualizados = { ...actuales }
    delete actualizados[item.material]
    return actualizados
  })
  setPreciosCompraMateriales((actuales) => {
    const actualizados = { ...actuales }
    delete actualizados[item.material]
    return actualizados
  })
  setPrecioMaterialEnEdicion(null)
  mostrarNotificacion('Material eliminado del catálogo')
}

async function guardarPreciosMateriales() {
  if (!puedeEditarPreciosMateriales || guardandoPreciosMateriales) return

  setGuardandoPreciosMateriales(true)
  const { error, catalogo: catalogoConfirmado } = await guardarPreciosMaterialesSupabase({
    supabase,
    catalogo: catalogoPreciosMaterialesCompleto,
    precios: preciosMateriales,
    preciosCompra: preciosCompraMateriales,
    codigosBodega: codigosBodegaMateriales,
    normalizarPrecioMaterial,
  })

  setGuardandoPreciosMateriales(false)

  if (error) {
    mostrarNotificacion('No se pudieron guardar los precios: ' + error.message)
    return
  }

  eliminarCacheDatos(`materiales-v2:${session?.user?.id || 'sin-usuario'}`)

  setPrecioMaterialEnEdicion(null)
  if (catalogoConfirmado) {
    setCatalogoMaterialesGuardado(catalogoConfirmado)
    setCodigosBodegaMateriales(Object.fromEntries(catalogoConfirmado.map((item) => [
      item.material,
      item.codigoBodega || '',
    ])))
  }
  mostrarNotificacion('Precios de materiales guardados correctamente')
}

async function generarDescargaProtocolosDiarios() {
  if (!puedeDescargarProtocolosPlanta || !fechaProtocolosDiarios || descargandoProtocolos) return

  setDescargandoProtocolos(true)
  try {
    const { registros, error } = await cargarProtocolosDiarios({
      supabase,
      fecha: fechaProtocolosDiarios,
    })
    if (error) {
      mostrarNotificacion('No se pudieron cargar los protocolos: ' + error.message)
      return
    }

    if (registros.length === 0) {
      mostrarNotificacion('No hay protocolos con fecha de prueba eléctrica para ese día')
      return
    }

    await descargarProtocolosDiariosPdf(registros, fechaProtocolosDiarios)
    setMostrarDescargaProtocolos(false)
    mostrarNotificacion(`Se descargaron ${registros.length} protocolo(s)`)
  } finally {
    setDescargandoProtocolos(false)
  }
}

async function reintegrarModuloFinalizado() {
  if (!puedeAgregarModulos || reintegrandoModulo) return

  setReintegrandoModulo(true)
  try {
    let moduloHistorial = historialSeleccionadoReintegrar

    if (!moduloHistorial) {
      const serie = serieReintegrar.trim()
      if (!serie) {
        mostrarNotificacion('Debe seleccionar o ingresar una serie')
        return
      }

      const { data, error } = await buscarUltimoModuloFinalizadoPorSerie({
        supabase,
        serie,
        planta: plantaActiva,
      })

      if (error) {
        mostrarNotificacion('No se pudo buscar el módulo: ' + error.message)
        return
      }

      moduloHistorial = data
    }

    if (!moduloHistorial) {
      mostrarNotificacion('No se encontró un módulo finalizado con esa serie')
      return
    }

    const resultado = await reintegrarModuloDesdeHistorial({
      supabase,
      moduloHistorial,
      linea: lineaReintegrar,
      extremo: extremoReintegrar,
      planta: plantaActiva,
      limiteModulos: limiteModulosLineaActivo,
    })

    if (!resultado.ok) {
      if (resultado.tipo === 'error_verificacion_activo') {
        mostrarNotificacion('No se pudo verificar el módulo activo: ' + resultado.error.message)
        return
      }

      if (resultado.tipo === 'ya_activo') {
        mostrarNotificacion('Ese módulo ya se encuentra activo en una línea')
        return
      }

      if (resultado.tipo === 'error_insert') {
        mostrarNotificacion('No se pudo reintegrar el módulo: ' + resultado.error.message)
        await cargarTablero()
        return
      }

      mostrarNotificacion('No se pudo reintegrar el módulo')
      await cargarTablero()
      return
    }

    if (resultado.tipo === 'reintegrado_sin_borrar_historial') {
      mostrarNotificacion('Módulo reintegrado, pero no se pudo retirar del historial: ' + resultado.error.message)
    } else {
      mostrarNotificacion('Módulo reintegrado correctamente')
    }

    setMostrarReintegrar(false)
    setHistorialSeleccionadoReintegrar(null)
    setSerieReintegrar('')
    await cargarTablero()
    await cargarHistorial()
  } finally {
    setReintegrandoModulo(false)
  }
}

function limpiarEstadosModal() {
  cerrarPanelesFlotantes()
  setMostrarResumenMateriales(false)
  setMostrarMaterialSolicitadoSerie(false)
  setMostrarEditorMateriales(false)
  setMostrarSolicitadoVsCobrado(false)
  setProtocoloSoloLecturaBusqueda(false)
  setProtocoloDesdeHistorial(false)
  setProtocoloManualMensual(false)
  setModuloSeleccionado(null)
  setSerieEditada('')
  setTipoEditado('')
  setProyectoEditado('')
  setResponsableEditado('')
  setEstadoEditado('')
  setLineaEditada('')
  setPosicionEditada('')
  setFechaPruebaEditada('')
  setNotaEditada('')
}

  async function guardarCambios() {
  const isPruebaElectrica = estadoEditado === 'Prueba eléctrica'
  const isEnGarantia = estadoEditado === 'En garantía'
  const shouldSetFechaPrueba =
    isPruebaElectrica && moduloSeleccionado?.estado !== 'Prueba eléctrica'

  if (isEnGarantia && !fechaPruebaEditada) {
    mostrarNotificacion('Debe ingresar la fecha de la prueba eléctrica')
    return
  }

  const puedeEditarDatosModulo = puedeEditarDatosProtocolo

  let updatePayload = construirPayloadEdicionModulo({
    puedeEditarDatosModulo,
    perfil,
    formulariosElectricos,
    moduloSeleccionado,
    serieEditada,
    tipoEditado,
    proyectoEditado,
    responsableEditado,
    estadoEditado,
    lineaEditada,
    posicionEditada,
    notaEditada,
  })

  let moduloAntesCambio = null

  if (puedeEditarDatosModulo) {
    const { data: moduloActual, error: errorCargaModulo } = await cargarModuloParaEdicion({
      supabase,
      id: moduloSeleccionado.id,
    })

    if (errorCargaModulo) {
      mostrarNotificacion('No se pudo cargar el protocolo actual: ' + errorCargaModulo.message)
      return
    }

    moduloAntesCambio = moduloActual

    if (protocolosHabilitadosPlanta) {
      updatePayload.protocolo_entrega = sincronizarDatosModuloEnProtocolo(
        moduloActual?.protocolo_entrega || {},
        {
          serie: serieEditada,
          tipo: tipoEditado,
          proyecto: proyectoEditado,
          responsable: responsableEditado,
          estado: estadoEditado,
          linea: lineaEditada,
        }
      )
    }
  }

  if (shouldSetFechaPrueba) {
    if (protocolosHabilitadosPlanta) {
      updatePayload = aplicarDatosPruebaElectricaEnPayload({
        payload: updatePayload,
        moduloSeleccionado,
        moduloAntesCambio,
        serieEditada,
        tipoEditado,
        proyectoEditado,
        responsableEditado,
        lineaEditada,
        perfil,
        formatearFechaInput,
        completarDatosPruebaEnProtocolo,
      })
    } else {
      updatePayload.fecha_prueba_electrica = new Date().toISOString()
    }
  }

  if (isEnGarantia) {
    if (protocolosHabilitadosPlanta) {
      updatePayload = aplicarGarantiaEnPayload({
        payload: updatePayload,
        moduloSeleccionado,
        fechaPruebaEditada,
        agregarNotaGarantiaProtocolo,
      })
    } else {
      updatePayload.fecha_prueba_electrica = new Date(`${fechaPruebaEditada}T12:00:00`).toISOString()
    }
  }

  let { error } = await actualizarModuloEditado({
    supabase,
    id: moduloSeleccionado.id,
    payload: updatePayload,
  })

  if (error) {
    mostrarNotificacion(error.message)
    return
  }

  await cargarTablero()

  limpiarEstadosModal()

  mostrarNotificacion('Cambios guardados correctamente')
}

async function solicitarPruebaElectrica() {
  const usuario = session?.user

  if (esEstadoPruebaElectrica(moduloSeleccionado?.estado)) {
    mostrarNotificacion('Este módulo ya tiene la prueba eléctrica aprobada')
    return
  }

  if (!usuario || !moduloSeleccionado?.id) {
    mostrarNotificacion('No se pudo identificar al usuario o al módulo')
    return
  }

  const { error } = await solicitarPruebaElectricaModulo({
    supabase,
    moduloId: moduloSeleccionado.id,
    usuarioId: usuario.id,
    materiales: perfil?.rol === 'electrico'
      ? formulariosElectricos[moduloSeleccionado.id] || {}
      : null,
  })

  if (error) {
    mostrarNotificacion(error.message)
    return
  }

  await cargarTablero()

  void enviarEventoPush({
    supabase,
    tipo: 'solicitud_prueba',
    recursoId: moduloSeleccionado.id,
  })

  setModuloSeleccionado(null)

  mostrarNotificacion('Solicitud de prueba eléctrica enviada')
}

async function dejarObservacionAlerta() {
  if (!moduloSeleccionado?.id || !puedeDejarObservacionAlerta) return

  const textoActual = moduloSeleccionado.observacion_alerta || ''
  const observacion = window.prompt('Ingrese la observación del módulo:', textoActual)

  if (observacion === null) return

  const observacionLimpia = observacion.trim()

  const { error } = await guardarObservacionAlertaModulo({
    supabase,
    moduloId: moduloSeleccionado.id,
    observacion: observacionLimpia,
  })

  if (error) {
    mostrarNotificacion('No se pudo guardar la observación: ' + error.message)
    return
  }

  setModuloSeleccionado((actual) => actual
    ? { ...actual, observacion_alerta: observacionLimpia }
    : actual
  )
  await cargarTablero()
  setMostrarMenuModulo(false)
  mostrarNotificacion(
    observacionLimpia
      ? 'Observación guardada'
      : 'Observación eliminada'
  )
}

function mostrarObservacionAlerta(modulo) {
  if (!modulo?.observacion_alerta) return
  window.alert(modulo.observacion_alerta)
}

async function cancelarSolicitudPruebaElectrica() {
  if (!moduloSeleccionado?.id) return

  const { error } = await cancelarSolicitudPruebaElectricaModulo({
    supabase,
    moduloId: moduloSeleccionado.id,
  })

  if (error) {
    mostrarNotificacion(error.message)
    return
  }

  await cargarTablero()
  limpiarEstadosModal()
  mostrarNotificacion('Solicitud de prueba eléctrica cancelada')
}

async function aprobarPruebaElectrica() {
  if (!moduloSeleccionado?.id) return

  const { data: moduloActual, error: errorCargaModulo } = await supabase
    .from('modulos')
    .select('*')
    .eq('id', moduloSeleccionado.id)
    .single()

  if (errorCargaModulo) {
    mostrarNotificacion('No se pudo cargar el módulo para aprobar la prueba: ' + errorCargaModulo.message)
    return
  }

  const moduloParaAprobar = {
    ...moduloSeleccionado,
    ...(moduloActual || {}),
  }

  const fechaPruebaDb = new Date().toISOString()
  const protocoloActualizado = protocolosHabilitadosPlanta
    ? completarDatosPruebaEnProtocolo(
        moduloParaAprobar?.protocolo_entrega || {},
        moduloParaAprobar,
        fechaPruebaDb,
        perfil?.nombre || ''
      )
    : undefined

  const { error } = await aprobarPruebaElectricaModulo({
    supabase,
    moduloId: moduloSeleccionado.id,
    fechaPruebaDb,
    protocoloActualizado,
  })

  if (error) {
    mostrarNotificacion(error.message)
    return
  }

  await registrarAccionModulo({
    tipo: 'aprobacion_prueba_electrica',
    modulo: {
      ...moduloParaAprobar,
      estado: 'Prueba eléctrica',
      fecha_prueba_electrica: fechaPruebaDb,
    },
    datosAntes: moduloParaAprobar,
    datosDespues: {
      ...moduloParaAprobar,
      solicitud_prueba: false,
      estado: 'Prueba eléctrica',
      fecha_prueba_electrica: fechaPruebaDb,
      ...(protocoloActualizado !== undefined ? { protocolo_entrega: protocoloActualizado } : {}),
    },
    descripcion: `Aprobada por ${perfil?.nombre || perfil?.rol || 'usuario'} (${perfil?.rol || 'sin rol'})`,
  })

  await cargarTablero()
  limpiarEstadosModal()
  mostrarNotificacion('Prueba eléctrica aprobada')
}

async function rechazarPruebaElectrica() {
  if (!moduloSeleccionado?.id) return

  const { data: moduloAntesRechazo, error: errorCargaModulo } = await supabase
    .from('modulos')
    .select('*')
    .eq('id', moduloSeleccionado.id)
    .single()

  if (errorCargaModulo) {
    mostrarNotificacion('No se pudo cargar el módulo para rechazar la prueba: ' + errorCargaModulo.message)
    return
  }

  const { error } = await rechazarPruebaElectricaModulo({
    supabase,
    moduloId: moduloSeleccionado.id,
  })

  if (error) {
    mostrarNotificacion(error.message)
    return
  }

  await registrarAccionModulo({
    tipo: 'rechazo_prueba_electrica',
    modulo: moduloAntesRechazo,
    datosAntes: moduloAntesRechazo,
    datosDespues: {
      ...moduloAntesRechazo,
      solicitud_prueba: false,
    },
    descripcion: `Rechazada por ${perfil?.nombre || perfil?.rol || 'usuario'} (${perfil?.rol || 'sin rol'})`,
  })

  await cargarTablero()
  limpiarEstadosModal()
  mostrarNotificacion('Solicitud de prueba eléctrica rechazada')
}


async function cargarNombreSolicitante(idSolicitante, moduloId) {
  const { data, error } = await cargarSolicitantePrueba({
    supabase,
    idSolicitante,
    moduloId,
  })

  if (error) {
    console.error(error)
    setNombreSolicitante('No disponible')
    setRolSolicitante('')
    return
  }

  setNombreSolicitante(data?.nombre || 'No disponible')
  setRolSolicitante(data?.rol || '')
}

async function obtenerNombrePerfil(idPerfil) {
  if (!idPerfil) return ''

  const { data, error } = await obtenerNombrePerfilPorId({
    supabase,
    idPerfil,
  })

  if (error) {
    console.error(error)
    return ''
  }

  return data?.nombre || ''
}

async function cargarMaterialesModulo(moduloId) {
  if (!moduloId) return

  setCargandoMateriales(true)
  const { data, error } = await cargarMaterialesModuloSupabase({
    supabase,
    moduloId,
  })
  setCargandoMateriales(false)

  if (error) {
    console.error(error)
    mostrarNotificacion('No se pudieron cargar los materiales')
    return
  }

  setFormulariosElectricos((actuales) => ({
    ...actuales,
    [moduloId]: data?.materiales || {},
  }))
  setMaterialesEditados((actuales) => ({
    ...actuales,
    [moduloId]: {},
  }))
}

async function abrirResumenMateriales() {
  if (!moduloSeleccionado?.id) return
  cerrarVentanasEmergentes({ conservarModulo: true })
  await cargarMaterialesModulo(moduloSeleccionado.id)
  setMostrarResumenMateriales(true)
}

async function consultarMaterialSolicitadoModulo(moduloId) {
  if (perfil?.rol !== 'electrico' || !session?.user?.id) throw new Error('No tienes permiso para consultar este material.')
  const { data, error } = await supabase.rpc('consultar_material_solicitado_por_modulo', { p_modulo_id: String(moduloId) })
  if (error) {
    if (error.code === 'PGRST202') throw new Error('Falta habilitar la consulta de pedidos por módulo en Supabase.')
    if (['42501', 'P0001'].includes(error.code)) throw new Error(error.message)
    throw new Error('No se pudo cargar el material solicitado. Cierra e inténtalo nuevamente.')
  }
  return data || []
}

async function abrirEditorMateriales() {
  if (!moduloSeleccionado?.id || !puedeVerMenuModulo) return
  cerrarVentanasEmergentes({ conservarModulo: true })
  await cargarMaterialesModulo(moduloSeleccionado.id)
  setMostrarMenuModulo(false)
  setMostrarEditorMateriales(true)
}

async function abrirSolicitadoVsCobrado() {
  const modulo = moduloSeleccionado
  const serie = String(modulo?.serie || '').trim()
  if (!modulo?.id || !serie) return

  cerrarVentanasEmergentes({ conservarModulo: true })
  setMostrarMenuModulo(false)
  setMostrarSolicitadoVsCobrado(true)
  setCargandoSolicitadoVsCobrado(true)
  setErrorSolicitadoVsCobrado('')
  setFilasSolicitadoVsCobrado([])

  const [respuestaMateriales, respuestaVales, equivalenciasActuales] = await Promise.all([
    cargarMaterialesModuloSupabase({ supabase, moduloId: modulo.id }),
    cargarItemsRetiradosBodegaPorSerie({ supabase, serie }),
    cargarEquivalenciasMateriales(),
  ])

  if (respuestaMateriales.error || respuestaVales.error) {
    const detalle = respuestaMateriales.error?.message || respuestaVales.error?.message || 'Error desconocido'
    setErrorSolicitadoVsCobrado(`No se pudo preparar la comparación: ${detalle}`)
    setCargandoSolicitadoVsCobrado(false)
    return
  }

  const materiales = respuestaMateriales.data?.materiales
    || modulo.materiales
    || formulariosElectricos[modulo.id]
    || {}
  const registro = prepararRegistroProtocoloMensual({ ...modulo, materiales }, 'actual')
  const balance = compilarBalanceMateriales([registro], respuestaVales.items || [], {
    configMateriales: configBalanceMateriales,
    catalogoPreciosProtocolo: catalogoPreciosParaBalance,
    equivalenciasPrecioProtocolo,
    equivalenciasValeBodega,
    equivalenciasMateriales: equivalenciasActuales,
    normalizarTextoComparacion,
  })

  setFormulariosElectricos((actuales) => ({ ...actuales, [modulo.id]: materiales }))
  setFilasSolicitadoVsCobrado(balance
    .map((fila) => ({
      clave: fila.clave,
      material: fila.material,
      retirado: Number(fila.retirado || 0),
      cobrado: Number(fila.totalCantidad || 0),
    }))
    .filter((fila) => fila.retirado > 0 || fila.cobrado > 0)
    .sort((a, b) => a.material.localeCompare(b.material, 'es', { sensitivity: 'base' })))
  setCargandoSolicitadoVsCobrado(false)
}

function actualizarMaterialFormulario(item, tipo, valor) {
  const moduloId = moduloSeleccionado?.id
  if (!moduloId) return

  setFormulariosElectricos((actuales) => ({
    ...actuales,
    [moduloId]: {
      ...(actuales[moduloId] || {}),
      [item]: {
        ...(
          typeof actuales[moduloId]?.[item] === 'object'
            ? actuales[moduloId][item]
            : { nuevo: actuales[moduloId]?.[item] || '', reutilizado: '' }
        ),
        [tipo]: valor,
      },
    },
  }))
  setMaterialesEditados((actuales) => ({
    ...actuales,
    [moduloId]: {
      ...(actuales[moduloId] || {}),
      [item]: {
        ...(actuales[moduloId]?.[item] || {}),
        [tipo]: true,
      },
    },
  }))
}

async function guardarMaterialesModulo() {
  if (!moduloSeleccionado?.id || !puedeVerMenuModulo) return

  const moduloId = moduloSeleccionado.id
  const materialesLocales = formulariosElectricos[moduloId] || {}
  const camposEditados = materialesEditados[moduloId] || {}

  const { data: registroActual, error: errorCarga } = await cargarMaterialesModuloSupabase({
    supabase,
    moduloId,
  })

  if (errorCarga) {
    mostrarNotificacion('No se pudieron cargar los materiales actuales: ' + errorCarga.message)
    return
  }

  const materialesFusionados = fusionarMaterialesEditados({
    materialesActuales: registroActual?.materiales || {},
    materialesLocales,
    camposEditados,
  })

  const { error } = await guardarMaterialesModuloSupabase({
    supabase,
    moduloId,
    materiales: materialesFusionados,
  })

  if (error) {
    mostrarNotificacion('No se pudieron guardar los materiales: ' + error.message)
    return
  }

  setModuloSeleccionado((actual) => actual
    ? { ...actual, materiales: materialesFusionados }
    : actual
  )
  setFormulariosElectricos((actuales) => ({
    ...actuales,
    [moduloId]: materialesFusionados,
  }))
  setMaterialesEditados((actuales) => ({
    ...actuales,
    [moduloId]: {},
  }))
  mostrarNotificacion('Materiales guardados correctamente')
}

async function abrirProtocoloEntrega() {
  if (!moduloSeleccionado?.id || !puedeUsarProtocoloPlanta) return
  cerrarVentanasEmergentes({ conservarModulo: true })

  if (esEstadoGarantia(moduloSeleccionado.estado || moduloSeleccionado.protocolo_entrega?.estado)) {
    const fechaReferencia = obtenerFechaRevisionGarantiaProtocolo(
      moduloSeleccionado.protocolo_entrega,
      moduloSeleccionado.fecha_prueba_electrica
    )
    await abrirProtocoloAnteriorGarantia({
      serie: moduloSeleccionado.serie,
      fechaReferencia,
    })
    return
  }

  setProtocoloSoloLecturaBusqueda(false)
  setProtocoloDesdeHistorial(false)

  const { data: modulo, error } = await cargarDatosProtocoloModuloActivo({
    supabase,
    moduloId: moduloSeleccionado.id,
  })

  if (error) {
    mostrarNotificacion('No se pudo cargar el protocolo: ' + error.message)
    return
  }

  setFormulariosElectricos((actuales) => ({
    ...actuales,
    [moduloSeleccionado.id]: modulo?.materiales || {},
  }))
  setDatosProtocoloEntrega({
    ...(modulo?.protocolo_entrega || {}),
    fecha: modulo?.protocolo_entrega?.fecha || fechaParaInput(modulo?.fecha_prueba_electrica),
  })
  setResponsableProtocolo(
    modulo?.protocolo_entrega?.responsable || modulo?.responsable || moduloSeleccionado?.responsable || ''
  )
  setProtocoloManualMensual(false)
  setVersionProtocoloEntrega((version) => version + 1)
  setMostrarProtocoloEntrega(true)
}

function prepararRegistroParaVisorProtocolo(registro = {}) {
  const protocolo = registro.protocolo_entrega || {}
  const fechaPrueba = registro.fecha_prueba_electrica || protocolo.fecha_prueba_electrica || protocolo.fecha || ''

  return {
    ...registro,
    serie: registro.serie || protocolo.serie || '',
    tipo: registro.tipo || protocolo.tipo || '',
    proyecto: registro.proyecto || protocolo.proyecto || '',
    linea: registro.linea || protocolo.linea || '',
    responsable: registro.responsable || protocolo.responsable || '',
    fecha_prueba_electrica: fechaPrueba,
    materiales: registro.materiales || protocolo.materiales || {},
    protocolo_entrega: {
      ...protocolo,
      serie: protocolo.serie || registro.serie || '',
      tipo: protocolo.tipo || registro.tipo || '',
      proyecto: protocolo.proyecto || registro.proyecto || '',
      linea: protocolo.linea || registro.linea || '',
      responsable: protocolo.responsable || registro.responsable || '',
      fecha: protocolo.fecha || fechaParaInput(fechaPrueba),
    },
  }
}

function mostrarRegistroEnVisorProtocolo(registro, { soloLectura = true } = {}) {
  const moduloVisor = prepararRegistroParaVisorProtocolo(registro)
  setModuloSeleccionado(moduloVisor)
  setFormulariosElectricos((actuales) => ({
    ...actuales,
    [moduloVisor.id]: moduloVisor.materiales || {},
  }))
  setDatosProtocoloEntrega({
    ...(moduloVisor.protocolo_entrega || {}),
  })
  setResponsableProtocolo(moduloVisor.protocolo_entrega?.responsable || moduloVisor.responsable || '')
  setProtocoloSoloLecturaBusqueda(soloLectura)
  setProtocoloDesdeHistorial(registro.origen === 'historial')
  setProtocoloManualMensual(false)
  setVersionProtocoloEntrega((version) => version + 1)
  setMostrarProtocoloEntrega(true)
}

async function abrirProtocoloAnteriorGarantia({ serie, fechaReferencia }) {
  const { data: protocoloAnterior, error } = await buscarProtocoloAnteriorGarantia({
    supabase,
    serie,
    fechaReferencia,
  })

  if (error) {
    mostrarNotificacion('No se pudo cargar la prueba eléctrica anterior: ' + error.message)
    return false
  }

  if (!protocoloAnterior) {
    mostrarNotificacion('No se encontró un protocolo de prueba eléctrica anterior para este módulo')
    return false
  }

  mostrarRegistroEnVisorProtocolo(protocoloAnterior, { soloLectura: true })
  return true
}

async function abrirProtocoloDesdeBusqueda(item, { soloLectura = false } = {}) {
  if (!item?.id || !puedeUsarProtocoloPlanta) return

  cerrarVentanasEmergentes({ conservarModulo: true, conservarListadoProtocolos: true })
  setMostrarMenuModulo(false)

  if (item.esGarantia || esEstadoGarantia(item.estado || item.protocolo_entrega?.estado)) {
    const fechaReferencia = item.fechaGarantiaAnterior || obtenerFechaRevisionGarantiaProtocolo(
      item.protocolo_entrega,
      item.fecha_prueba_electrica
    )
    await abrirProtocoloAnteriorGarantia({
      serie: item.serie,
      fechaReferencia,
    })
    return
  }

  if (item.origen === 'manual') {
    const moduloVisor = prepararRegistroParaVisorProtocolo(item)
    setModuloSeleccionado(moduloVisor)
    setFormulariosElectricos((actuales) => ({
      ...actuales,
      [moduloVisor.id]: moduloVisor.materiales || {},
    }))
    setDatosProtocoloEntrega({
      ...(moduloVisor.protocolo_entrega || {}),
    })
    setResponsableProtocolo(moduloVisor.protocolo_entrega?.responsable || moduloVisor.responsable || '')
    setProtocoloSoloLecturaBusqueda(soloLectura)
    setProtocoloDesdeHistorial(false)
    setProtocoloManualMensual(true)
    setVersionProtocoloEntrega((version) => version + 1)
    setMostrarProtocoloEntrega(true)
    return
  }

  if (item.esActual) {
    const { data: modulo, error } = await cargarModuloActualParaProtocolo({
      supabase,
      moduloId: item.id,
    })

    if (error) {
      mostrarNotificacion('No se pudo cargar el protocolo: ' + error.message)
      return
    }

    const moduloVisor = prepararRegistroParaVisorProtocolo(modulo)
    setModuloSeleccionado(moduloVisor)
    setFormulariosElectricos((actuales) => ({
      ...actuales,
      [moduloVisor.id]: moduloVisor.materiales || {},
    }))
    setDatosProtocoloEntrega({
      ...(moduloVisor.protocolo_entrega || {}),
    })
    setResponsableProtocolo(moduloVisor.protocolo_entrega?.responsable || moduloVisor.responsable || '')
    setProtocoloSoloLecturaBusqueda(soloLectura)
    setProtocoloDesdeHistorial(false)
    setProtocoloManualMensual(false)
    setVersionProtocoloEntrega((version) => version + 1)
    setMostrarProtocoloEntrega(true)
    return
  }

  const moduloVisor = prepararRegistroParaVisorProtocolo(item)
  setModuloSeleccionado(moduloVisor)
  setFormulariosElectricos((actuales) => ({
    ...actuales,
    [moduloVisor.id]: moduloVisor.materiales || {},
  }))
  setDatosProtocoloEntrega({
    ...(moduloVisor.protocolo_entrega || {}),
  })
  setResponsableProtocolo(moduloVisor.protocolo_entrega?.responsable || moduloVisor.responsable || '')
  setProtocoloSoloLecturaBusqueda(soloLectura || perfil?.rol !== 'admin')
  setProtocoloDesdeHistorial(true)
  setProtocoloManualMensual(false)
  setVersionProtocoloEntrega((version) => version + 1)
  setMostrarProtocoloEntrega(true)
}

async function guardarProtocoloEntrega(protocolo, alConfirmarGuardado) {
  if (!moduloSeleccionado?.id || protocoloSoloLecturaBusqueda) return

  if (protocoloManualMensual) {
    if (!puedeVerProtocolosMensualesPlanta || !puedeEditarProtocolosMensuales) return

    const fechaProtocolo = protocolo.fecha || new Date().toISOString().slice(0, 10)
    const protocoloNormalizado = {
      ...protocolo,
      serie: protocolo.serie || moduloSeleccionado.serie || '',
      tipo: protocolo.tipo || moduloSeleccionado.tipo || '',
      proyecto: protocolo.proyecto || moduloSeleccionado.proyecto || '',
      linea: protocolo.linea || moduloSeleccionado.linea || '',
      responsable: protocolo.responsable || moduloSeleccionado.responsable || perfil?.nombre || '',
    }

    const esManualExistente = moduloSeleccionado.origen === 'manual' && !String(moduloSeleccionado.id).startsWith('manual-nuevo-')

    try {
      const duplicado = await buscarProtocoloDuplicado({
        serie: protocoloNormalizado.serie,
        fecha: fechaProtocolo,
        origenActual: esManualExistente ? 'manual' : '',
        idActual: esManualExistente ? moduloSeleccionado.id : '',
      })

      if (duplicado) {
        mostrarNotificacion(`Ya existe un protocolo para la serie ${protocoloNormalizado.serie} con fecha ${formatearFecha(fechaProtocolo)}.`)
        return
      }
    } catch (errorDuplicado) {
      mostrarNotificacion('No se pudo validar si el protocolo estaba duplicado: ' + errorDuplicado.message)
      return
    }

    const {
      data: registroGuardado,
      error,
      mensaje,
    } = await guardarProtocoloManualMensualSupabase({
      supabase,
      moduloSeleccionado,
      protocoloNormalizado,
      fechaProtocolo,
      esManualExistente,
    })

    if (error) {
      mostrarNotificacion(mensaje || ('No se pudo guardar el protocolo manual: ' + error.message))
      return
    }

    alConfirmarGuardado?.()
    setModuloSeleccionado({
      ...registroGuardado,
      origen: 'manual',
      esActual: false,
    })
    setDatosProtocoloEntrega(protocoloNormalizado)
    setVersionProtocoloEntrega((version) => version + 1)
    setFormulariosElectricos((actuales) => ({
      ...actuales,
      [registroGuardado.id]: protocoloNormalizado.materiales || {},
    }))
    setProtocolosMensuales((actuales) => actuales.map((item) => (
      item.origen === 'manual' && item.id === registroGuardado.id
        ? prepararRegistroProtocoloMensual({
            ...item,
            ...registroGuardado,
            protocolo_entrega: protocoloNormalizado,
            materiales: protocoloNormalizado.materiales || {},
          }, 'manual', preciosMateriales)
        : item
    )))
    setProtocoloManualMensual(true)
    await cargarProtocolosMensuales(fechaProtocolosMensuales, rangoProtocolosMensuales)
    mostrarNotificacion('Protocolo manual guardado correctamente')
    return
  }

  if (protocoloDesdeHistorial && perfil?.rol !== 'admin') return
  if (!protocoloDesdeHistorial && !puedeEditarDatosProtocolo) return

  const protocoloParaGuardar = esEstadoGarantia(moduloSeleccionado?.estado || protocolo?.estado)
    ? agregarNotaGarantiaProtocolo(
        protocolo,
        obtenerFechaRevisionGarantiaProtocolo(
          protocolo,
          moduloSeleccionado?.protocolo_entrega?.fecha_prueba_anterior_garantia || moduloSeleccionado?.fecha_prueba_electrica
        )
      )
    : protocolo

  const {
    data: registroGuardado,
    error,
    mensaje,
  } = await guardarProtocoloModuloSupabase({
    supabase,
    moduloSeleccionado,
    protocoloParaGuardar,
    protocoloDesdeHistorial,
  })

  if (error) {
    mostrarNotificacion(mensaje || ('No se pudo guardar el protocolo: ' + error.message))
    return
  }

  alConfirmarGuardado?.()
  const protocoloGuardado = registroGuardado.protocolo_entrega || protocoloParaGuardar
  const materialesGuardados = registroGuardado.materiales || protocoloParaGuardar.materiales || {}

  setDatosProtocoloEntrega(protocoloGuardado)
  setVersionProtocoloEntrega((version) => version + 1)
  setFormulariosElectricos((actuales) => ({
    ...actuales,
    [moduloSeleccionado.id]: materialesGuardados,
  }))
  setModuloSeleccionado((actual) => actual
    ? {
        ...actual,
        ...registroGuardado,
        protocolo_entrega: protocoloGuardado,
        materiales: materialesGuardados,
      }
    : actual
  )
  if (protocoloDesdeHistorial) {
    setProtocolosMensuales((actuales) => actuales.map((item) => (
      item.origen === 'historial' && (
        item.id === moduloSeleccionado.id ||
        item.id === registroGuardado.id
      )
        ? prepararRegistroProtocoloMensual({ ...item, ...registroGuardado, protocolo_entrega: protocoloGuardado, materiales: materialesGuardados }, 'historial', preciosMateriales)
        : item
    )))
    setResultadoBusqueda((actuales) => actuales.map((item) => (
      !item.esActual && (
        item.id === moduloSeleccionado.id ||
        item.id === registroGuardado.id
      )
        ? { ...item, ...registroGuardado, protocolo_entrega: protocoloGuardado, materiales: materialesGuardados }
        : item
    )))
    await cargarHistorial()
  } else {
    setProtocolosMensuales((actuales) => actuales.map((item) => (
      item.id === moduloSeleccionado.id && item.origen === 'actual'
        ? prepararRegistroProtocoloMensual({ ...item, ...registroGuardado, protocolo_entrega: protocoloGuardado, materiales: materialesGuardados }, 'actual', preciosMateriales)
        : item
    )))
  }
  mostrarNotificacion('Protocolo guardado correctamente')
}


async function finalizarModulo() {
  if (!puedeFinalizarModulos || !moduloSeleccionado?.id || finalizandoModulo) return

  setFinalizandoModulo(true)

  try {
  const { data: modulo, error: errorModulo } = await cargarModuloPorId({
    supabase,
    id: moduloSeleccionado.id,
  })

  if (errorModulo) {
    mostrarNotificacion(errorModulo.message)
    return
  }

  if (normalizarTexto(modulo.estado) === 'sin instalacion') {
    const { error: errorDeleteSinInstalacion } = await eliminarModuloActivo({
      supabase,
      id: modulo.id,
    })

    if (errorDeleteSinInstalacion) {
      mostrarNotificacion(errorDeleteSinInstalacion.message)
      return
    }

    setFormulariosElectricos((actuales) => {
      const copia = { ...actuales }
      delete copia[modulo.id]
      return copia
    })

    await cargarTablero()
    await registrarAccionModulo({
      tipo: 'finalizacion',
      modulo,
      datosAntes: modulo,
      datosDespues: null,
      descripcion: 'Retirado sin instalación',
    })
    limpiarEstadosModal()
    mostrarNotificacion('Módulo sin instalacion retirado sin registro')
    return
  }

  const protocoloHistorial = esEstadoGarantia(modulo.estado)
    ? agregarNotaGarantiaProtocolo(
        modulo.protocolo_entrega || {},
        obtenerFechaRevisionGarantiaProtocolo(modulo.protocolo_entrega, modulo.fecha_prueba_electrica)
      )
    : modulo.protocolo_entrega || {}

  const historialPayload = construirHistorialModulo({
    modulo,
    protocoloHistorial,
  })

  const {
    data: historialCreado,
    error: errorHistorial,
    historialPayload: historialGuardadoPayload,
  } = await guardarHistorialModuloFinalizado({
    supabase,
    historialPayload,
  })

  if (errorHistorial) {
    mostrarNotificacion(errorHistorial.message)
    return
  }

  const { error: errorDelete } = await eliminarModuloActivo({
    supabase,
    id: modulo.id,
  })

  if (errorDelete) {
    mostrarNotificacion(errorDelete.message)
    return
  }

  await cargarTablero()
  await cargarHistorial()
  await recalcularResumenOperacionalPorFecha(
    historialCreado?.fecha_salida || historialGuardadoPayload?.fecha_salida
  )

  await registrarAccionModulo({
    tipo: 'finalizacion',
    modulo,
    datosAntes: modulo,
    datosDespues: historialCreado || historialGuardadoPayload,
    descripcion: `Finalizó módulo desde línea ${etiquetaLinea(modulo.linea)}`,
  })

  limpiarEstadosModal()

  mostrarNotificacion('Módulo finalizado correctamente')
  } finally {
    setFinalizandoModulo(false)
  }
}

async function eliminarModuloSinRegistro() {
  if (perfil?.rol !== 'admin' || !moduloSeleccionado?.id) return

  const confirmado = window.confirm(
    `¿Eliminar el módulo ${moduloSeleccionado.serie || ''} sin dejar registro? Esta acción no se puede deshacer.`
  )

  if (!confirmado) return

  const { error } = await eliminarModuloActivo({
    supabase,
    id: moduloSeleccionado.id,
  })

  if (error) {
    mostrarNotificacion('No se pudo eliminar el módulo: ' + error.message)
    return
  }

  setFormulariosElectricos((actuales) => {
    const copia = { ...actuales }
    delete copia[moduloSeleccionado.id]
    return copia
  })
  await cargarTablero()
  limpiarEstadosModal()
  mostrarNotificacion('Módulo eliminado sin dejar registro')
}

async function moverModulo(moduloId, lineaDestino, posicionDestino) {
  if (!puedeMoverModulos) {
    mostrarNotificacion('No tienes permisos para mover módulos')
    return
  }

  try {
    const resultado = await moverModuloEnTablero({
      supabase,
      moduloId,
      lineaDestino,
      posicionDestino,
      planta: plantaActiva,
      limiteModulos: limiteModulosLineaActivo,
    })

    if (!resultado.ok) {
      if (resultado.tipo === 'modulo_invalido') {
        mostrarNotificacion('Error: Módulo inválido')
        return
      }

      if (resultado.tipo === 'error_carga') {
        mostrarNotificacion('Error al cargar módulos: ' + resultado.error.message)
        return
      }

      if (resultado.tipo === 'no_encontrado') {
        mostrarNotificacion('Error: No se encontró el módulo')
        return
      }

      if (resultado.tipo === 'linea_llena') {
        mostrarNotificacion(`La línea ${resultado.lineaDestino} ya está completa`)
        return
      }

      mostrarNotificacion('Error desconocido al mover el módulo')
      return
    }

    await cargarTablero()

    if (resultado.tipo === 'misma_posicion') {
      mostrarNotificacion('El módulo ya está en esa posición')
    } else if (resultado.tipo === 'insertado_misma_linea') {
      mostrarNotificacion('Módulo insertado correctamente')
    } else if (resultado.tipo === 'agregado_otra_linea') {
      mostrarNotificacion('Módulo agregado a la línea correctamente')
    } else {
      mostrarNotificacion(resultado.tipo === 'intercambiado' ? 'Módulos intercambiados correctamente' : 'Módulo movido correctamente')
    }
  } catch (err) {
    console.error(err)
    mostrarNotificacion('Error: ' + (err?.message || 'Error desconocido'))
    await cargarTablero()
  }
}

  const {
    modulosActivos,
    ocupacion,
    canalizados,
    cableados,
    terminaciones,
    pruebas,
    pruebasElectricasHoy,
    terminadosHoy,
    pruebasElectricasMes,
    ultimosFinalizados,
  } = calcularIndicadoresTablero(datos, historial)

  const inicialesUsuario = String(perfil?.nombre || 'Usuario')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join('')

  const itemsMenuLateral = [
    {
      id: 'inicio',
      etiqueta: nombrePlantaActiva,
      icono: '\u2302',
      visible: !esRolBodega,
      activo: !mostrarKPI && !mostrarHorasHombre,
      onClick: () => {
        cerrarVentanasEmergentes()
        setMostrarKPI(false)
        setMostrarHorasHombre(false)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      },
    },
    {
      id: 'indicadores',
      etiqueta: 'Indicadores',
      icono: '\u25A5',
      visible: !esRolBodega,
      activo: mostrarKPI,
      onClick: () => {
        const abrir = !mostrarKPI
        cerrarVentanasEmergentes()
        setMostrarHorasHombre(false)
        setMostrarKPI(abrir)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      },
    },
    {
      id: 'resumen-gerencial',
      etiqueta: 'Resumen gerencial',
      icono: '\u25F4',
      visible: puedeVerResumenGerencial,
      activo: mostrarResumenGerencial,
      onClick: abrirResumenGerencial,
    },
    {
      id: 'protocolos',
      etiqueta: 'Protocolos',
      icono: '\u25A4',
      visible: puedeVerProtocolosMensualesPlanta,
      activo: mostrarProtocolosMensuales,
      onClick: abrirProtocolosMensuales,
    },
    {
      id: 'balance-materiales',
      etiqueta: 'Balance materiales',
      icono: '\u25A6',
      visible: puedeVerBalanceMaterialesPlanta,
      activo: mostrarBalanceMateriales,
      onClick: abrirBalanceMateriales,
    },
    {
      id: 'mantencion',
      etiqueta: 'Mantención',
      icono: '\u2692',
      visible: puedeVerBalanceMantencionPlanta,
      activo: mostrarBalanceMantencion,
      onClick: abrirBalanceMantencion,
    },
    {
      id: 'bodega',
      etiqueta: perfil?.rol === 'electrico' ? 'Solicitar material' : nombreBodegaActiva,
      icono: '\u25A3',
      visible: puedeVerBodega,
      activo: mostrarBodega || esRolBodega,
      onClick: () => abrirBodega({ abrirSolicitudMaterial: perfil?.rol === 'electrico' }),
    },
    {
      id: 'bodega-mis-pedidos',
      etiqueta: 'Mis pedidos',
      icono: '\u25F7',
      nivel: 1,
      visible: perfil?.rol === 'electrico',
      activo: seccionBodegaInicial?.nombre === 'mis-pedidos',
      onClick: () => abrirBodega({ seccion: 'mis-pedidos' }),
    },
    {
      id: 'bodega-cargar-inventario',
      etiqueta: 'Cargar inventario',
      icono: '\u21E7',
      nivel: 1,
      visible: (mostrarBodega || esRolBodega) && puedeAdministrarBodega,
      activo: seccionBodegaInicial?.nombre === 'cargar-inventario',
      onClick: () => abrirBodega({ seccion: 'cargar-inventario' }),
    },
    {
      id: 'bodega-exportar-inventario',
      etiqueta: 'Exportar inventario',
      icono: '\u21E9',
      nivel: 1,
      visible: (mostrarBodega || esRolBodega) && puedeExportarInventarioBodega,
      activo: false,
      onClick: abrirExportacionInventarioBodega,
    },
    {
      id: 'bodega-historial-vales',
      etiqueta: 'Historial de vales',
      icono: '\u25F7',
      nivel: 1,
      visible: (mostrarBodega || esRolBodega) && Boolean(puedeAdministrarBodega || esRolBodega || puedeVerPedidosBodegaHoy),
      activo: seccionBodegaInicial?.nombre === 'historial-vales',
      onClick: () => abrirBodega({ seccion: 'historial-vales' }),
    },
    {
      id: 'bodega-mermas',
      etiqueta: 'Mermas',
      icono: '−',
      nivel: 1,
      visible: (mostrarBodega || esRolBodega) && puedeConsultarMermasBodega,
      activo: seccionBodegaInicial?.nombre === 'mermas',
      onClick: () => abrirBodega({ seccion: 'mermas' }),
    },
    {
      id: 'bodega-recepcionar-material',
      etiqueta: 'Recepcionar material',
      icono: '↓',
      nivel: 1,
      visible: mostrarBodega && puedeAdministrarBodega,
      activo: seccionBodegaInicial?.nombre === 'recepcionar-material',
      onClick: () => abrirBodega({ seccion: 'recepcionar-material' }),
    },
    {
      id: 'bodega-material-recepcionado',
      etiqueta: 'Material recepcionado',
      icono: '✓',
      nivel: 1,
      visible: mostrarBodega && puedeAdministrarBodega,
      activo: seccionBodegaInicial?.nombre === 'material-recepcionado',
      onClick: () => abrirBodega({ seccion: 'material-recepcionado' }),
    },
    {
      id: 'bodega-despachar-material',
      etiqueta: 'Despachar material',
      icono: '↑',
      nivel: 1,
      visible: mostrarBodega && puedeAdministrarBodega,
      activo: seccionBodegaInicial?.nombre === 'despachar-material',
      onClick: () => abrirBodega({ seccion: 'despachar-material' }),
    },
    {
      id: 'bodega-material-despachado',
      etiqueta: 'Material despachado',
      icono: '↗',
      nivel: 1,
      visible: mostrarBodega && puedeAdministrarBodega,
      activo: seccionBodegaInicial?.nombre === 'material-despachado',
      onClick: () => abrirBodega({ seccion: 'material-despachado' }),
    },
    {
      id: 'bodega-historial-correcciones',
      etiqueta: 'Historial correcciones',
      icono: '\u270E',
      nivel: 1,
      visible: (mostrarBodega || esRolBodega) && puedeAdministrarBodega,
      activo: seccionBodegaInicial?.nombre === 'historial-correcciones',
      onClick: () => abrirBodega({ seccion: 'historial-correcciones' }),
    },
    {
      id: 'bodega-codigos-barra',
      etiqueta: 'Códigos de barra',
      icono: '\u2261',
      nivel: 1,
      visible: (mostrarBodega || esRolBodega) && puedeExportarInventarioBodega,
      activo: seccionBodegaInicial?.nombre === 'codigos-barra',
      onClick: () => abrirBodega({ seccion: 'codigos-barra' }),
    },
    {
      id: 'reintegrar',
      etiqueta: 'Reintegrar',
      icono: '\u21BA',
      visible: puedeAgregarModulos,
      separadorAntes: true,
      activo: mostrarReintegrar,
      onClick: abrirReintegrarModulo,
    },
    {
      id: 'descargar-protocolos',
      etiqueta: 'Descargar protocolos',
      icono: '\u21E9',
      visible: puedeDescargarProtocolosPlanta,
      activo: mostrarDescargaProtocolos,
      onClick: descargarProtocolosDiarios,
    },
    {
      id: 'precios',
      etiqueta: 'Precios materiales',
      icono: '$',
      visible: puedeVerPreciosMaterialesPlanta,
      activo: mostrarPreciosMateriales,
      onClick: abrirPreciosMateriales,
    },
    {
      id: 'proyeccion',
      etiqueta: 'Proyección materiales',
      icono: '\u2197',
      visible: puedeVerProyeccionMateriales,
      activo: mostrarProyeccionMateriales,
      onClick: abrirProyeccionMateriales,
    },
    {
      id: 'horas-hombre',
      etiqueta: 'Horas-hombre',
      icono: '\u23F1',
      visible: !esRolBodega,
      activo: mostrarHorasHombre,
      onClick: () => {
        const abrir = !mostrarHorasHombre
        cerrarVentanasEmergentes()
        setMostrarKPI(false)
        setMostrarHorasHombre(abrir)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      },
    },
    {
      id: 'equivalencias',
      etiqueta: 'Equivalencias',
      icono: '\u21C4',
      visible: puedeAdministrarEquivalenciasPlanta,
      activo: mostrarEquivalenciasMateriales,
      onClick: abrirEquivalenciasMateriales,
    },
    {
      id: 'usuarios',
      etiqueta: 'Usuarios',
      icono: '\u2659',
      visible: puedeAdministrarUsuariosBodega,
      activo: mostrarUsuariosBodega,
      onClick: abrirUsuariosBodega,
    },
    {
      id: 'auditoria',
      etiqueta: 'Auditoría',
      icono: '\u25C9',
      visible: puedeVerAuditoria,
      activo: mostrarAuditoria,
      onClick: abrirAuditoria,
    },
  ]

  const opcionesActivas = itemsMenuLateral.filter((item) =>
    item.visible !== false && item.activo && !item.nivel && item.id !== 'inicio'
  )
  const esPanelTablero = (item) => item.id === 'indicadores' || item.id === 'horas-hombre'
  const vistaActual = opcionesActivas.find((item) => item.id === 'bodega')
    || opcionesActivas.find((item) => !esPanelTablero(item))
    || opcionesActivas.find(esPanelTablero)
  const submenuBodegaActual = itemsMenuLateral.find((item) => item.visible && item.activo
    && ['bodega-mermas', 'bodega-recepcionar-material', 'bodega-material-recepcionado', 'bodega-despachar-material', 'bodega-material-despachado'].includes(item.id))
  const tituloVistaActual = vistaActual?.id === 'bodega'
    ? (submenuBodegaActual?.etiqueta || nombreBodegaActiva)
    : vistaActual?.etiqueta || 'Control modular'

  const actividadGlobalVisible = Boolean(
    cargandoMateriales ||
    cargandoSolicitadoVsCobrado ||
    cargandoAuditoria ||
    cargandoResumenGerencial ||
    cargandoProyeccionMateriales ||
    cargandoPreciosMateriales ||
    guardandoPreciosMateriales ||
    cargandoProtocolosMensuales ||
    cargandoBalanceMateriales ||
    cargandoBalanceMantencion ||
    cargandoInventariosBodega ||
    leyendoInventarioBodega ||
    guardandoPedidoBodega ||
    guardandoDevolucionBodega ||
    guardandoRecepcionBodega ||
    guardandoCorreccionInventario ||
    guardandoMermaInventario ||
    guardandoDespachoBodega ||
    entregandoSolicitudBodega ||
    recepcionandoDevolucionBodega ||
    recepcionandoTraspasoBodega ||
    cargandoUsuariosBodega ||
    guardandoUsuariosBodega ||
    cargandoEquivalenciasMateriales ||
    guardandoEquivalenciasMateriales
  )

  

  return (
    <>
      <Notificacion
        mensaje={notificacion?.mensaje}
        tipo={notificacion?.tipo}
        onCerrar={() => setNotificacion(null)}
      />
      {actividadGlobalVisible && (
        <div className="indicador-actividad-global" role="status" aria-label="Procesando solicitud">
          <span />
        </div>
      )}
      <Suspense fallback={<CargandoVistaDiferida />}>
      <div
        className="contenido-aplicacion"
        onClick={cerrarPanelesYModulo}
        style={{
          padding: '20px',
          width: '100%',
          boxSizing: 'border-box',
          maxWidth: '1200px',
          margin: '0 auto',
        }}
      >
        <header className="encabezado-control-modular" onClick={(e) => e.stopPropagation()}>
          <div className="encabezado-marca">
            <strong>{nombrePlantaActiva}</strong>
            <span className="encabezado-separador" />
            <span className={vistaActual ? 'encabezado-vista-actual' : undefined}>{tituloVistaActual}</span>
          </div>

          <div className="encabezado-usuario-acciones">
            {(recibeAvisosPrueba || puedeRecibirAvisosBodega) && (
              <button
                type="button"
                className="encabezado-boton-avisos"
                aria-label="Ver avisos pendientes"
                aria-expanded={mostrarLlamadosPendientes}
                onClick={(e) => {
                  e.stopPropagation()
                  if (!mostrarLlamadosPendientes && puedeRecibirAvisosBodega) cargarAlertasBodega()
                  setMostrarLlamadosPendientes((actual) => !actual)
                }}
              >
                {'\u{1F514}'}
                {totalAvisosPendientes > 0 && (
                  <span className="encabezado-contador-avisos">{totalAvisosPendientes}</span>
                )}
              </button>
            )}

            <div className="encabezado-perfil">
              <span className="encabezado-avatar">{inicialesUsuario}</span>
              <span className="encabezado-identidad">
                <strong>{perfil?.nombre || 'Usuario'}</strong>
                <small>{perfil?.rol || 'sin rol'}</small>
              </span>
            </div>

            <span className="encabezado-separador encabezado-separador-derecho" />
            <button type="button" className="encabezado-salir" onClick={() => supabase.auth.signOut()}>
              <span aria-hidden="true">{'\u21AA'}</span> Salir
            </button>
          </div>
        </header>

        {perfil?.rol === 'admin' && !mostrarBodega && (
          <div
            onClick={(evento) => evento.stopPropagation()}
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: '10px',
              margin: '12px 0',
            }}
          >
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#b8d4df', fontWeight: 800 }}>
              Planta activa
              <select
                value={plantaActiva}
                onChange={(evento) => cambiarPlantaActivaAdmin(evento.target.value)}
                style={{
                  minWidth: '180px',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid #456575',
                  background: '#142630',
                  color: 'white',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {PLANTAS_DISPONIBLES.map((planta) => (
                  <option key={planta.valor} value={planta.valor}>{planta.etiqueta}</option>
                ))}
              </select>
            </label>
          </div>
        )}

        {recibeAvisosPrueba && avisoPruebaElectrica && (
          <button
            onClick={() => {
              setMostrarLlamadosPendientes(true)
              setAvisoPruebaElectrica(null)
            }}
            style={{
              position: 'fixed',
              top: '78px',
              left: '50%',
              transform: 'translateX(-50%)',
              width: 'calc(100vw - 32px)',
              maxWidth: '420px',
              padding: '14px 18px',
              background: '#f57c00',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              boxShadow: '0 6px 18px rgba(0,0,0,0.35)',
              zIndex: 3000,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Prueba eléctrica línea {etiquetaLinea(avisoPruebaElectrica.linea)}
          </button>
        )}

        {perfil?.rol === 'admin' && (
          <RegistroAcciones
            visible={mostrarRegistroAcciones}
            acciones={accionesDia}
            cargando={cargandoAccionesDia}
            mostrarTodas={mostrarTodasAccionesDia}
            nombreTipoAccion={nombreTipoAccion}
            onToggle={async (e) => {
              e.stopPropagation()
              const abrir = !mostrarRegistroAcciones
              cerrarVentanasEmergentes()
              setMostrarRegistroAcciones(abrir)
              setMostrarTodasAccionesDia(false)
              if (abrir) await cargarAccionesDia()
            }}
            onToggleVerMas={() => setMostrarTodasAccionesDia((actual) => !actual)}
            onActualizar={cargarAccionesDia}
            onDeshacer={deshacerAccionModulo}
          />
        )}

        {(recibeAvisosPrueba || puedeRecibirAvisosBodega) && (
          <>
            {mostrarLlamadosPendientes && (
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  position: 'fixed',
                  right: '20px',
                  top: '76px',
                  width: 'calc(100vw - 24px)',
                  maxWidth: '360px',
                  maxHeight: '60vh',
                  overflowY: 'auto',
                  padding: '16px',
                  boxSizing: 'border-box',
                  border: '1px solid white',
                  borderRadius: '10px',
                  background: '#222',
                  color: 'white',
                  textAlign: 'left',
                  zIndex: 2499,
                  boxShadow: '0 6px 18px rgba(0,0,0,0.45)',
                }}
              >
                <h3 style={{ margin: '0 0 12px' }}>Avisos pendientes</h3>

                <button
                  type="button"
                  onClick={alternarNotificacionesPush}
                  disabled={
                    configurandoNotificacionesPush ||
                    estadoNotificacionesPush === 'cargando' ||
                    estadoNotificacionesPush === 'no-compatible' ||
                    estadoNotificacionesPush === 'denegada'
                  }
                  style={{
                    width: '100%',
                    marginBottom: '6px',
                    padding: '10px 12px',
                    border: `1px solid ${estadoNotificacionesPush === 'activa' ? '#38c878' : '#4f7d91'}`,
                    borderRadius: '8px',
                    background: estadoNotificacionesPush === 'activa' ? '#104b2d' : '#17313c',
                    color: 'white',
                    cursor: configurandoNotificacionesPush ? 'wait' : 'pointer',
                    fontWeight: 800,
                  }}
                >
                  {configurandoNotificacionesPush
                    ? 'Configurando…'
                    : estadoNotificacionesPush === 'activa'
                      ? '✓ Notificaciones activadas en este teléfono'
                      : estadoNotificacionesPush === 'denegada'
                        ? 'Notificaciones bloqueadas por el teléfono'
                        : estadoNotificacionesPush === 'no-compatible'
                          ? 'Instala la aplicación para activar notificaciones'
                          : 'Activar notificaciones en este teléfono'}
                </button>
                <small style={{ display: 'block', marginBottom: '14px', color: '#aebdc4', lineHeight: 1.35 }}>
                  {estadoNotificacionesPush === 'activa'
                    ? 'Presiona nuevamente para desactivarlas en este dispositivo.'
                    : estadoNotificacionesPush === 'denegada'
                      ? 'Debes habilitarlas desde la configuración del navegador.'
                      : 'Recibe avisos de materiales y pruebas eléctricas aunque la aplicación no esté abierta.'}
                </small>

                {totalAvisosPendientes === 0 ? (
                  <p>No hay avisos pendientes.</p>
                ) : (
                  <>
                    {recibeAvisosPrueba && (
                      <div style={{ marginBottom: avisosBodega.length > 0 ? '14px' : 0 }}>
                        <h4 style={{ margin: '0 0 8px', color: '#90caf9' }}>Pruebas eléctricas</h4>
                        {llamadosPendientes.length === 0 ? (
                          <p style={{ color: '#bbb', margin: 0 }}>Sin llamados pendientes.</p>
                        ) : (
                          llamadosPendientes.map((modulo) => (
                            <div
                              key={modulo.id}
                              style={{ padding: '9px 0', borderBottom: '1px solid #444' }}
                            >
                              <strong style={{ display: 'block' }}>
                                LÍNEA {etiquetaLinea(modulo.linea)}
                              </strong>
                              <span style={{ display: 'block', marginTop: '2px', fontSize: '13px', color: '#ccc' }}>
                                {solicitantesPendientes[modulo.id] || 'Cargando...'} - {modulo.serie}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {puedeRecibirAvisosBodega && (
                      <div>
                        <h4 style={{ margin: '0 0 8px', color: '#ffcc80' }}>Avisos de Bodega</h4>
                        {avisosBodega.length === 0 ? (
                          <p style={{ color: '#bbb', margin: 0 }}>Sin pedidos, devoluciones ni traspasos pendientes.</p>
                        ) : (
                          avisosBodega.map((aviso) => (
                            <button
                              key={`${aviso.tipo_ingreso}-${aviso.id}`}
                              type="button"
                              onClick={() => {
                                setMostrarLlamadosPendientes(false)
                                abrirBodega({ alertaId: aviso.id })
                              }}
                              style={{
                                width: '100%',
                                padding: '9px 0',
                                border: 0,
                                borderBottom: '1px solid #444',
                                background: 'transparent',
                                color: 'white',
                                textAlign: 'left',
                                cursor: 'pointer',
                              }}
                            >
                              <strong style={{ display: 'block' }}>
                                {aviso.tipo_ingreso === 'traspaso_bodega'
                                  ? `Traspaso desde ${obtenerNombreBodega(aviso.bodega)}`
                                  : `${aviso.tipo_ingreso === 'devolucion_app' ? 'Devolución' : 'Pedido'} · ${aviso.solicitante_nombre || aviso.usuario_nombre || 'Sin solicitante'}`}
                              </strong>
                              <span style={{ display: 'block', marginTop: '2px', fontSize: '13px', color: '#ccc' }}>
                                {aviso.tipo_ingreso === 'traspaso_bodega'
                                  ? `Documento ${aviso.documento || '-'}`
                                  : `Serie ${aviso.serie || '-'}`} · {(aviso.items || []).length} material(es)
                              </span>
                              <small style={{ color: '#90caf9' }}>Ver detalle</small>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </>
        )}

        <MenuLateral
          abierto={mostrarMenuAcciones}
          items={itemsMenuLateral}
          onToggle={() => setMostrarMenuAcciones((actual) => !actual)}
          onCerrar={() => setMostrarMenuAcciones(false)}
        />

        {false && puedeVerMenuAcciones && (
          <>
            <button
              aria-label="Abrir menú de acciones"
              onClick={(e) => {
                e.stopPropagation()
                const abrir = !mostrarMenuAcciones
                cerrarVentanasEmergentes()
                setMostrarMenuAcciones(abrir)
              }}
              style={{
                position: 'fixed',
                left: '12px',
                top: '12px',
                width: '52px',
                height: '52px',
                borderRadius: '50%',
                border: '2px solid white',
                background: '#424242',
                color: 'white',
                fontSize: '24px',
                zIndex: 2500,
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(0,0,0,0.4)',
              }}
            >
              ...
            </button>

            {mostrarMenuAcciones && (
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  position: 'fixed',
                  left: '12px',
                  top: '72px',
                  width: '220px',
                  padding: '10px',
                  boxSizing: 'border-box',
                  border: '1px solid white',
                  borderRadius: '10px',
                  background: '#222',
                  color: 'white',
                  textAlign: 'left',
                  zIndex: 2499,
                  boxShadow: '0 6px 18px rgba(0,0,0,0.45)',
                }}
              >
                {puedeAgregarModulos && (
                  <button
                    type="button"
                    onClick={abrirReintegrarModulo}
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #555',
                      background: '#00695c',
                      color: 'white',
                      cursor: 'pointer',
                      fontWeight: 700,
                    }}
                  >
                    Reintegrar
                  </button>
                )}
                {puedeDescargarProtocolosPlanta && (
                  <button
                    type="button"
                    onClick={descargarProtocolosDiarios}
                    style={{
                      width: '100%',
                      marginTop: puedeAgregarModulos ? '8px' : 0,
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #555',
                      background: '#00695c',
                      color: 'white',
                      cursor: 'pointer',
                      fontWeight: 700,
                    }}
                  >
                    Descargar protocolos diarios
                  </button>
                )}
                {puedeVerPreciosMaterialesPlanta && (
                  <button
                    type="button"
                    onClick={abrirPreciosMateriales}
                    style={{
                      width: '100%',
                      marginTop: (puedeAgregarModulos || puedeDescargarProtocolosPlanta) ? '8px' : 0,
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #555',
                      background: '#00695c',
                      color: 'white',
                      cursor: 'pointer',
                      fontWeight: 700,
                    }}
                  >
                    Precios materiales
                  </button>
                )}
                {puedeVerBodega && perfil?.rol === 'electrico' && (
                  <button
                    type="button"
                    onClick={() => abrirBodega({ abrirSolicitudMaterial: true })}
                    style={{
                      width: '100%',
                      marginTop: (puedeAgregarModulos || puedeDescargarProtocolosPlanta || puedeVerPreciosMaterialesPlanta) ? '8px' : 0,
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #555',
                      background: '#00695c',
                      color: 'white',
                      cursor: 'pointer',
                      fontWeight: 700,
                    }}
                  >
                    Solicitar material
                  </button>
                )}
                {puedeVerProyeccionMateriales && (
                  <button
                    type="button"
                    onClick={abrirProyeccionMateriales}
                    style={{
                      width: '100%',
                      marginTop: '8px',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #78909c',
                      background: '#00695c',
                      color: 'white',
                      cursor: 'pointer',
                      fontWeight: 700,
                    }}
                  >
                    Proyección materiales
                  </button>
                )}
                {puedeAdministrarEquivalenciasPlanta && (
                  <button
                    type="button"
                    onClick={abrirEquivalenciasMateriales}
                    style={{
                      width: '100%',
                      marginTop: '8px',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #555',
                      background: '#00695c',
                      color: 'white',
                      cursor: 'pointer',
                      fontWeight: 700,
                    }}
                  >
                    Equivalencias materiales
                  </button>
                )}
                {puedeAdministrarUsuariosBodega && (
                  <button
                    type="button"
                    onClick={abrirUsuariosBodega}
                    style={{
                      width: '100%',
                      marginTop: '8px',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #555',
                      background: '#00695c',
                      color: 'white',
                      cursor: 'pointer',
                      fontWeight: 700,
                    }}
                  >
                    Usuarios
                  </button>
                )}
                {puedeVerAuditoria && (
                  <button
                    type="button"
                    onClick={abrirAuditoria}
                    style={{
                      width: '100%',
                      marginTop: '8px',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #78909c',
                      background: '#00695c',
                      color: 'white',
                      cursor: 'pointer',
                      fontWeight: 700,
                    }}
                  >
                    Auditoría
                  </button>
                )}
              </div>
            )}
          </>
        )}

<div className="navegacion-superior-antigua" style={{ marginBottom: '20px', display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
  <button
    onClick={() => setMostrarKPI(!mostrarKPI)}
    style={{
      padding: '10px 20px',
      borderRadius: '8px',
      cursor: 'pointer',
    }}
  >
    {mostrarKPI ? 'Ocultar indicadores' : 'Ver indicadores'}
  </button>
  {puedeVerProtocolosMensualesPlanta && (
    <button
      onClick={abrirProtocolosMensuales}
      style={{
        padding: '10px 20px',
        borderRadius: '8px',
        cursor: 'pointer',
        background: '#455a64',
        color: 'white',
        border: '1px solid #78909c',
      }}
    >
      Protocolos mensuales
    </button>
  )}
  {puedeVerBalanceMaterialesPlanta && (
    <button
      onClick={(e) => {
        e.stopPropagation()
        abrirBalanceMateriales()
      }}
      style={{
        padding: '10px 20px',
        borderRadius: '8px',
        cursor: 'pointer',
        background: '#37474f',
        color: 'white',
        border: '1px solid #78909c',
      }}
    >
      Balance materiales
    </button>
  )}
  {puedeVerBalanceMantencionPlanta && (
    <button
      onClick={(e) => {
        e.stopPropagation()
        abrirBalanceMantencion()
      }}
      style={{
        padding: '10px 20px',
        borderRadius: '8px',
        cursor: 'pointer',
        background: '#1b5e20',
        color: 'white',
        border: '1px solid #66bb6a',
      }}
    >
      Balance mantención
    </button>
  )}
  {puedeVerBodega && (
    <button
      onClick={(e) => {
        e.stopPropagation()
        abrirBodega()
      }}
      style={{
        padding: '10px 20px',
        borderRadius: '8px',
        cursor: 'pointer',
        background: '#263238',
        color: 'white',
        border: '1px solid #607d8b',
      }}
    >
      Bodega
    </button>
  )}
</div>

{mostrarKPI && (
  <div
    className="indicadores-grid"
    style={{
      marginBottom: '30px',
      width: '100%',
    }}
  >

    <div
      style={{
        background: '#a6a1a1',
        padding: '15px',
        borderRadius: '10px',
        minWidth: '120px',
      }}
    >
      <h3 style={{ color: '#111' }}>En proceso</h3>
      <h2 style={{ color: '#111' }}>{ocupacion}</h2>
    </div>

    <div
      style={{
        background: '#d32f2f',
        padding: '15px',
        borderRadius: '10px',
        minWidth: '120px',
      }}
    >
      <h3>Canalizado</h3>
      <h2>{canalizados}/{ocupacion}</h2>
    </div>

    <div
      style={{
        background: '#fbc02d',
        color: 'black',
        padding: '15px',
        borderRadius: '10px',
        minWidth: '120px',
      }}
    >
      <h3>Cableado</h3>
      <h2>{cableados}/{ocupacion}</h2>
    </div>

    <div
      style={{
        background: '#1976d2',
        padding: '15px',
        borderRadius: '10px',
        minWidth: '120px',
      }}
    >
      <h3>Terminaciones</h3>
      <h2>{terminaciones}/{ocupacion}</h2>
    </div>

    <div
      style={{
        background: '#388e3c',
        padding: '15px',
        borderRadius: '10px',
        minWidth: '120px',
      }}
    >
      <h3>Prueba eléctrica OK</h3>
      <h2>{pruebas}/{ocupacion}</h2>
    </div>

    <div
      style={{
        background: '#00695c',
        padding: '15px',
        borderRadius: '10px',
        minWidth: '120px',
      }}
    >
      <h3 style={{ color: 'white' }}>Pruebas eléctricas hoy</h3>
      <h2 style={{ color: 'white' }}>{pruebasElectricasHoy}</h2>
    </div>

    <div
      style={{
        background: '#4caf50',
        padding: '15px',
        borderRadius: '10px',
        minWidth: '120px',
      }}
    >
      <h3>Retirados hoy</h3>
      <h2>{terminadosHoy}</h2>
    </div>

    <div
      style={{
        background: '#009688',
        padding: '15px',
        borderRadius: '10px',
        minWidth: '120px',
      }}
    >
      <h3>Pruebas eléctricas este mes</h3>
      <h2>{pruebasElectricasMes}</h2>
    </div>

  </div>
)}

{mostrarHorasHombre && (
  <IndicadoresHorasHombre
    modulos={datos}
    historial={historial}
    puedeCorregir={perfil?.rol === 'admin'}
    guardandoId={guardandoCorreccionHorasHombre}
    onCorregir={guardarCorreccionHorasHombre}
  />
)}

<div
  style={{
    background: 'linear-gradient(145deg, #17252d 0%, #111b21 100%)',
    padding: '9px',
    border: '1px solid #294753',
    borderRadius: '10px',
    marginBottom: '18px',
    width: '100%',
    boxSizing: 'border-box',
    boxShadow: '0 12px 30px rgba(0,0,0,0.22)',
  }}
>

<div className="herramientas-tablero-grid">
<div style={{ display: 'grid', gridTemplateRows: '20px 32px', gap: '5px', minWidth: 0, padding: '8px 10px', border: '1px solid #31505d', borderRadius: '7px', background: '#0e1a20', textAlign: 'left' }}>
  <strong style={{ color: '#79c7ff', fontSize: '13px', whiteSpace: 'nowrap' }}>Buscar historial por serie</strong>
  <div style={{ display: 'flex', gap: '6px', alignItems: 'center', minWidth: 0 }}>
  <label style={{ display: 'contents' }}>
    <input
      type="search"
      value={serieBusqueda}
      onChange={(e) => {
        setSerieBusqueda(e.target.value)
        setErrorBusquedaSerie('')
      }}
      placeholder="Ingresa el número de serie"
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          e.currentTarget.blur()
          buscarSerie()
        }
      }}
      inputMode="numeric"
      enterKeyHint="search"
      autoComplete="off"
      autoCapitalize="none"
      spellCheck={false}
      aria-label="Número de serie"
      style={{ flex: '1 1 120px', minWidth: '90px', width: '100%', height: '32px', padding: '5px 8px', boxSizing: 'border-box', borderRadius: '5px', border: '1px solid #54717e', background: '#17262e', color: 'white' }}
    />
  </label>

  <button
    type="button"
    disabled={buscandoSerie}
    onClick={(e) => {
      e.preventDefault()
      e.currentTarget.blur()
      buscarSerie()
    }}
    style={{ height: '32px', padding: '5px 11px', borderRadius: '5px', border: '1px solid #278be8', background: '#176fc1', color: 'white', fontWeight: 800, opacity: buscandoSerie ? 0.7 : 1 }}
  >
    {buscandoSerie ? 'Buscando...' : 'Buscar'}
  </button>

  {(serieBusqueda || busquedaRealizada || resultadoBusqueda.length > 0) && (
    <button
      type="button"
      onClick={limpiarBusquedaSerie}
      title="Limpiar búsqueda"
      style={{
        width: '32px',
        height: '32px',
        borderRadius: '50%',
        border: '1px solid #777',
        background: '#444',
        color: 'white',
        cursor: 'pointer',
        fontWeight: 900,
      }}
    >
      ×
    </button>
  )}
  </div>
</div>

{/* BLOQUE FECHAS + EXPORTAR + FILTRO PROYECTOS */}
<div
  style={{
    display: 'contents',
  }}
>
  <div className="herramienta-exportacion-pruebas" style={{ display: 'grid', gridTemplateRows: '20px 32px', gap: '5px', minWidth: 0, padding: '8px 10px', border: '1px solid #31505d', borderRadius: '7px', background: '#10212a', textAlign: 'left' }}>
      <strong className="herramienta-exportacion-pruebas-titulo" style={{ color: '#79c7ff', fontSize: '13px', whiteSpace: 'nowrap' }}>Exportar listado de pruebas eléctricas</strong>
      <div className="herramienta-exportacion-pruebas-controles" style={{ display: 'flex', gap: '6px', alignItems: 'center', minWidth: 0 }}>
      <label className="herramienta-exportacion-pruebas-campo">
        <small style={{ color: '#b8c7ce', fontWeight: 700 }}>Desde</small>
        <input
          className="herramienta-exportacion-pruebas-fecha"
          type="date"
          aria-label="Fecha inicial del listado"
          title="Desde"
          value={fechaDesde}
          onChange={(e) => setFechaDesde(e.target.value)}
          style={{ width: '138px', minWidth: '138px', flex: '0 0 138px', height: '32px', padding: '4px 6px', boxSizing: 'border-box', borderRadius: '5px', border: '1px solid #54717e', background: '#17262e', color: 'white' }}
        />
      </label>

      <label className="herramienta-exportacion-pruebas-campo">
        <small style={{ color: '#b8c7ce', fontWeight: 700 }}>Hasta</small>
        <input
          className="herramienta-exportacion-pruebas-fecha"
          type="date"
          aria-label="Fecha final del listado"
          title="Hasta"
          value={fechaHasta}
          onChange={(e) => setFechaHasta(e.target.value)}
          style={{ width: '138px', minWidth: '138px', flex: '0 0 138px', height: '32px', padding: '4px 6px', boxSizing: 'border-box', borderRadius: '5px', border: '1px solid #54717e', background: '#17262e', color: 'white' }}
        />
      </label>

      <button
        className="herramienta-exportacion-pruebas-boton"
        type="button"
        onClick={exportarHistorialExcelHandler}
        style={{ height: '32px', padding: '5px 10px', borderRadius: '5px', border: '1px solid #159489', background: '#087d77', color: 'white', fontWeight: 800, whiteSpace: 'nowrap' }}
      >
        Exportar
      </button>
      </div>
  </div>

  <div style={{ position: 'relative', display: 'grid', gridTemplateRows: '20px 32px', gap: '5px', minWidth: 0, padding: '8px 10px', border: '1px solid #31505d', borderRadius: '7px', background: '#10212a', textAlign: 'left' }}>
    <strong style={{ color: '#79c7ff', fontSize: '13px', whiteSpace: 'nowrap' }}>Filtrar módulos por proyecto</strong>
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        setMostrarFiltroProyectos((actual) => !actual)
      }}
      disabled={proyectosEnLinea.length === 0}
      style={{
        width: '100%',
        height: '32px',
        padding: '5px 9px',
        borderRadius: '6px',
        border: '1px solid #777',
        background: proyectosFiltroActivos.length ? '#176fc1' : '#17262e',
        color: 'white',
        cursor: proyectosEnLinea.length ? 'pointer' : 'not-allowed',
        fontWeight: 700,
        textAlign: 'center',
      }}
      title="Filtrar módulos visibles por proyecto"
    >
      Proyecto: {proyectosFiltroActivos.length ? `${proyectosFiltroActivos.length} seleccionado(s)` : 'Todos'} ▾
    </button>

    {mostrarFiltroProyectos && (
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'absolute',
          top: 'calc(100% + 6px)',
          right: 0,
          width: '280px',
          maxWidth: 'calc(100vw - 40px)',
          maxHeight: '260px',
          overflowY: 'auto',
          background: '#222',
          border: '1px solid #777',
          borderRadius: '8px',
          padding: '10px',
          zIndex: 2500,
          boxShadow: '0 8px 20px rgba(0,0,0,0.35)',
          textAlign: 'left',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <strong>Filtrar proyecto</strong>
          <button
            type="button"
            onClick={() => setProyectosFiltrados([])}
            style={{
              padding: '4px 8px',
              borderRadius: '5px',
              border: '1px solid #777',
              background: '#555',
              color: 'white',
              cursor: 'pointer',
              fontSize: '12px',
            }}
          >
            Limpiar
          </button>
        </div>

        {proyectosEnLinea.length === 0 ? (
          <div style={{ color: '#ccc', fontSize: '13px' }}>No hay proyectos en línea.</div>
        ) : (
          proyectosEnLinea.map((proyecto) => {
            const seleccionado = proyectosFiltroActivos.includes(proyecto)
            const cantidad = datos.filter((modulo) => (
              modulo.serie &&
              normalizarProyectoFiltro(modulo.proyecto) === proyecto
            )).length

            return (
              <label
                key={proyecto}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '7px 4px',
                  borderBottom: '1px solid #333',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={seleccionado}
                  onChange={(e) => {
                    setProyectosFiltrados((actuales) => {
                      if (e.target.checked) {
                        return [...new Set([...actuales, proyecto])]
                      }
                      return actuales.filter((item) => item !== proyecto)
                    })
                  }}
                />
                <span style={{ flex: 1 }}>{proyecto}</span>
                <span style={{ color: '#ccc', fontSize: '12px' }}>{cantidad}</span>
              </label>
            )
          })
        )}
      </div>
    )}
  </div>
</div>
</div>

  {(buscandoSerie || busquedaRealizada || errorBusquedaSerie) && (
    <div
      ref={resultadosBusquedaRef}
      aria-live="polite"
      style={{ scrollMarginTop: '82px' }}
    >
      {buscandoSerie && (
        <p style={{ marginTop: '12px', color: '#90caf9', fontWeight: 800 }}>Buscando serie...</p>
      )}

      {errorBusquedaSerie && (
        <p style={{ marginTop: '12px', color: '#ff8a80', fontWeight: 800 }}>{errorBusquedaSerie}</p>
      )}

      {busquedaRealizada && !errorBusquedaSerie && resultadoBusqueda.length === 0 && (
        <p style={{ marginTop: '12px' }}>No se encontraron registros para esa serie.</p>
      )}

  {resultadoBusqueda.map((item) => (
    <div
      key={`${item.esActual ? 'actual' : 'historial'}-${item.id}`}
      style={{
        marginTop: '10px',
        padding: '10px',
        border: '1px solid #555',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        flexWrap: 'wrap',
      }}
    >
      <div style={{ flex: '1 1 260px', textAlign: 'center' }}>
        <div style={{ color: item.esActual ? '#81c784' : '#ffcc80', fontWeight: 800, marginBottom: '4px' }}>
          {item.esActual ? 'Registro actual' : 'Registro histórico'}
        </div>

        <div>
          <strong>Serie:</strong> {item.serie}
        </div>

        <div>
          <strong>Fecha prueba:</strong>{' '}
          {item.fecha_prueba_electrica
            ? formatearFecha(item.fecha_prueba_electrica)
            : 'Sin registro'}
        </div>

        {item.esActual && (
          <div style={{ marginTop: '4px', color: '#81c784', fontWeight: 700 }}>
            (Actualmente en línea {etiquetaLinea(item.linea)})
          </div>
        )}

        {!item.esActual && item.fecha_salida && (
          <div>
            <strong>Fecha salida:</strong> {formatearFecha(item.fecha_salida)}
          </div>
        )}

        <div>
          <strong>Proyecto:</strong> {item.proyecto}
        </div>

        <div>
          <strong>Responsable:</strong> {item.responsable}
        </div>
      </div>

      {puedeUsarProtocoloPlanta && (
        <button
          type="button"
          onClick={(evento) => {
            evento.stopPropagation()
            abrirProtocoloDesdeBusqueda(item)
          }}
          style={{
            flex: '0 0 118px',
            padding: '10px',
            borderRadius: '8px',
            border: '1px solid #777',
            background: '#333',
            color: 'white',
            cursor: 'pointer',
            fontWeight: 700,
            lineHeight: 1.2,
          }}
        >
          <span style={{ display: 'block' }}>Ver protocolo</span>
          <span style={{ display: 'block', fontSize: '24px', marginTop: '4px' }}>{'\u{1F4DC}'}</span>
        </button>
      )}
    </div>
  ))}
    </div>
  )}
</div>

</div>

<section className="tablero-lineas">
{mostrarVistaGeneral ? (
  <div onClick={cerrarPanelesYModulo} style={{ marginBottom: '20px', fontSize: '13px', lineHeight: 1.2 }}>
    <h2 style={{ fontSize: '20px', marginBottom: '12px' }}>Vista general de todas las líneas</h2>

    {lineasPlantaActiva.map((linea) => (
      <div key={linea} style={{ marginBottom: '14px' }}>
        <h3 style={{ marginBottom: '8px', fontSize: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
          <span style={{ fontSize: '26px', fontWeight: '800', textTransform: 'uppercase' }}>
            Línea {etiquetaLinea(linea)}
          </span>
          <span style={{ fontSize: '16px', fontWeight: '500', color: '#ccc' }}>
            ({datosFiltradosPorProyecto.filter((x) => Number(x.linea) === Number(linea) && x.serie).length} módulos)
          </span>
        </h3>

        <div
          className="contenedor-linea-modulos"
          onDragOver={(e) => {
            if (!moduloEnDrag) return
            e.preventDefault()
            autoScrollLineaDuranteArrastre(e.currentTarget, e.clientX)
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              detenerAutoScrollArrastre()
            }
          }}
          style={{
            display: 'flex',
            gap: '2px',
            overflowX: 'auto',
            paddingBottom: '2px',
          }}
        >
          {puedeAgregarModulos && extremosIngresoPlantaActiva.includes('inicio') && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                abrirIngresoModuloEnExtremo(linea, 'inicio')
              }}
              style={{
                flex: '0 0 34px',
                minHeight: '60px',
                borderRadius: '5px',
                border: '1px dashed #607d8b',
                background: '#111d24',
                color: '#cfd8dc',
                fontSize: '20px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
              title="Ingresar módulo por calle acopio"
            >
              +
            </button>
          )}
          {datosFiltradosPorProyecto
            .filter((x) => Number(x.linea) === Number(linea))
            .filter((x) => x.serie)
            .map((pos) => (
              <div
                key={`${pos.linea}-${pos.posicion}`}
                className={`tarjeta-modulo-tablero tarjeta-modulo-compacta estado-${claseEstadoVisualModulo(pos)}${esSolicitudPruebaActiva(pos.solicitud_prueba) ? ' modulo-prueba-pendiente' : ''}`}
                draggable={puedeMoverModulos && pos.serie ? true : false}
                onDragStart={() => puedeMoverModulos && pos.serie && setModuloEnDrag(pos)}
                onDragOver={(e) => {
                  e.preventDefault()
                  e.currentTarget.style.opacity = '0.6'
                }}
                onDragLeave={(e) => {
                  e.currentTarget.style.opacity = '1'
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  e.currentTarget.style.opacity = '1'
                  detenerAutoScrollArrastre()
                  const idValido = typeof moduloEnDrag?.id === 'string' && moduloEnDrag.id !== 'null' && moduloEnDrag.id.trim() !== ''
                  const esMismo = moduloEnDrag?.id === pos.id
                  if (idValido && !esMismo) {
                    moverModulo(moduloEnDrag.id, linea, pos.posicion)
                  }
                  setModuloEnDrag(null)
                }}
                onDragEnd={() => {
                  detenerAutoScrollArrastre()
                  setModuloEnDrag(null)
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  cerrarVentanasEmergentes()

                  if (pos.serie) {
                    setNombreSolicitante('')
                    setRolSolicitante('')
                    setModuloSeleccionado(pos)
                    setSerieEditada(pos.serie)
                    setTipoEditado(pos.tipo)
                    setProyectoEditado(pos.proyecto)
                    setResponsableEditado(pos.responsable || '')
                    setEstadoEditado(pos.estado)
                    setLineaEditada(pos.linea)
                    setPosicionEditada(pos.posicion)
                    setFechaPruebaEditada(fechaParaInput(pos.fecha_prueba_electrica))
                    setNotaEditada(pos.nota || '')

                    if (['electrico', 'visor', 'analista', 'operador', 'admin'].includes(perfil?.rol)) {
                      cargarMaterialesModulo(pos.id)
                    }

                    if (esSolicitudPruebaActiva(pos.solicitud_prueba)) {
                      cargarNombreSolicitante(pos.solicitado_por, pos.id)
                    }
                  } else {
                    if (puedeAgregarModulos) {
                      setPosicionSeleccionada(pos)
                      setMostrarNuevoModulo(true)
                    }
                  }
                }}
                style={{
                  width: '78px',
                  minHeight: '76px',
                  padding: '5px',
                  borderRadius: '5px',
                  cursor: puedeMoverModulos && pos.serie ? 'grab' : 'pointer',
                  color: 'white',
                  boxSizing: 'border-box',
                  flex: '0 0 78px',
                  fontSize: '9px',
                  transition: 'opacity 0.2s',
                }}
              >
                <ContenidoTarjetaModulo modulo={pos} compacto onMostrarObservacion={mostrarObservacionAlerta} />
              </div>
            ))}
          {puedeAgregarModulos && extremosIngresoPlantaActiva.includes('fin') && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                abrirIngresoModuloEnExtremo(linea, 'fin')
              }}
              style={{
                flex: '0 0 34px',
                marginLeft: extremosIngresoPlantaActiva.includes('inicio') ? 0 : 'auto',
                minHeight: '60px',
                borderRadius: '5px',
                border: '1px dashed #607d8b',
                background: '#111d24',
                color: '#cfd8dc',
                fontSize: '20px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
              title={extremosIngresoPlantaActiva.includes('inicio') ? 'Ingresar módulo por calle agua' : 'Ingresar módulo por el extremo derecho'}
            >
              +
            </button>
          )}
        </div>
      </div>
    ))}
  </div>
) : (
  <div onClick={cerrarPanelesYModulo}>
    {lineasPlantaActiva.map((linea) => (
      <div key={linea} style={{ marginBottom: '30px' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', fontSize: '22px' }}>
          <span style={{ fontWeight: '800', textTransform: 'uppercase' }}>
            Línea {etiquetaLinea(linea)}
          </span>
          <span style={{ fontWeight: '500', fontSize: '18px', color: '#ccc' }}>
            ({datosFiltradosPorProyecto.filter((x) => Number(x.linea) === Number(linea) && x.serie).length} módulos)
          </span>
        </h2>

        <div
          className="contenedor-linea-modulos"
          onDragOver={(e) => {
            if (!moduloEnDrag) return
            e.preventDefault()
            autoScrollLineaDuranteArrastre(e.currentTarget, e.clientX)
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              detenerAutoScrollArrastre()
            }
          }}
          style={{
            display: 'flex',
            gap: '10px',
            overflowX: 'auto',
            paddingBottom: '6px',
          }}
        >
          {puedeAgregarModulos && extremosIngresoPlantaActiva.includes('inicio') && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                abrirIngresoModuloEnExtremo(linea, 'inicio')
              }}
              style={{
                flex: '0 0 54px',
                minHeight: '120px',
                borderRadius: '8px',
                border: '1px dashed #607d8b',
                background: '#111d24',
                color: '#cfd8dc',
                fontSize: '30px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
              title="Ingresar módulo por calle acopio"
            >
              +
            </button>
          )}
          {datosFiltradosPorProyecto
            .filter((x) => Number(x.linea) === Number(linea))
            .filter((x) => x.serie)
            .map((pos) => (
              <div
                key={`${pos.linea}-${pos.posicion}`}
                className={`tarjeta-modulo-tablero estado-${claseEstadoVisualModulo(pos)}${esSolicitudPruebaActiva(pos.solicitud_prueba) ? ' modulo-prueba-pendiente' : ''}`}
                draggable={puedeMoverModulos && pos.serie ? true : false}
                onDragStart={() => puedeMoverModulos && pos.serie && setModuloEnDrag(pos)}
                onDragOver={(e) => {
                  e.preventDefault()
                  e.currentTarget.style.opacity = '0.6'
                }}
                onDragLeave={(e) => {
                  e.currentTarget.style.opacity = '1'
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  e.currentTarget.style.opacity = '1'
                  detenerAutoScrollArrastre()
                  const idValido = typeof moduloEnDrag?.id === 'string' && moduloEnDrag.id !== 'null' && moduloEnDrag.id.trim() !== ''
                  const esMismo = moduloEnDrag?.id === pos.id
                  if (idValido && !esMismo) {
                    moverModulo(moduloEnDrag.id, linea, pos.posicion)
                  }
                  setModuloEnDrag(null)
                }}
                onDragEnd={() => {
                  detenerAutoScrollArrastre()
                  setModuloEnDrag(null)
                }}

                onClick={(e) => {
  e.stopPropagation()
  cerrarVentanasEmergentes()

  if (pos.serie) {

    setNombreSolicitante('')
    setRolSolicitante('')

    setModuloSeleccionado(pos)

    setSerieEditada(pos.serie)
    setTipoEditado(pos.tipo)
    setProyectoEditado(pos.proyecto)
    setResponsableEditado(pos.responsable || '')
    setEstadoEditado(pos.estado)
    setLineaEditada(pos.linea)
    setPosicionEditada(pos.posicion)
    setFechaPruebaEditada(fechaParaInput(pos.fecha_prueba_electrica))
    setNotaEditada(pos.nota || '')

    if (['electrico', 'visor', 'analista', 'operador', 'admin'].includes(perfil?.rol)) {
      cargarMaterialesModulo(pos.id)
    }

    if (esSolicitudPruebaActiva(pos.solicitud_prueba)) {
      cargarNombreSolicitante(pos.solicitado_por, pos.id)
    }

  } else {
    if (puedeAgregarModulos) {
      setPosicionSeleccionada(pos)
      setMostrarNuevoModulo(true)
    }

  }
}}
                style={{
                  width: '140px',
                  minHeight: '132px',
                  padding: '9px',
                  borderRadius: '8px',
                  cursor: puedeMoverModulos && pos.serie ? 'grab' : 'pointer',
                  color: 'white',
                  boxSizing: 'border-box',
                  flex: '0 0 140px',
                  transition: 'opacity 0.2s',
                }}
              >
                <ContenidoTarjetaModulo modulo={pos} onMostrarObservacion={mostrarObservacionAlerta} />
              </div>
            ))}
          {puedeAgregarModulos && extremosIngresoPlantaActiva.includes('fin') && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                abrirIngresoModuloEnExtremo(linea, 'fin')
              }}
              style={{
                flex: '0 0 54px',
                marginLeft: extremosIngresoPlantaActiva.includes('inicio') ? 0 : 'auto',
                minHeight: '120px',
                borderRadius: '8px',
                border: '1px dashed #607d8b',
                background: '#111d24',
                color: '#cfd8dc',
                fontSize: '30px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
              title={extremosIngresoPlantaActiva.includes('inicio') ? 'Ingresar módulo por calle agua' : 'Ingresar módulo por el extremo derecho'}
            >
              +
            </button>
          )}
        </div>
      </div>
    ))}
  </div>
)}
</section>
      

      {esSolicitudPruebaActiva(moduloSeleccionado?.solicitud_prueba) && puedeResolverPrueba && (
        <div
          onClick={cerrarPanelesFlotantes}
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: 'calc(100vw - 32px)',
            maxWidth: '380px',
            maxHeight: 'calc(100vh - 32px)',
            overflowY: 'auto',
            boxSizing: 'border-box',
            background: '#222',
            padding: '20px',
            border: '2px solid orange',
            borderRadius: '10px',
            zIndex: 1100,
            color: 'white',
          }}
        >
          <h2 style={{ marginTop: 0 }}>{'\u26A1'} PRUEBA ELÉCTRICA SOLICITADA</h2>
          <p style={{ marginBottom: '8px' }}>
            <strong>Módulo:</strong> {moduloSeleccionado.serie}
          </p>
          <p style={{ marginBottom: '20px' }}>
            <strong>Solicitado por:</strong>{' '}
            {nombreSolicitante || 'Cargando...'}
            {rolSolicitante && ` (${rolSolicitante})`}
          </p>

          {puedeFinalizarModulos && protocolosHabilitadosPlanta && (
            <button
              onClick={abrirResumenMateriales}
              style={{ width: '100%', marginBottom: '10px', padding: '12px' }}
            >
              Resumen materiales
            </button>
          )}

          {puedeUsarProtocoloPlanta && (
            <button
              onClick={abrirProtocoloEntrega}
              style={{ width: '100%', marginBottom: '10px', padding: '12px' }}
            >
              Protocolo de entrega
            </button>
          )}

          <button
            onClick={aprobarPruebaElectrica}
            style={{
              width: '100%',
              padding: '12px',
              backgroundColor: '#2e7d32',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
            }}
          >
            ✔ Aprobar prueba
          </button>

          <button
            onClick={rechazarPruebaElectrica}
            style={{
              width: '100%',
              marginTop: '10px',
              padding: '12px',
              backgroundColor: '#c62828',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
            }}
          >
            ✖ Rechazar solicitud
          </button>

          <button
            onClick={limpiarEstadosModal}
            style={{ width: '100%', marginTop: '10px', padding: '12px' }}
          >
            Cerrar
          </button>
        </div>
      )}

      {moduloSeleccionado &&
       !(esSolicitudPruebaActiva(moduloSeleccionado.solicitud_prueba) && puedeResolverPrueba) && (
  <ModalModulo>
    <EncabezadoModalModulo
      puedeVerMenuModulo={puedeVerMenuModulo}
      puedeFinalizarModulos={puedeFinalizarModulos}
      finalizandoModulo={finalizandoModulo}
      puedeEliminarModulo={perfil?.rol === 'admin'}
      materialesProtocoloHabilitados={protocolosHabilitadosPlanta}
      mostrarMenuModulo={mostrarMenuModulo}
      pruebaBloqueada={
        esEstadoPruebaElectrica(moduloSeleccionado?.estado) ||
        esSolicitudPruebaActiva(moduloSeleccionado?.solicitud_prueba)
      }
      puedeDejarObservacionAlerta={puedeDejarObservacionAlerta}
      onToggleMenu={(e) => {
        e.stopPropagation()
        setMostrarMenuModulo((actual) => !actual)
      }}
      onEliminarModulo={() => {
        setMostrarMenuModulo(false)
        eliminarModuloSinRegistro()
      }}
      onAbrirEditorMateriales={abrirEditorMateriales}
      onAbrirSolicitadoVsCobrado={abrirSolicitadoVsCobrado}
      onSolicitarPrueba={() => {
        setMostrarMenuModulo(false)
        solicitarPruebaElectrica()
      }}
      onDejarObservacion={dejarObservacionAlerta}
      onFinalizarModulo={finalizarModulo}
    />

    {perfil?.rol === 'electrico' ? (
      <VistaElectricoModulo
        serieEditada={serieEditada}
        tipoEditado={tipoEditado}
        proyectoEditado={proyectoEditado}
        notaEditada={notaEditada}
        setNotaEditada={setNotaEditada}
        onGuardarNota={guardarCambios}
      >
        {protocolosHabilitadosPlanta && <FormularioElectrico
          secciones={seccionesFormularioElectrico}
          valores={formulariosElectricos[moduloSeleccionado?.id] || {}}
          onChange={actualizarMaterialFormulario}
        />}
      </VistaElectricoModulo>
    ) : (
      <FormularioDatosModulo
        serieEditada={serieEditada}
        setSerieEditada={setSerieEditada}
        tipoEditado={tipoEditado}
        setTipoEditado={setTipoEditado}
        proyectoEditado={proyectoEditado}
        setProyectoEditado={setProyectoEditado}
        lineaEditada={lineaEditada}
        setLineaEditada={setLineaEditada}
        estadoEditado={estadoEditado}
        setEstadoEditado={setEstadoEditado}
        fechaPruebaEditada={fechaPruebaEditada}
        setFechaPruebaEditada={setFechaPruebaEditada}
        responsableEditado={responsableEditado}
        setResponsableEditado={setResponsableEditado}
        notaEditada={notaEditada}
        setNotaEditada={setNotaEditada}
        lineasDisponibles={lineasPlantaActiva}
        puedeEditarDatosModulo={puedeEditarDatosModulo}
        esTipoBodega={esTipoBodega}
        estaDentroDeGarantia={estaDentroDeGarantia}
      />
    )}
    <BotonesModalModulo
      perfilRol={perfil?.rol}
      moduloSeleccionado={moduloSeleccionado}
      puedeEditarDatosModulo={puedeEditarDatosModulo}
      puedeUsarProtocolo={puedeUsarProtocoloPlanta}
      materialesProtocoloHabilitados={protocolosHabilitadosPlanta}
      esEstadoPruebaElectrica={esEstadoPruebaElectrica}
      esSolicitudPruebaActiva={esSolicitudPruebaActiva}
      onGuardarCambios={guardarCambios}
      onSolicitarMaterial={abrirSolicitudMaterialDesdeModulo}
      onVerMaterialSolicitado={() => setMostrarMaterialSolicitadoSerie(true)}
      onSolicitarPrueba={solicitarPruebaElectrica}
      onCancelarSolicitudPrueba={cancelarSolicitudPruebaElectrica}
      onAbrirResumenMateriales={abrirResumenMateriales}
      onAbrirProtocolo={abrirProtocoloEntrega}
      onCerrar={limpiarEstadosModal}
    />
  </ModalModulo>
)}

{mostrarMaterialSolicitadoSerie && moduloSeleccionado?.serie && perfil?.rol === 'electrico' && (
  <MaterialSolicitadoSerieModal
    key={moduloSeleccionado.id}
    serie={moduloSeleccionado.serie}
    onConsultar={() => consultarMaterialSolicitadoModulo(moduloSeleccionado.id)}
    onCerrar={() => setMostrarMaterialSolicitadoSerie(false)}
  />
)}

{mostrarResumenMateriales && moduloSeleccionado && protocolosHabilitadosPlanta && (
  <ResumenMaterialesModal
    modulo={moduloSeleccionado}
    cargandoMateriales={cargandoMateriales}
    resumenMateriales={resumenMateriales}
    onCerrar={() => setMostrarResumenMateriales(false)}
    onClickFondo={cerrarPanelesFlotantes}
  />
)}

{mostrarSolicitadoVsCobrado && moduloSeleccionado && protocolosHabilitadosPlanta && (
  <SolicitadoVsCobradoModal
    serie={moduloSeleccionado.serie}
    filas={filasSolicitadoVsCobrado}
    cargando={cargandoSolicitadoVsCobrado}
    error={errorSolicitadoVsCobrado}
    onCerrar={() => setMostrarSolicitadoVsCobrado(false)}
    onClickFondo={() => setMostrarSolicitadoVsCobrado(false)}
  />
)}

{mostrarEditorMateriales && moduloSeleccionado && puedeVerMenuModulo && protocolosHabilitadosPlanta && (
  <EditorMaterialesModal
    modulo={moduloSeleccionado}
    cargandoMateriales={cargandoMateriales}
    onGuardar={guardarMaterialesModulo}
    onCerrar={cerrarEditorMateriales}
    onClickFondo={cerrarPanelesFlotantes}
  >
    <FormularioElectrico
      secciones={seccionesFormularioElectrico}
      valores={formulariosElectricos[moduloSeleccionado?.id] || {}}
      onChange={actualizarMaterialFormulario}
    />
  </EditorMaterialesModal>
)}

{mostrarResumenGerencial && puedeVerResumenGerencial && (
  <ResumenGerencialModal
    registros={registrosResumenGerencial}
    materiales={materialesResumenGerencial}
    usuarioId={session?.user?.id || perfil?.email || ''}
    anio={anioResumenGerencial}
    cargando={cargandoResumenGerencial}
    error={errorResumenGerencial}
    onCambiarAnio={(nuevoAnio) => {
      setAnioResumenGerencial(nuevoAnio)
      cargarResumenGerencial(nuevoAnio)
    }}
    onActualizar={() => cargarResumenGerencial(anioResumenGerencial)}
    onCerrar={() => setMostrarResumenGerencial(false)}
  />
)}

{mostrarProtocolosMensuales && puedeVerProtocolosMensualesPlanta && (
  <ProtocolosMensualesModal onClickFondo={cerrarPanelesFlotantes}>
    <div className="protocolos-controles">
    <ProtocolosMensualesToolbar
      ingresos={ingresosProtocolosMensuales}
      formatearPrecio={formatearPrecioMaterial}
      rango={rangoProtocolosMensuales}
      fecha={fechaProtocolosMensuales}
      busqueda={busquedaProtocolosMensuales}
      totalResultados={protocolosMensuales.length}
      resultadosFiltrados={protocolosMensualesFiltrados.length}
      cargando={cargandoProtocolosMensuales}
      onCerrar={() => setMostrarProtocolosMensuales(false)}
      onIngresoManual={abrirIngresoManualProtocolo}
      puedeIngresarManual={puedeEditarProtocolosMensuales}
      onCambiarRango={(nuevoRango) => {
        setRangoProtocolosMensuales(nuevoRango)
        setFechaProtocolosMensuales(obtenerValorInicialRangoProtocolo(nuevoRango))
      }}
      onCambiarFecha={setFechaProtocolosMensuales}
      onActualizar={() => cargarProtocolosMensuales(fechaProtocolosMensuales, rangoProtocolosMensuales)}
      onCambiarBusqueda={setBusquedaProtocolosMensuales}
      onLimpiarBusqueda={() => setBusquedaProtocolosMensuales('')}
    />
    </div>

    <ProtocolosMensualesTabla
      protocolos={protocolosMensuales}
      protocolosFiltrados={protocolosMensualesFiltrados}
      cargando={cargandoProtocolosMensuales}
      encabezados={encabezadosProtocolosMensuales}
      conteoClaves={conteoClavesProtocolos}
      puedeEliminarProtocolosMensuales={puedeEliminarProtocolosMensuales}
      puedeEditarMetadatos={puedeEditarProtocolosMensuales}
      mostrarSoloIdOtPendiente={mostrarSoloIdOtPendiente}
      onAlternarIdOtPendiente={() => setMostrarSoloIdOtPendiente((actual) => !actual)}
      mostrarSoloConAlertaMensual={mostrarSoloConAlertaMensual}
      onAlternarAlertaMensual={() => setMostrarSoloConAlertaMensual((actual) => !actual)}
      BotonValorCobro={(props) => (
        <BotonValorCobro {...props} onAbrirDetalle={abrirDetalleCobro} />
      )}
      formatearFecha={formatearFecha}
      formatearPrecio={formatearPrecioMaterial}
      claveProtocoloUnico={claveProtocoloUnico}
      idOtEnEdicion={idOtEnEdicion}
      idsOtEnEdicion={idsOtEnEdicion}
      setIdsOtEnEdicion={setIdsOtEnEdicion}
      setIdOtEnEdicion={setIdOtEnEdicion}
      separarIdsOt={separarIdsOt}
      unirIdsOt={unirIdsOt}
      onEliminar={eliminarProtocoloMensual}
      onAbrirProtocolo={(registro) => abrirProtocoloDesdeBusqueda(registro, { soloLectura: !puedeEditarProtocolosMensuales })}
      onGuardarIdOt={guardarIdOtProtocoloMensual}
      onGuardarNotaAlerta={guardarNotaAlertaProtocoloMensual}
    />

  </ProtocolosMensualesModal>
)}

{mostrarBalanceMateriales && puedeVerBalanceMaterialesPlanta && (
  <BalanceMaterialesModal
    rango={rangoBalanceMateriales}
    fecha={fechaBalanceMateriales}
    cargando={cargandoBalanceMateriales}
    filas={balanceMateriales}
    registrosProtocolos={protocolosBalanceMateriales}
    itemsVales={valesBalanceMateriales}
    trazabilidadSolicitantes={trazabilidadMaterialesSolicitante}
    solicitantesDisponibles={solicitantesValeBodega}
    configMateriales={configBalanceMateriales}
    materialesCatalogados={catalogoPreciosMaterialesCompleto.flatMap((item) => [
      item.material,
      item.materialOriginal,
    ]).filter(Boolean)}
    catalogoPrecios={catalogoPreciosMaterialesCompleto}
    equivalenciasMateriales={equivalenciasMateriales}
    preciosMateriales={preciosMateriales}
    preciosCompraMateriales={preciosCompraMateriales}
    lineasDisponibles={lineasPlantaActiva}
    formatearPrecio={formatearPrecioMaterial}
    onCambiarRango={(nuevoRango) => {
      setRangoBalanceMateriales(nuevoRango)
      setFechaBalanceMateriales(obtenerValorInicialRangoProtocolo(nuevoRango))
    }}
    onCambiarFecha={setFechaBalanceMateriales}
    onActualizar={() => cargarBalanceMateriales(fechaBalanceMateriales, rangoBalanceMateriales)}
    onActualizarConfigMaterial={actualizarConfigBalanceMaterial}
    puedeVerPorGrupo={perfil?.rol !== 'visor'}
    puedeEditarConfiguracion={puedeEditarConfigBalanceMateriales}
    onCerrar={() => setMostrarBalanceMateriales(false)}
    onClickFondo={cerrarPanelesFlotantes}
  />
)}

{mostrarBalanceMantencion && puedeVerBalanceMantencionPlanta && (
  <BalanceMantencionModal
    rango={rangoBalanceMantencion}
    fecha={fechaBalanceMantencion}
    cargando={cargandoBalanceMantencion}
    protocolos={protocolosBalanceMantencion}
    materiales={materialesBalanceMantencion}
    sueldos={sueldosBalanceMantencion}
    formatearPrecio={formatearPrecioMaterial}
    onCambiarRango={(nuevoRango) => {
      setRangoBalanceMantencion(nuevoRango)
      setFechaBalanceMantencion(obtenerValorInicialRangoProtocolo(nuevoRango))
    }}
    onCambiarFecha={setFechaBalanceMantencion}
    onCambiarSueldos={setSueldosBalanceMantencion}
    onActualizar={() => cargarBalanceMantencion(fechaBalanceMantencion, rangoBalanceMantencion)}
    onCerrar={() => setMostrarBalanceMantencion(false)}
    onClickFondo={cerrarPanelesFlotantes}
  />
)}

{mostrarValesBodega && puedeVerValesBodega && (
  <ValesBodegaModal
    fecha={fechaValeBodega}
    archivo={archivoValeBodega}
    filas={filasValeBodega}
    valesDia={valesBodegaDia}
    serieVale={serieValeBodega}
    solicitanteVale={solicitanteValeBodega}
    solicitantes={solicitantesValeBodega}
    observacionVale={observacionValeBodega}
    modoManual={modoValeManual}
    cargando={leyendoValeBodega}
    cargandoValesDia={cargandoValesBodegaDia}
    guardando={guardandoValeBodega}
    opcionesMaterialBalance={opcionesMaterialesBalance}
    onCambiarFecha={cambiarFechaValeBodega}
    onCambiarSerie={setSerieValeBodega}
    onCambiarArchivo={setArchivoValeBodega}
    onCambiarSolicitante={setSolicitanteValeBodega}
    onCambiarObservacion={setObservacionValeBodega}
    onPrepararValeManual={prepararValeManualBodega}
    onLeerVale={leerValeBodega}
    onAgregarFila={() => agregarFilaValeBodega()}
    onActualizarFila={actualizarFilaValeBodega}
    onEliminarFila={eliminarFilaValeBodega}
    onGuardar={guardarValeBodega}
    onCerrar={() => setMostrarValesBodega(false)}
    onClickFondo={cerrarPanelesFlotantes}
  />
)}

{mostrarProyeccionMateriales && puedeVerProyeccionMateriales && (
  <ProyeccionMaterialesModal
    pedidos={pedidosProyeccionMateriales}
    resumenMensual={resumenProyeccionMateriales}
    periodos={periodosProyeccionMateriales}
    periodosFuturos={periodosFuturosProyeccion}
    inventario={inventarioParaProyeccion?.items || []}
    bodega={inventarioParaProyeccion ? obtenerNombreBodega(obtenerBodegaInventario(inventarioParaProyeccion) || bodegaActiva) : ''}
    planta={nombrePlantaActiva}
    cargando={cargandoProyeccionMateriales}
    error={errorProyeccionMateriales}
    onActualizar={() => cargarProyeccionMateriales()}
    onCerrar={() => setMostrarProyeccionMateriales(false)}
  />
)}

{(mostrarBodega || esRolBodega) && puedeVerBodega && (
  <BodegaModal
    key={bodegaActiva}
    modoSoloBodega={esRolBodega}
    puedeOperarBodega={puedeOperarComoBodega}
    puedeAdministrar={puedeAdministrarBodega}
    puedeVerPedidosHoy={puedeVerPedidosBodegaHoy}
    puedeEditarPedidos={puedeEditarPedidosBodega}
    puedeEditarPedidosEntregados={puedeEditarPedidosEntregadosBodega}
    puedeEditarDatosVale={puedeEditarDatosValeBodega}
    puedeGestionarPedidos={puedeOperarComoBodega}
    puedeEntregarPedidos={puedeEntregarPedidosBodega}
    puedeAprobarPedidos={puedeRevisarSolicitudesBodega}
    puedeCrearPedido={puedeCrearPedidoBodega}
    bodegaActiva={bodegaActiva}
    nombreBodegaActiva={nombreBodegaActiva}
    puedeSeleccionarBodega={perfil?.rol === 'admin'}
    bodegasDisponibles={bodegasDisponibles}
    onCrearBodegaObra={crearNuevaBodegaObra}
    onEliminarBodegaObra={eliminarBodegaObraActual}
    archivo={archivoInventarioBodega}
    inventarios={inventariosBodega}
    solicitantes={solicitantesValeBodega}
    inventarioSeleccionadoId={inventarioBodegaSeleccionadoId}
    cargandoInventarios={cargandoInventariosBodega}
    errorInventarios={errorInventariosBodega}
    leyendo={leyendoInventarioBodega}
    guardandoPedido={guardandoPedidoBodega}
    guardandoDevolucion={guardandoDevolucionBodega}
    guardandoRecepcion={guardandoRecepcionBodega}
    proximoNumeroRecepcion={proximoNumeroRecepcionBodega}
    cargandoProximoNumeroRecepcion={cargandoProximoNumeroRecepcion}
    guardandoCorreccionInventario={guardandoCorreccionInventario}
    historialCorreccionesInventario={historialCorreccionesInventario}
    cargandoHistorialCorreccionesInventario={cargandoHistorialCorreccionesInventario}
    guardandoMermaInventario={guardandoMermaInventario}
    proximoNumeroMerma={proximoNumeroMermaBodega}
    cargandoProximoNumeroMerma={cargandoProximoNumeroMerma}
    guardandoSalida={guardandoDespachoBodega}
    proximoNumeroDespacho={proximoNumeroDespachoBodega}
    cargandoProximoNumeroDespacho={cargandoProximoNumeroDespacho}
    entregandoSolicitudBodega={entregandoSolicitudBodega}
    recepcionandoDevolucionBodega={recepcionandoDevolucionBodega}
    recepcionandoTraspasoBodega={recepcionandoTraspasoBodega}
    puedeExportarInventario={puedeExportarInventarioBodega}
    puedeConsultarMermas={puedeConsultarMermasBodega}
    alertasBodega={alertasBodega}
    alertaInicialId={alertaBodegaInicialId}
    pedidosBodegaHoy={pedidosBodegaHoy}
    mostrarPedidosBodegaHoy={mostrarPedidosBodegaHoy}
    devolucionesBodegaHoy={devolucionesBodegaHoy}
    mostrarDevolucionesBodegaHoy={mostrarDevolucionesBodegaHoy}
    historialValesBodega={historialValesBodega}
    misPedidosBodega={misPedidosBodega}
    cargandoMisPedidosBodega={cargandoMisPedidosBodega}
    errorMisPedidosBodega={errorMisPedidosBodega}
    mostrarHistorialValesBodega={mostrarHistorialValesBodega}
    fechaHistorialValesBodega={fechaHistorialValesBodega}
    cargandoHistorialValesBodega={cargandoHistorialValesBodega}
    recepcionesBodega={recepcionesBodega}
    mostrarRecepcionesBodega={mostrarRecepcionesBodega}
    rangoRecepcionesBodega={rangoRecepcionesBodega}
    fechaRecepcionesBodega={fechaRecepcionesBodega}
    despachosBodega={despachosBodega}
    mostrarDespachosBodega={mostrarDespachosBodega}
    rangoDespachosBodega={rangoDespachosBodega}
    fechaDespachosBodega={fechaDespachosBodega}
    codigosBarraBodega={codigosBarraBodega}
    modulos={datos}
    cargandoCodigosBarraBodega={cargandoCodigosBarraBodega}
    guardandoCodigoBarraBodega={guardandoCodigoBarraBodega}
    solicitudMaterialInicial={solicitudMaterialBodegaInicial}
    seccionInicial={seccionBodegaInicial}
    soloSolicitarMaterial={perfil?.rol === 'electrico'}
    usuarioActual={{ id: session?.user?.id, nombre: perfil?.nombre || perfil?.email || session?.user?.email || '' }}
    onCambiarBodegaActiva={cambiarBodegaActivaAdmin}
    onCambiarArchivo={setArchivoInventarioBodega}
    onLeerArchivo={leerInventarioBodega}
    onGuardarPedido={guardarPedidoBodega}
    onGuardarDevolucion={guardarDevolucionBodegaConMateriales}
    onGuardarRecepcion={guardarRecepcionBodega}
    onActualizarProximoNumeroRecepcion={cargarProximoNumeroRecepcionBodega}
    onCorregirInventario={corregirInventarioBodega}
    onActualizarHistorialCorreccionesInventario={cargarHistorialCorreccionesInventarioBodega}
    onEliminarItemInventario={eliminarItemInventarioBodega}
    onCargarPaginaMermas={cargarPaginaMermasBodega}
    onVolverABodega={() => setSeccionBodegaInicial({ nombre: '', id: Date.now() })}
    onDescargarInformeMermas={puedeConsultarMermasBodega ? descargarInformeMermas : undefined}
    onRegistrarMermaInventario={registrarMermaInventarioBodega}
    onActualizarProximoNumeroMerma={cargarProximoNumeroMermaBodega}
    onGuardarSalida={guardarDespachoBodega}
    onActualizarProximoNumeroDespacho={cargarProximoNumeroDespachoBodega}
    onEntregarSolicitudBodega={entregarSolicitudBodega}
    onRecepcionarDevolucionBodega={recepcionarDevolucionBodega}
    onGestionarVale={gestionarValeBodega}
    onRecepcionarTraspasoBodega={recepcionarTraspasoBodega}
    onAprobarSolicitudBodega={aprobarSolicitudBodega}
    onDenegarSolicitudBodega={denegarSolicitudBodega}
    onEditarSolicitudBodega={editarSolicitudBodega}
    onImprimirPedidos={imprimirPedidosBodegaHoy}
    onImprimirPedidosGeneral={imprimirPedidosBodegaHoyGeneral}
    onImprimirHistorialVales={imprimirHistorialValesBodega}
    onImprimirHistorialValesGeneral={imprimirHistorialValesBodegaGeneral}
    onTogglePedidosBodegaHoy={alternarPanelPedidosBodegaHoy}
    onToggleDevolucionesBodegaHoy={alternarPanelDevolucionesBodegaHoy}
    onToggleHistorialValesBodega={async () => {
      const abrir = !mostrarHistorialValesBodega
      setMostrarHistorialValesBodega(abrir)
      if (abrir) await cargarHistorialValesBodega(fechaHistorialValesBodega)
    }}
    onCambiarFechaHistorialValesBodega={(fecha) => {
      setFechaHistorialValesBodega(fecha)
      cargarHistorialValesBodega(fecha)
    }}
    onActualizarHistorialValesBodega={() => cargarHistorialValesBodega(fechaHistorialValesBodega)}
    onActualizarMisPedidosBodega={cargarMisPedidosBodega}
    onToggleRecepcionesBodega={alternarPanelRecepcionesBodega}
    onCambiarRangoRecepcionesBodega={cambiarRangoRecepcionesBodega}
    onCambiarFechaRecepcionesBodega={cambiarFechaRecepcionesBodega}
    onActualizarRecepcionesBodega={() => cargarRecepcionesBodega()}
    onToggleDespachosBodega={alternarPanelDespachosBodega}
    onCambiarRangoDespachosBodega={cambiarRangoDespachosBodega}
    onCambiarFechaDespachosBodega={cambiarFechaDespachosBodega}
    onActualizarDespachosBodega={() => cargarDespachosBodega()}
    onActualizarCodigosBarraBodega={cargarCodigosBarraBodega}
    onCerrarCodigosBarraBodega={() => setSeccionBodegaInicial({ nombre: '', id: Date.now() })}
    onGuardarCodigoBarraBodega={guardarCodigoBarraBodega}
    onEliminarCodigoBarraBodega={eliminarCodigoBarraBodega}
    onActualizarAlertasBodega={cargarAlertasBodega}
    onConsumirAlertaInicial={() => setAlertaBodegaInicialId('')}
    onActualizarPedidoBodega={async (id) => {
      const { vale, error } = await cargarValeBodegaPorIdSupabase({ supabase, id, conservarDetalleOriginal: true })
      if (error) console.error('No se pudo actualizar el pedido abierto', error)
      if (vale?.tipo_ingreso === 'pedido_app' && !esSolicitudCerradaBodega(vale) && esSolicitudPendienteRevisionBodega(vale)) {
        return { ...vale, estado_bodega: 'solicitado' }
      }
      return vale
    }}
    onBuscarMateriales={buscarMaterialesBodega}
    onSeleccionarInventario={setInventarioBodegaSeleccionadoId}
    onCerrar={() => {
      if (esRolBodega) {
        supabase.auth.signOut()
        return
      }
      setMostrarBodega(false)
    }}
    onClickFondo={cerrarPanelesFlotantes}
  />
)}

{inventarioParaExportar && (mostrarBodega || esRolBodega) && puedeExportarInventarioBodega && (
  <ExportarInventarioDialogo
    inventario={inventarioParaExportar}
    onExportar={exportarInventarioBodegaActual}
    onCerrar={() => setInventarioParaExportar(null)}
  />
)}

{mostrarPreciosMateriales && puedeVerPreciosMaterialesPlanta && (
  <PreciosMaterialesModal
    puedeEditar={puedeEditarPreciosMateriales}
    puedeVerCompra={puedeVerPreciosCompraMateriales}
    cargando={cargandoPreciosMateriales}
    guardando={guardandoPreciosMateriales}
    secciones={seccionesCatalogoPreciosCompleto}
    catalogo={catalogoPreciosMaterialesCompleto}
    precios={preciosMateriales}
    preciosCompra={preciosCompraMateriales}
    codigosBodega={codigosBodegaMateriales}
    precioEnEdicion={precioMaterialEnEdicion}
    formatearPrecio={formatearPrecioMaterial}
    onActualizarPrecio={actualizarPrecioMaterial}
    onActualizarCodigoBodega={actualizarCodigoBodegaMaterial}
    onCambiarEdicion={setPrecioMaterialEnEdicion}
    onRenombrarMaterial={renombrarMaterialCatalogoPrecios}
    onAgregarMaterial={agregarMaterialCatalogoPrecios}
    onEliminarMaterial={eliminarMaterialCatalogoPrecios}
    onGuardar={guardarPreciosMateriales}
    onCerrar={() => setMostrarPreciosMateriales(false)}
    onClickFondo={cerrarPanelesFlotantes}
  />
)}

{mostrarEquivalenciasMateriales && puedeAdministrarEquivalenciasPlanta && (
  <EquivalenciasMaterialesModal
    equivalencias={equivalenciasMateriales}
    materialesCatalogo={catalogoPreciosMaterialesCompleto.map((item) => item.material)}
    cargando={cargandoEquivalenciasMateriales}
    guardando={guardandoEquivalenciasMateriales}
    onGuardar={guardarEquivalenciasMateriales}
    onCerrar={() => setMostrarEquivalenciasMateriales(false)}
  />
)}

{detalleCobroSeleccionado && (
  <DetalleCobroModal
    detalle={detalleCobroSeleccionado}
    puedeAjustar={puedeAjustarValoresProtocolos}
    ajusteCobro={ajusteCobroMensual}
    setAjusteCobro={setAjusteCobroMensual}
    formatearPrecio={formatearPrecioMaterial}
    claveItemCobro={claveItemCobro}
    onGuardarAjuste={guardarAjusteValorizacionProtocolo}
    onCerrar={() => setDetalleCobroSeleccionado(null)}
    onClickFondo={cerrarPanelesFlotantes}
  />
)}

{mostrarProtocoloEntrega && moduloSeleccionado && protocolosHabilitadosPlanta && (
  <ProtocoloEntrega
    key={`${session.user.id}-${plantaActiva}-${protocoloManualMensual ? 'manual' : protocoloDesdeHistorial ? 'historial' : 'actual'}-${moduloSeleccionado.id}-${versionProtocoloEntrega}`}
    claveBorrador={claveBorradorProtocolo(
      session.user.id,
      plantaActiva,
      protocoloManualMensual ? 'manual' : protocoloDesdeHistorial ? 'historial' : 'actual',
      moduloSeleccionado.id,
    )}
    modulo={moduloSeleccionado}
    responsable={responsableProtocolo}
    datosIniciales={datosProtocoloEntrega}
    materiales={formulariosElectricos[moduloSeleccionado.id] || {}}
    onGuardar={guardarProtocoloEntrega}
    soloLectura={protocoloSoloLecturaBusqueda || (!protocoloManualMensual && (protocoloDesdeHistorial ? perfil?.rol !== 'admin' : !puedeEditarDatosProtocolo))}
    materialesSoloLectura={protocoloSoloLecturaBusqueda || (!protocoloManualMensual && (protocoloDesdeHistorial ? perfil?.rol !== 'admin' : !puedeEditarProtocolo))}
    moduloEditable={protocoloManualMensual && !protocoloSoloLecturaBusqueda}
    datosModuloEditables={perfil?.rol === 'admin' && !protocoloSoloLecturaBusqueda}
    onCerrar={() => {
      setMostrarProtocoloEntrega(false)
      setProtocoloSoloLecturaBusqueda(false)
      setProtocoloDesdeHistorial(false)
      setProtocoloManualMensual(false)
    }}
  />
)}

{mostrarReintegrar && puedeAgregarModulos && (
  <ReintegrarModuloModal
    ultimosFinalizados={ultimosFinalizados}
    historialSeleccionado={historialSeleccionadoReintegrar}
    serie={serieReintegrar}
    linea={lineaReintegrar}
    extremo={extremoReintegrar}
    lineasDisponibles={lineasPlantaActiva}
    extremosDisponibles={extremosIngresoPlantaActiva}
    reintegrando={reintegrandoModulo}
    formatearFecha={formatearFecha}
    onSeleccionarHistorial={seleccionarHistorialParaReintegrar}
    onCambiarSerie={setSerieReintegrar}
    onLimpiarHistorialSeleccionado={() => setHistorialSeleccionadoReintegrar(null)}
    onCambiarLinea={setLineaReintegrar}
    onCambiarExtremo={setExtremoReintegrar}
    onReintegrar={reintegrarModuloFinalizado}
    onCerrar={() => setMostrarReintegrar(false)}
  />
)}

{mostrarKPI && (
  <div className="kpi-grid">
    <div style={{ color: '#ccc' }}>KPIs próximos a implementarse</div>
  </div>
)}

{mostrarDescargaProtocolos && puedeDescargarProtocolosPlanta && (
  <DescargaProtocolosDiariosModal
    fecha={fechaProtocolosDiarios}
    descargando={descargandoProtocolos}
    onCambiarFecha={setFechaProtocolosDiarios}
    onDescargar={generarDescargaProtocolosDiarios}
    onCerrar={() => setMostrarDescargaProtocolos(false)}
  />
)}

{mostrarUsuariosBodega && puedeAdministrarUsuariosBodega && (
  <UsuariosBodegaModal
    usuarios={usuariosBodega}
    bodegas={bodegasDisponibles}
    usuarioActualId={session?.user?.id}
    cargando={cargandoUsuariosBodega}
    guardando={guardandoUsuariosBodega}
    guardandoId={guardandoUsuarioBodegaId}
    onGuardarCambios={guardarAsignacionesUsuarios}
    onCrearUsuario={crearUsuarioDesdePanel}
    onCambiarEstado={cambiarEstadoUsuarioDesdePanel}
    onCambiarPassword={cambiarPasswordUsuarioDesdePanel}
    onEliminarUsuario={eliminarUsuarioDesdePanel}
    onCerrar={() => setMostrarUsuariosBodega(false)}
  />
)}

{mostrarAuditoria && puedeVerAuditoria && (
  <AuditoriaModal
    eventos={eventosAuditoria}
    cargando={cargandoAuditoria}
    error={errorAuditoria}
    limite={limiteAuditoria}
    onConsultar={consultarAuditoria}
    onCerrar={() => setMostrarAuditoria(false)}
  />
)}

{mostrarNuevoModulo && puedeAgregarModulos && (
  <div
    style={{
      position: 'fixed',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      background: '#222',
      padding: '20px',
      borderRadius: '10px',
      border: '1px solid white',
      width: '90vw',
      maxWidth: '360px',
      maxHeight: '90vh',
      overflowY: 'auto',
      boxSizing: 'border-box',
      zIndex: 1000,
      color: 'white',
    }}
  >
    <h2>Nuevo módulo</h2>

    <p>
      <strong>Línea:</strong> {etiquetaLinea(posicionSeleccionada?.linea)}
    </p>

    <input
      placeholder="Serie"
      value={serieNueva}
      onChange={(e) => setSerieNueva(e.target.value)}
      disabled={creandoModulo}
      style={{
        width: '100%',
        padding: '8px',
        marginBottom: '10px',
        opacity: creandoModulo ? 0.7 : 1,
      }}
    />

    <input
      placeholder="Tipo"
      value={tipoNuevo}
      onChange={(e) => setTipoNuevo(e.target.value)}
      disabled={creandoModulo}
      style={{
        width: '100%',
        padding: '8px',
        marginBottom: '10px',
        opacity: creandoModulo ? 0.7 : 1,
      }}
    />

    <input
      placeholder="Proyecto"
      value={proyectoNuevo}
      onChange={(e) => setProyectoNuevo(e.target.value)}
      disabled={creandoModulo}
      style={{
        width: '100%',
        padding: '8px',
        marginBottom: '10px',
        opacity: creandoModulo ? 0.7 : 1,
      }}
    />

    <input
      placeholder="Responsable"
      value={responsableNuevo}
      onChange={(e) => setResponsableNuevo(e.target.value)}
      disabled={creandoModulo}
      style={{
        width: '100%',
        padding: '8px',
        marginBottom: '10px',
        opacity: creandoModulo ? 0.7 : 1,
      }}
    />

    {creandoModulo && (
      <div style={{ marginBottom: '10px', color: '#90caf9', fontWeight: 700 }}>
        Guardando módulo...
      </div>
    )}

    <div
      style={{
        display: 'flex',
        gap: '10px',
      }}
    >
      <button
        onClick={crearModulo}
        disabled={creandoModulo}
        style={{
          padding: '10px',
          flex: 1,
          opacity: creandoModulo ? 0.7 : 1,
          cursor: creandoModulo ? 'not-allowed' : 'pointer',
        }}
      >
        {creandoModulo ? 'Guardando...' : 'Guardar'}
      </button>

      <button
        onClick={() => {
          if (!creandoModulo) setMostrarNuevoModulo(false)
        }}
        disabled={creandoModulo}
        style={{
          padding: '10px',
          flex: 1,
          opacity: creandoModulo ? 0.7 : 1,
          cursor: creandoModulo ? 'not-allowed' : 'pointer',
        }}
      >
        Cancelar
      </button>
    </div>
  </div>
)}
      </Suspense>
    </>
  )
}

export default App

