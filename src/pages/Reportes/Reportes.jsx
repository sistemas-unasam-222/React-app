import { useEffect, useMemo, useState } from 'react';
import { PageHeader, StatCard } from '../../components/CrudPage/CrudPage.jsx';
import {
  IconAlertTriangle,
  IconArrowRight,
  IconBarChart,
  IconBox,
  IconCart,
  IconCash,
  IconCheck,
  IconDownload,
  IconEye,
  IconPrinter,
  IconTruck,
  IconUser,
  IconUserGroup,
} from '../../components/icons/icons.jsx';
import { claseBadgeEstado } from '../../utils/badges.js';
import { obtenerDatosReporte, obtenerTurnosCajaReporte } from '../../api/reportes.js';
import { obtenerNegocio } from '../../api/negocio.js';
import { mensajeDeError } from '../../api/errores.js';
import { esBaja } from '../../api/colaboradores.js';
import { obtenerSesion } from '../../auth/sesion.js';
import {
  DIAS_AVISO_CONTRATO,
  construirReporteCaja,
  construirReporteCompras,
  construirReporteContratos,
  construirReporteVentas,
  csvReporteCaja,
  csvReporteCompras,
  csvReporteContratos,
  csvReporteGeneral,
  csvReporteVentas,
  descargarCsv,
  etiquetaVigenciaContrato,
  fechaIsoPeru,
  formatearFechaCorta,
  formatearFechaHora,
  formatearHora,
  formatearSoles,
  htmlReporteCaja,
  htmlReporteCompras,
  htmlReporteContratos,
  htmlReporteGeneral,
  htmlReporteVentas,
  imprimirReporteHtml,
  rangoDelPeriodo,
} from '../../utils/reportesExport.js';
import VistaPreviaReporte from './VistaPreviaReporte.jsx';
import './Reportes.css';

const MAX_CONTRATOS_AVISO = 5;

const TABS = [
  { id: 'ventas', label: 'Ventas', icon: IconCart },
  { id: 'compras', label: 'Compras', icon: IconTruck },
  { id: 'caja', label: 'Ingresos y egresos por caja', icon: IconCash },
  { id: 'contratos', label: 'Contratos', icon: IconUserGroup },
];

const TITULOS_REPORTE = {
  ventas: 'Reporte de Ventas e Inventario',
  compras: 'Reporte de Compras',
  caja: 'Reporte de Ingresos y Egresos por Caja',
  contratos: 'Reporte de Contratos de Colaboradores',
  todos: 'Reporte General del Negocio',
};

const NOMBRES_ARCHIVO_CSV = {
  ventas: 'reporte-ventas',
  compras: 'reporte-compras',
  caja: 'reporte-caja',
  contratos: 'reporte-contratos',
  todos: 'reporte-general',
};

function claseEstadoContrato(contrato) {
  if (esBaja(contrato.estadoContrato)) return 'crud__badge--rojo';
  if (!contrato.vigente) return 'crud__badge--ambar';
  if (contrato.diasRestantes != null && contrato.diasRestantes <= DIAS_AVISO_CONTRATO) {
    return 'crud__badge--ambar';
  }
  return 'crud__badge--verde';
}

function claseDiferencia(diferencia) {
  if (Math.abs(diferencia) < 0.005) return 'crud__badge--verde';
  return diferencia < 0 ? 'crud__badge--rojo' : 'crud__badge--ambar';
}

function textoDiferencia(diferencia) {
  if (Math.abs(diferencia) < 0.005) return 'Cuadró';
  return `${diferencia > 0 ? '+' : '−'}${formatearSoles(Math.abs(diferencia))}`;
}

function Reportes() {
  const [tab, setTab] = useState('ventas');
  const [periodo, setPeriodo] = useState('mensual');
  const [desdeManual, setDesdeManual] = useState('');
  const [hastaManual, setHastaManual] = useState('');

  // Filtros propios de cada sección
  const [metodoPagoVenta, setMetodoPagoVenta] = useState('');
  const [incluirAnuladas, setIncluirAnuladas] = useState(false);
  const [idProveedorFiltro, setIdProveedorFiltro] = useState('');
  const [idCajaFiltro, setIdCajaFiltro] = useState('');
  const [estadoContratoFiltro, setEstadoContratoFiltro] = useState('todos');
  const [cargoContratoFiltro, setCargoContratoFiltro] = useState('');

  // Datos cargados del backend
  const [datos, setDatos] = useState({
    ventas: [],
    productos: [],
    compras: [],
    contratos: [],
    cajas: [],
    erroresModulos: {},
  });
  const [negocio, setNegocio] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  // Turnos y movimientos de caja para el rango activo (se cargan al abrir
  // la pestaña Caja o al preparar una impresión/exportación que los incluya)
  const [estadoCaja, setEstadoCaja] = useState({ clave: '', turnos: [], error: '' });
  const [exportando, setExportando] = useState(false);
  const [errorExportacion, setErrorExportacion] = useState('');
  const [modoPrevia, setModoPrevia] = useState(null); // null | 'ventas' | 'compras' | 'caja' | 'contratos' | 'todos'

  useEffect(() => {
    let activo = true;
    obtenerNegocio()
      .then((n) => activo && setNegocio(n))
      .catch(() => {});
    obtenerDatosReporte()
      .then((res) => activo && setDatos(res))
      .catch((e) => activo && setError(mensajeDeError(e)))
      .finally(() => activo && setCargando(false));
    return () => {
      activo = false;
    };
  }, []);

  const rango = useMemo(
    () => rangoDelPeriodo(periodo, desdeManual, hastaManual),
    [periodo, desdeManual, hastaManual]
  );
  const claveRango = `${rango.desdeIso}|${rango.hastaIso}`;

  const ventasPeriodo = useMemo(
    () =>
      rango.rangoInvalido
        ? []
        : datos.ventas.filter((v) => v.fecha >= rango.desde && v.fecha <= rango.hasta),
    [datos.ventas, rango]
  );

  const comprasPeriodo = useMemo(
    () =>
      rango.rangoInvalido
        ? []
        : datos.compras.filter((c) => c.fecha >= rango.desde && c.fecha <= rango.hasta),
    [datos.compras, rango]
  );

  const necesitaCaja = tab === 'caja' || modoPrevia === 'caja' || modoPrevia === 'todos';
  const cajaCargada = estadoCaja.clave === claveRango;
  const cargandoCaja = !cargando && necesitaCaja && !rango.rangoInvalido && !cajaCargada;

  useEffect(() => {
    if (cargando || !necesitaCaja || rango.rangoInvalido || cajaCargada) return undefined;
    let activo = true;
    obtenerTurnosCajaReporte({
      desdeIso: rango.desdeIso,
      hastaIso: rango.hastaIso,
      ventasPeriodo,
    })
      .then((turnos) => {
        if (activo) setEstadoCaja({ clave: claveRango, turnos, error: '' });
      })
      .catch((e) => {
        if (activo) {
          setEstadoCaja({
            clave: claveRango,
            turnos: [],
            error: mensajeDeError(e, 'No se pudo cargar el detalle de caja.'),
          });
        }
      });
    return () => {
      activo = false;
    };
  }, [cargando, necesitaCaja, rango.rangoInvalido, rango.desdeIso, rango.hastaIso, claveRango, cajaCargada, ventasPeriodo]);

  const turnosCajaActivos = useMemo(
    () => (cajaCargada ? estadoCaja.turnos : []),
    [cajaCargada, estadoCaja.turnos]
  );

  // Reportes agregados (compartidos por UI, impresión A4/PDF y CSV)
  const reporteVentas = useMemo(
    () =>
      construirReporteVentas({
        ventas: ventasPeriodo,
        productos: datos.productos,
        incluirAnuladas,
        metodoPago: metodoPagoVenta,
      }),
    [ventasPeriodo, datos.productos, incluirAnuladas, metodoPagoVenta]
  );

  const reporteCompras = useMemo(
    () =>
      construirReporteCompras({
        compras: comprasPeriodo,
        idProveedor: idProveedorFiltro,
      }),
    [comprasPeriodo, idProveedorFiltro]
  );

  const reporteCaja = useMemo(
    () =>
      construirReporteCaja({
        turnos: turnosCajaActivos,
        idCaja: idCajaFiltro,
      }),
    [turnosCajaActivos, idCajaFiltro]
  );

  const reporteContratos = useMemo(
    () =>
      construirReporteContratos({
        contratos: datos.contratos,
        filtroEstado: estadoContratoFiltro,
        filtroCargo: cargoContratoFiltro,
        diasAviso: DIAS_AVISO_CONTRATO,
      }),
    [datos.contratos, estadoContratoFiltro, cargoContratoFiltro]
  );

  // Contratos próximos a vencer para el aviso rápido superior
  const porVencer = useMemo(
    () =>
      datos.contratos
        .filter(
          (c) =>
            c.vigente &&
            c.diasRestantes != null &&
            c.diasRestantes >= 0 &&
            c.diasRestantes <= DIAS_AVISO_CONTRATO
        )
        .sort((a, b) => a.diasRestantes - b.diasRestantes),
    [datos.contratos]
  );

  // Opciones dinámicas de filtros
  const metodosPagoOpciones = useMemo(
    () => [...new Set(ventasPeriodo.map((v) => v.metodoPago).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es')),
    [ventasPeriodo]
  );

  const proveedoresOpciones = useMemo(() => {
    const mapa = new Map();
    comprasPeriodo.forEach((c) => {
      if (c.idProveedor != null) mapa.set(String(c.idProveedor), c.proveedor);
    });
    return [...mapa.entries()].sort((a, b) => a[1].localeCompare(b[1], 'es'));
  }, [comprasPeriodo]);

  const cajasOpciones = useMemo(() => {
    const mapa = new Map();
    datos.cajas.forEach((c) => mapa.set(c.idCaja, c.nombreCaja));
    turnosCajaActivos.forEach((t) => {
      if (t.idCaja && !mapa.has(t.idCaja)) mapa.set(t.idCaja, t.nombreCaja);
    });
    return [...mapa.entries()].sort((a, b) => a[1].localeCompare(b[1], 'es'));
  }, [datos.cajas, turnosCajaActivos]);

  const cargosOpciones = useMemo(
    () => [...new Set(datos.contratos.map((c) => c.cargo).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es')),
    [datos.contratos]
  );

  // Garantiza que los turnos y movimientos de caja estén cargados antes de
  // imprimir o exportar Caja o el Reporte General desde cualquier pestaña.
  async function asegurarTurnosCaja() {
    if (rango.rangoInvalido) return [];
    if (estadoCaja.clave === claveRango) return estadoCaja.turnos;
    const turnos = await obtenerTurnosCajaReporte({
      desdeIso: rango.desdeIso,
      hastaIso: rango.hastaIso,
      ventasPeriodo,
    });
    setEstadoCaja({ clave: claveRango, turnos, error: '' });
    return turnos;
  }

  function construirMetaExportacion() {
    const sesion = obtenerSesion();
    return {
      negocio,
      periodoEtiqueta: rango.etiqueta,
      usuario: sesion?.nombreCompleto || sesion?.usuario || '',
      generadoEn: new Date(),
    };
  }

  function generarHtmlParaModo(modo, turnosCajaResueltos) {
    const meta = construirMetaExportacion();
    const turnosFinales = turnosCajaResueltos ?? turnosCajaActivos;

    if (modo === 'ventas') return htmlReporteVentas(reporteVentas, meta);
    if (modo === 'compras') return htmlReporteCompras(reporteCompras, meta);
    if (modo === 'caja') {
      return htmlReporteCaja(construirReporteCaja({ turnos: turnosFinales, idCaja: idCajaFiltro }), meta);
    }
    if (modo === 'contratos') return htmlReporteContratos(reporteContratos, meta);
    // El reporte general consolida todos los módulos del periodo sin subfiltros ocultos
    return htmlReporteGeneral(
      {
        ventas: construirReporteVentas({ ventas: ventasPeriodo, productos: datos.productos }),
        compras: construirReporteCompras({ compras: comprasPeriodo }),
        caja: construirReporteCaja({ turnos: turnosFinales }),
        contratos: construirReporteContratos({ contratos: datos.contratos, diasAviso: DIAS_AVISO_CONTRATO }),
      },
      meta
    );
  }

  function generarCsvParaModo(modo, turnosCajaResueltos) {
    const meta = construirMetaExportacion();
    const turnosFinales = turnosCajaResueltos ?? turnosCajaActivos;

    if (modo === 'ventas') return csvReporteVentas(reporteVentas, meta);
    if (modo === 'compras') return csvReporteCompras(reporteCompras, meta);
    if (modo === 'caja') {
      return csvReporteCaja(construirReporteCaja({ turnos: turnosFinales, idCaja: idCajaFiltro }), meta);
    }
    if (modo === 'contratos') return csvReporteContratos(reporteContratos, meta);
    return csvReporteGeneral(
      {
        ventas: construirReporteVentas({ ventas: ventasPeriodo, productos: datos.productos }),
        compras: construirReporteCompras({ compras: comprasPeriodo }),
        caja: construirReporteCaja({ turnos: turnosFinales }),
        contratos: construirReporteContratos({ contratos: datos.contratos, diasAviso: DIAS_AVISO_CONTRATO }),
      },
      meta
    );
  }

  async function manejarImprimir(modo) {
    if (rango.rangoInvalido && modo !== 'contratos') {
      setErrorExportacion('Corrige el rango de fechas antes de imprimir.');
      return;
    }
    setErrorExportacion('');
    setExportando(true);
    try {
      const requiereCaja = modo === 'caja' || modo === 'todos';
      const turnos = requiereCaja ? await asegurarTurnosCaja() : null;
      const html = generarHtmlParaModo(modo, turnos);
      imprimirReporteHtml(html);
    } catch (e) {
      setErrorExportacion(mensajeDeError(e, 'No se pudo preparar el reporte para imprimir.'));
    } finally {
      setExportando(false);
    }
  }

  async function manejarExportarCsv(modo) {
    if (rango.rangoInvalido && modo !== 'contratos') {
      setErrorExportacion('Corrige el rango de fechas antes de exportar.');
      return;
    }
    setErrorExportacion('');
    setExportando(true);
    try {
      const requiereCaja = modo === 'caja' || modo === 'todos';
      const turnos = requiereCaja ? await asegurarTurnosCaja() : null;
      const contenido = generarCsvParaModo(modo, turnos);
      const fecha = fechaIsoPeru();
      descargarCsv(contenido, `${NOMBRES_ARCHIVO_CSV[modo] || 'reporte'}-${fecha}.csv`);
    } catch (e) {
      setErrorExportacion(mensajeDeError(e, 'No se pudo exportar el archivo CSV.'));
    } finally {
      setExportando(false);
    }
  }

  const htmlPrevia = useMemo(() => {
    if (!modoPrevia) return '';
    if ((modoPrevia === 'caja' || modoPrevia === 'todos') && cargandoCaja) return '';
    const meta = {
      negocio,
      periodoEtiqueta: rango.etiqueta,
      usuario: obtenerSesion()?.nombreCompleto || obtenerSesion()?.usuario || '',
      generadoEn: new Date(),
    };
    if (modoPrevia === 'ventas') return htmlReporteVentas(reporteVentas, meta);
    if (modoPrevia === 'compras') return htmlReporteCompras(reporteCompras, meta);
    if (modoPrevia === 'caja') return htmlReporteCaja(reporteCaja, meta);
    if (modoPrevia === 'contratos') return htmlReporteContratos(reporteContratos, meta);
    return htmlReporteGeneral(
      {
        ventas: construirReporteVentas({ ventas: ventasPeriodo, productos: datos.productos }),
        compras: construirReporteCompras({ compras: comprasPeriodo }),
        caja: construirReporteCaja({ turnos: turnosCajaActivos }),
        contratos: construirReporteContratos({ contratos: datos.contratos, diasAviso: DIAS_AVISO_CONTRATO }),
      },
      meta
    );
  }, [
    modoPrevia,
    cargandoCaja,
    negocio,
    rango.etiqueta,
    reporteVentas,
    reporteCompras,
    reporteCaja,
    reporteContratos,
    ventasPeriodo,
    comprasPeriodo,
    turnosCajaActivos,
    datos.productos,
    datos.contratos,
  ]);

  const errorModuloActivo = datos.erroresModulos?.[tab]
    ? mensajeDeError(datos.erroresModulos[tab], 'No se pudieron cargar algunos datos de esta sección.')
    : '';

  const maxVentaCategoria = Math.max(1, ...reporteVentas.ventasPorCategoria.map((v) => v.ventas));
  const { pNormal, pBajo, pAgotado } = reporteVentas.inventario;
  const etiquetasTab = {
    ventas: reporteVentas.totales.cantidadEmitidas,
    compras: reporteCompras.totales.cantidadCompras,
    caja: cajaCargada ? reporteCaja.totales.cantidadTurnos : null,
    contratos: reporteContratos.totales.total,
  };

  return (
    <div className="crud">
      <PageHeader
        icon={IconBarChart}
        color="#f43f5e"
        title="Reportes"
        subtitle="Panel de análisis, impresión y exportación del negocio"
      />

      {reporteVentas.totales.alertas > 0 && (
        <div className="reportes__alerta">
          <IconAlertTriangle size={18} />
          {reporteVentas.totales.alertas} producto(s) con stock bajo necesitan reposición.
        </div>
      )}

      <div className="reportes__fila-filtro">
        <div className="crud__main reportes__filtro">
          <div className="crud__seccion">
            <div className="reportes__periodo-controles">
              <label className="crud__campo reportes__campo-periodo">
                Periodo
                <select value={periodo} onChange={(e) => setPeriodo(e.target.value)}>
                  <option value="diario">Diario</option>
                  <option value="semanal">Semanal</option>
                  <option value="mensual">Mensual</option>
                  <option value="personalizado">Personalizado</option>
                </select>
              </label>
              {periodo === 'personalizado' && (
                <>
                  <label className="crud__campo reportes__campo-periodo">
                    Desde
                    <input
                      type="date"
                      value={desdeManual}
                      max={hastaManual || undefined}
                      onChange={(e) => setDesdeManual(e.target.value)}
                    />
                  </label>
                  <label className="crud__campo reportes__campo-periodo">
                    Hasta
                    <input
                      type="date"
                      value={hastaManual}
                      min={desdeManual || undefined}
                      onChange={(e) => setHastaManual(e.target.value)}
                    />
                  </label>
                </>
              )}
            </div>
            <p className="reportes__periodo-resumen">
              Rango activo: <strong>{rango.etiqueta}</strong>
            </p>
            {rango.rangoInvalido && (
              <p className="crud__error">La fecha «Desde» no puede ser posterior a «Hasta».</p>
            )}
          </div>
        </div>

        {/* Próximos contratos a vencer: aviso rápido con acceso a la pestaña de Contratos */}
        <div className="crud__main reportes__filtro reportes__contratos">
          <div className="crud__seccion">
            <div className="reportes__contratos-cabecera">
              <h3 className="reportes__contratos-titulo">Próximos contratos a vencer</h3>
              <button
                type="button"
                className="reportes__enlace-tab"
                onClick={() => {
                  setTab('contratos');
                  setEstadoContratoFiltro('por_vencer');
                }}
              >
                Ver contratos
              </button>
            </div>
            {porVencer.length === 0 ? (
              <p className="reportes__contratos-vacio">
                Ningún contrato vence en los próximos {DIAS_AVISO_CONTRATO} días.
              </p>
            ) : (
              <ul className="reportes__contratos-lista">
                {porVencer.slice(0, MAX_CONTRATOS_AVISO).map((c) => (
                  <li key={c.idContrato}>
                    <span>
                      <strong>{c.nombreColaborador}</strong>
                      <small>{c.cargo}</small>
                    </span>
                    <span
                      className={
                        c.diasRestantes <= 3
                          ? 'reportes__contratos-dias reportes__contratos-dias--pronto'
                          : 'reportes__contratos-dias'
                      }
                    >
                      {c.diasRestantes === 0
                        ? 'Vence hoy'
                        : c.diasRestantes === 1
                          ? 'Vence mañana'
                          : `En ${c.diasRestantes} días`}
                      <small>{formatearFechaCorta(c.fechaFin)}</small>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {porVencer.length > MAX_CONTRATOS_AVISO && (
              <p className="reportes__contratos-vacio">
                y {porVencer.length - MAX_CONTRATOS_AVISO} más en la pestaña Contratos.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Barra de pestañas de reportes + acciones de impresión y exportación */}
      <div className="crud__main reportes__barra-export">
        <div className="crud__seccion reportes__barra-contenido">
          <div className="reportes__tabs" role="tablist" aria-label="Tipos de reporte">
            {TABS.map((t) => {
              const Icono = t.icon;
              const cuenta = etiquetasTab[t.id];
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  className={`reportes__tab ${tab === t.id ? 'reportes__tab--activo' : ''}`}
                  onClick={() => setTab(t.id)}
                >
                  <Icono size={16} />
                  <span>{t.label}</span>
                  {cuenta != null && <span className="reportes__tab-cuenta">{cuenta}</span>}
                </button>
              );
            })}
          </div>

          <div className="reportes__acciones-export">
            <div className="reportes__grupo-export">
              <span className="reportes__grupo-label">Reporte actual</span>
              <div className="crud__botones">
                <button
                  type="button"
                  className="crud__btn crud__btn--cancelar"
                  onClick={() => setModoPrevia(tab)}
                  disabled={cargando || (rango.rangoInvalido && tab !== 'contratos')}
                  title="Ver el documento formateado en A4 antes de imprimir o guardar en PDF"
                >
                  <IconEye size={16} />
                  Vista previa
                </button>
                <button
                  type="button"
                  className="crud__btn crud__btn--nuevo"
                  onClick={() => manejarImprimir(tab)}
                  disabled={cargando || exportando || (rango.rangoInvalido && tab !== 'contratos')}
                  title="Imprimir o guardar como PDF el reporte de esta pestaña"
                >
                  <IconPrinter size={16} />
                  {exportando ? 'Preparando…' : 'Imprimir / PDF'}
                </button>
                <button
                  type="button"
                  className="crud__btn crud__btn--cancelar"
                  onClick={() => manejarExportarCsv(tab)}
                  disabled={cargando || exportando || (rango.rangoInvalido && tab !== 'contratos')}
                  title="Descargar el reporte de esta pestaña en formato CSV (Excel)"
                >
                  <IconDownload size={16} />
                  Exportar CSV
                </button>
              </div>
            </div>

            <div className="reportes__grupo-export reportes__grupo-export--todos">
              <span className="reportes__grupo-label">Todos los reportes</span>
              <div className="crud__botones">
                <button
                  type="button"
                  className="crud__btn crud__btn--guardar"
                  onClick={() => manejarImprimir('todos')}
                  disabled={cargando || exportando || rango.rangoInvalido}
                  title="Imprimir o guardar en PDF el consolidado con Ventas, Compras, Caja y Contratos"
                >
                  <IconPrinter size={16} />
                  {exportando ? 'Preparando…' : 'Imprimir todos'}
                </button>
                <button
                  type="button"
                  className="crud__btn crud__btn--cancelar"
                  onClick={() => manejarExportarCsv('todos')}
                  disabled={cargando || exportando || rango.rangoInvalido}
                  title="Descargar un CSV consolidado con Ventas, Compras, Caja y Contratos"
                >
                  <IconDownload size={16} />
                  Exportar todos (CSV)
                </button>
              </div>
            </div>
          </div>

          {errorExportacion && <p className="crud__error">{errorExportacion}</p>}
        </div>
      </div>

      {error && <p className="crud__error">{error}</p>}
      {!error && errorModuloActivo && <p className="crud__error">{errorModuloActivo}</p>}
      {cargando && <p className="reportes__cargando">Cargando datos de reportes…</p>}

      {/* ===================== PESTAÑA: VENTAS ===================== */}
      {!cargando && tab === 'ventas' && (
        <>
          <div className="crud__main reportes__subfiltro">
            <div className="crud__seccion reportes__subfiltro-fila">
              <label className="crud__campo reportes__campo-periodo">
                Método de pago
                <select value={metodoPagoVenta} onChange={(e) => setMetodoPagoVenta(e.target.value)}>
                  <option value="">Todos</option>
                  {metodosPagoOpciones.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
              <label className="reportes__check">
                <input
                  type="checkbox"
                  checked={incluirAnuladas}
                  onChange={(e) => setIncluirAnuladas(e.target.checked)}
                />
                Mostrar ventas anuladas ({reporteVentas.totales.cantidadAnuladas})
              </label>
            </div>
          </div>

          <div className="crud__tarjetas">
            <StatCard
              icon={IconCash}
              color="#15803d"
              value={formatearSoles(reporteVentas.totales.total)}
              label={`Ventas (${reporteVentas.totales.cantidadEmitidas})`}
            />
            <StatCard
              icon={IconBox}
              color="#2563eb"
              value={reporteVentas.totales.unidades}
              label="Unidades vendidas"
            />
            <StatCard
              icon={IconBox}
              color="#0ea5e9"
              value={reporteVentas.totales.activos}
              label="Productos activos"
            />
            <StatCard
              icon={IconAlertTriangle}
              color="#b91c1c"
              value={reporteVentas.totales.alertas}
              label="Alertas de stock"
            />
          </div>

          <div className="reportes__graficos">
            <div className="crud__main reportes__panel">
              <div className="crud__seccion">
                <h2 className="crud__titulo-form">Ventas por categoría</h2>
                {reporteVentas.ventasPorCategoria.length === 0 ? (
                  <p className="reportes__contratos-vacio">Sin datos de categorías.</p>
                ) : (
                  <div className="reportes__barras">
                    {reporteVentas.ventasPorCategoria.map((item) => (
                      <div className="reportes__barra-fila" key={item.categoria}>
                        <span className="reportes__barra-label">{item.categoria}</span>
                        <div className="reportes__barra-pista">
                          <div
                            className="reportes__barra-valor"
                            style={{ width: `${(item.ventas / maxVentaCategoria) * 100}%` }}
                          />
                        </div>
                        <span className="reportes__barra-cifra">{formatearSoles(item.ventas)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="crud__main reportes__panel">
              <div className="crud__seccion reportes__donut-seccion">
                <h2 className="crud__titulo-form">Estado del inventario</h2>
                <div
                  className="reportes__donut"
                  style={{
                    background: `conic-gradient(#15803d 0 ${pNormal}%, #b45309 ${pNormal}% ${pNormal + pBajo}%, #b91c1c ${pNormal + pBajo}% ${pNormal + pBajo + pAgotado}%, #e9edf5 ${pNormal + pBajo + pAgotado}% 100%)`,
                  }}
                >
                  <div className="reportes__donut-centro">{reporteVentas.totales.activos}</div>
                </div>
                <ul className="reportes__leyenda">
                  <li>
                    <span className="reportes__punto" style={{ background: '#15803d' }} /> Normal (
                    {reporteVentas.inventario.normales})
                  </li>
                  <li>
                    <span className="reportes__punto" style={{ background: '#b45309' }} /> Bajo stock (
                    {reporteVentas.inventario.bajos})
                  </li>
                  <li>
                    <span className="reportes__punto" style={{ background: '#b91c1c' }} /> Agotado (
                    {reporteVentas.inventario.agotados})
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="crud__main reportes__bloque-tabla">
            <div className="crud__seccion">
              <h2 className="crud__titulo-form">Detalle de ventas del periodo</h2>
              <p className="reportes__resumen-linea">
                Op. gravada: <strong>{formatearSoles(reporteVentas.totales.subTotal)}</strong> · IGV (18%):{' '}
                <strong>{formatearSoles(reporteVentas.totales.igv)}</strong> · Total emitido:{' '}
                <strong>{formatearSoles(reporteVentas.totales.total)}</strong>
                {reporteVentas.ventasPorMetodo.length > 0 && (
                  <>
                    {' '}
                    ·{' '}
                    {reporteVentas.ventasPorMetodo
                      .map((m) => `${m.metodoPago}: ${formatearSoles(m.total)}`)
                      .join(' · ')}
                  </>
                )}
              </p>
            </div>
            <div className="crud__tabla-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Comprobante</th>
                    <th>Cliente</th>
                    <th>Vendedor</th>
                    <th>Pago</th>
                    <th>Subtotal</th>
                    <th>IGV</th>
                    <th>Total</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {reporteVentas.filas.length === 0 ? (
                    <tr className="crud__fila-vacia">
                      <td colSpan={9}>No se registraron ventas en este periodo.</td>
                    </tr>
                  ) : (
                    reporteVentas.filas.map((v) => (
                      <tr key={v.idVenta} className={v.anulada ? 'crud__fila--inactiva' : undefined}>
                        <td>{formatearFechaHora(v.fecha)}</td>
                        <td>{v.comprobante || `V-${v.idVenta}`}</td>
                        <td>{v.cliente || '—'}</td>
                        <td>{v.vendedor || '—'}</td>
                        <td>{v.metodoPago || '—'}</td>
                        <td>{formatearSoles(v.subTotal)}</td>
                        <td>{formatearSoles(v.igv)}</td>
                        <td>
                          <strong>{formatearSoles(v.total)}</strong>
                        </td>
                        <td>
                          <span className={`crud__badge ${v.anulada ? 'crud__badge--rojo' : 'crud__badge--verde'}`}>
                            {v.anulada ? 'Anulada' : 'Emitida'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="crud__main">
            <div className="crud__seccion">
              <h2 className="crud__titulo-form">Ventas por producto e inventario</h2>
            </div>
            <div className="crud__tabla-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th>Unidades</th>
                    <th>Ventas (S/)</th>
                    <th>Stock</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {reporteVentas.productosReporte.length === 0 ? (
                    <tr className="crud__fila-vacia">
                      <td colSpan={6}>Sin productos registrados.</td>
                    </tr>
                  ) : (
                    reporteVentas.productosReporte.map((p) => (
                      <tr key={p.idproducto || p.nombre}>
                        <td>{p.nombre}</td>
                        <td>{p.categoria}</td>
                        <td>{p.unidades}</td>
                        <td>{formatearSoles(p.ventas)}</td>
                        <td>{p.stock}</td>
                        <td>
                          <span className={`crud__badge ${claseBadgeEstado(p.estado)}`}>{p.estado}</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ===================== PESTAÑA: COMPRAS ===================== */}
      {!cargando && tab === 'compras' && (
        <>
          <div className="crud__main reportes__subfiltro">
            <div className="crud__seccion reportes__subfiltro-fila">
              <label className="crud__campo reportes__campo-periodo">
                Proveedor
                <select value={idProveedorFiltro} onChange={(e) => setIdProveedorFiltro(e.target.value)}>
                  <option value="">Todos los proveedores</option>
                  {proveedoresOpciones.map(([id, nombre]) => (
                    <option key={id} value={id}>
                      {nombre}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="crud__tarjetas">
            <StatCard
              icon={IconCheck}
              color="#2563eb"
              value={reporteCompras.totales.cantidadCompras}
              label="Total compras"
            />
            <StatCard
              icon={IconBox}
              color="#0ea5e9"
              value={reporteCompras.totales.totalUnidades}
              label="Unidades compradas"
            />
            <StatCard
              icon={IconCash}
              color="#b45309"
              value={formatearSoles(reporteCompras.totales.igv)}
              label="IGV (18%)"
            />
            <StatCard
              icon={IconTruck}
              color="#15803d"
              value={formatearSoles(reporteCompras.totales.total)}
              label="Monto total"
            />
          </div>

          {reporteCompras.porProveedor.length > 0 && (
            <div className="crud__main reportes__bloque-tabla">
              <div className="crud__seccion">
                <h2 className="crud__titulo-form">Resumen por proveedor</h2>
              </div>
              <div className="crud__tabla-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Proveedor</th>
                      <th>RUC</th>
                      <th>Compras</th>
                      <th>Unidades</th>
                      <th>Subtotal</th>
                      <th>IGV</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reporteCompras.porProveedor.map((p) => (
                      <tr key={String(p.idProveedor ?? p.proveedor)}>
                        <td>
                          <strong>{p.proveedor}</strong>
                        </td>
                        <td>{p.rucProveedor || '—'}</td>
                        <td>{p.cantidad}</td>
                        <td>{p.unidades}</td>
                        <td>{formatearSoles(p.subTotal)}</td>
                        <td>{formatearSoles(p.igv)}</td>
                        <td>
                          <strong>{formatearSoles(p.total)}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="crud__main">
            <div className="crud__seccion">
              <h2 className="crud__titulo-form">Registro de compras del periodo</h2>
              <p className="reportes__resumen-linea">
                Op. gravada: <strong>{formatearSoles(reporteCompras.totales.subTotal)}</strong> · IGV (18%):{' '}
                <strong>{formatearSoles(reporteCompras.totales.igv)}</strong> · Total:{' '}
                <strong>{formatearSoles(reporteCompras.totales.total)}</strong>
              </p>
            </div>
            <div className="crud__tabla-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Fecha</th>
                    <th>Proveedor</th>
                    <th>Productos</th>
                    <th>Subtotal</th>
                    <th>IGV</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {reporteCompras.filas.length === 0 ? (
                    <tr className="crud__fila-vacia">
                      <td colSpan={7}>No se registraron compras en este periodo.</td>
                    </tr>
                  ) : (
                    reporteCompras.filas.map((c) => (
                      <tr key={c.idCompra}>
                        <td>
                          <strong>{c.codigo}</strong>
                        </td>
                        <td>{formatearFechaCorta(c.fechaIso)}</td>
                        <td>{c.proveedor}</td>
                        <td className="reportes__celda-wrap">
                          {c.detalles.length > 0
                            ? c.detalles.map((d) => `${d.nombreProducto} (x${d.cantidad})`).join(', ')
                            : '—'}
                        </td>
                        <td>{formatearSoles(c.subTotal)}</td>
                        <td>{formatearSoles(c.igv)}</td>
                        <td>
                          <strong>{formatearSoles(c.total)}</strong>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ===================== PESTAÑA: CAJA (INGRESOS Y EGRESOS) ===================== */}
      {!cargando && tab === 'caja' && (
        <>
          <div className="crud__main reportes__subfiltro">
            <div className="crud__seccion reportes__subfiltro-fila">
              <label className="crud__campo reportes__campo-periodo">
                Caja física
                <select value={idCajaFiltro} onChange={(e) => setIdCajaFiltro(e.target.value)}>
                  <option value="">Todas las cajas</option>
                  {cajasOpciones.map(([id, nombre]) => (
                    <option key={id} value={id}>
                      {nombre}
                    </option>
                  ))}
                </select>
              </label>
              <span className="reportes__nota-inline">
                Incluye turnos cerrados del periodo y el turno abierto actual.
              </span>
            </div>
          </div>

          {estadoCaja.error && <p className="crud__error">{estadoCaja.error}</p>}
          {cargandoCaja ? (
            <p className="reportes__cargando">Cargando turnos y movimientos de caja…</p>
          ) : (
            <>
              <div className="crud__tarjetas">
                <StatCard
                  icon={IconArrowRight}
                  color="#15803d"
                  value={formatearSoles(reporteCaja.totales.totalIngresos)}
                  label="Total ingresos (ventas + otros)"
                />
                <StatCard
                  icon={IconArrowRight}
                  color="#b91c1c"
                  value={formatearSoles(reporteCaja.totales.otrosEgresos)}
                  label="Total egresos de caja"
                />
                <StatCard
                  icon={IconCash}
                  color="#2563eb"
                  value={formatearSoles(reporteCaja.totales.flujoNeto)}
                  label="Flujo neto operativo"
                />
                <StatCard
                  icon={IconAlertTriangle}
                  color={reporteCaja.totales.totalDiferencia < -0.005 ? '#b91c1c' : '#0ea5e9'}
                  value={formatearSoles(reporteCaja.totales.totalDiferencia)}
                  label="Diferencia de arqueos"
                />
              </div>

              <div className="crud__main reportes__bloque-tabla">
                <div className="crud__seccion">
                  <h2 className="crud__titulo-form">Consolidado de ingresos y egresos por caja</h2>
                  <p className="reportes__resumen-linea">
                    Ventas efectivo: <strong>{formatearSoles(reporteCaja.totales.ventasEfectivo)}</strong> · Otros medios:{' '}
                    <strong>{formatearSoles(reporteCaja.totales.ventasOtrosMedios)}</strong> · Otros ingresos:{' '}
                    <strong>{formatearSoles(reporteCaja.totales.otrosIngresos)}</strong> · Egresos:{' '}
                    <strong>{formatearSoles(reporteCaja.totales.otrosEgresos)}</strong>
                  </p>
                </div>
                <div className="crud__tabla-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Caja</th>
                        <th>Turnos</th>
                        <th>Inicial</th>
                        <th>Ventas efect.</th>
                        <th>Otros medios</th>
                        <th>Otros ing.</th>
                        <th>Total ingresos</th>
                        <th>Egresos</th>
                        <th>Flujo neto</th>
                        <th>Dif. arqueo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reporteCaja.resumenPorCaja.length === 0 ? (
                        <tr className="crud__fila-vacia">
                          <td colSpan={10}>No hay turnos de caja registrados en este periodo.</td>
                        </tr>
                      ) : (
                        reporteCaja.resumenPorCaja.map((c) => (
                          <tr key={c.idCaja}>
                            <td>
                              <strong>{c.nombreCaja}</strong>
                            </td>
                            <td>{c.turnos}</td>
                            <td>{formatearSoles(c.montoInicial)}</td>
                            <td>{formatearSoles(c.ventasEfectivo)}</td>
                            <td>{formatearSoles(c.ventasOtrosMedios)}</td>
                            <td className="reportes__monto-ingreso">{formatearSoles(c.otrosIngresos)}</td>
                            <td>
                              <strong>{formatearSoles(c.totalIngresos)}</strong>
                            </td>
                            <td className="reportes__monto-egreso">{formatearSoles(c.otrosEgresos)}</td>
                            <td>
                              <strong>{formatearSoles(c.flujoNeto)}</strong>
                            </td>
                            <td>
                              <span className={`crud__badge ${claseDiferencia(c.diferencia)}`}>
                                {textoDiferencia(c.diferencia)}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="crud__main reportes__bloque-tabla">
                <div className="crud__seccion">
                  <h2 className="crud__titulo-form">Detalle de turnos de caja</h2>
                </div>
                <div className="crud__tabla-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Fecha</th>
                        <th>Horario</th>
                        <th>Caja</th>
                        <th>Responsable</th>
                        <th>Inicial</th>
                        <th>Ventas</th>
                        <th>Ingresos</th>
                        <th>Egresos</th>
                        <th>Esperado</th>
                        <th>Contado</th>
                        <th>Diferencia</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reporteCaja.turnos.length === 0 ? (
                        <tr className="crud__fila-vacia">
                          <td colSpan={11}>Sin turnos en el periodo.</td>
                        </tr>
                      ) : (
                        reporteCaja.turnos.map((t) => (
                          <tr key={t.idTurnoCaja}>
                            <td>{formatearFechaCorta(t.apertura)}</td>
                            <td>
                              {formatearHora(t.apertura)} – {t.abierto ? 'En curso' : formatearHora(t.cierre)}
                            </td>
                            <td>
                              {t.nombreCaja}{' '}
                              {t.abierto && <span className="crud__badge crud__badge--azul">Abierto</span>}
                            </td>
                            <td>{t.responsable || '—'}</td>
                            <td>{formatearSoles(t.montoInicial)}</td>
                            <td>{formatearSoles(t.totalVendido)}</td>
                            <td className="reportes__monto-ingreso">{formatearSoles(t.otrosIngresos)}</td>
                            <td className="reportes__monto-egreso">{formatearSoles(t.otrosEgresos)}</td>
                            <td>{formatearSoles(t.esperadoEnCaja)}</td>
                            <td>{t.abierto ? '—' : formatearSoles(t.montoContado)}</td>
                            <td>
                              {t.abierto ? (
                                '—'
                              ) : (
                                <span className={`crud__badge ${claseDiferencia(t.diferencia)}`}>
                                  {textoDiferencia(t.diferencia)}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="crud__main">
                <div className="crud__seccion">
                  <h2 className="crud__titulo-form">Movimientos manuales (ingresos y egresos)</h2>
                </div>
                <div className="crud__tabla-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Fecha y hora</th>
                        <th>Caja</th>
                        <th>Turno</th>
                        <th>Responsable</th>
                        <th>Tipo</th>
                        <th>Monto</th>
                        <th>Motivo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reporteCaja.movimientos.length === 0 ? (
                        <tr className="crud__fila-vacia">
                          <td colSpan={7}>No hay movimientos manuales de caja en este periodo.</td>
                        </tr>
                      ) : (
                        reporteCaja.movimientos.map((m) => (
                          <tr key={`${m.idTurnoCaja}-${m.idMovimientoCaja}`}>
                            <td>{formatearFechaHora(m.fecha)}</td>
                            <td>{m.nombreCaja}</td>
                            <td>#{m.idTurnoCaja}</td>
                            <td>{m.responsable || '—'}</td>
                            <td>
                              <span
                                className={`crud__badge ${
                                  m.tipo === 'Ingreso' ? 'crud__badge--verde' : 'crud__badge--rojo'
                                }`}
                              >
                                {m.tipo}
                              </span>
                            </td>
                            <td className={m.tipo === 'Ingreso' ? 'reportes__monto-ingreso' : 'reportes__monto-egreso'}>
                              {m.tipo === 'Ingreso' ? '+' : '−'}
                              {formatearSoles(m.importe)}
                            </td>
                            <td className="reportes__celda-wrap">{m.motivo || '—'}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* ===================== PESTAÑA: CONTRATOS DE COLABORADORES ===================== */}
      {!cargando && tab === 'contratos' && (
        <>
          <div className="crud__main reportes__subfiltro">
            <div className="crud__seccion reportes__subfiltro-fila">
              <label className="crud__campo reportes__campo-periodo">
                Estado del contrato
                <select value={estadoContratoFiltro} onChange={(e) => setEstadoContratoFiltro(e.target.value)}>
                  <option value="todos">Todos los contratos</option>
                  <option value="vigentes">Solo vigentes</option>
                  <option value="por_vencer">Por vencer (≤ {DIAS_AVISO_CONTRATO} días)</option>
                  <option value="inactivos">Finalizados / Bajas</option>
                </select>
              </label>
              <label className="crud__campo reportes__campo-periodo">
                Cargo laboral
                <select value={cargoContratoFiltro} onChange={(e) => setCargoContratoFiltro(e.target.value)}>
                  <option value="">Todos los cargos</option>
                  {cargosOpciones.map((cargo) => (
                    <option key={cargo} value={cargo}>
                      {cargo}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="crud__tarjetas">
            <StatCard
              icon={IconUserGroup}
              color="#2563eb"
              value={reporteContratos.totales.total}
              label="Total contratos"
            />
            <StatCard
              icon={IconUser}
              color="#15803d"
              value={reporteContratos.totales.vigentes}
              label="Contratos vigentes"
            />
            <StatCard
              icon={IconAlertTriangle}
              color="#b45309"
              value={reporteContratos.totales.porVencer}
              label={`Por vencer (≤ ${DIAS_AVISO_CONTRATO} d)`}
            />
            <StatCard
              icon={IconCheck}
              color="#b91c1c"
              value={reporteContratos.totales.inactivos}
              label="Finalizados / Bajas"
            />
          </div>

          <div className="crud__main">
            <div className="crud__seccion">
              <h2 className="crud__titulo-form">Relación de contratos de colaboradores</h2>
            </div>
            <div className="crud__tabla-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>DNI</th>
                    <th>Colaborador</th>
                    <th>Cargo</th>
                    <th>Inicio</th>
                    <th>Fin</th>
                    <th>Duración</th>
                    <th>Estado</th>
                    <th>Vigencia</th>
                  </tr>
                </thead>
                <tbody>
                  {reporteContratos.filas.length === 0 ? (
                    <tr className="crud__fila-vacia">
                      <td colSpan={9}>No hay contratos que coincidan con los filtros seleccionados.</td>
                    </tr>
                  ) : (
                    reporteContratos.filas.map((c) => (
                      <tr key={c.idContrato} className={!c.vigente ? 'crud__fila--inactiva' : undefined}>
                        <td>
                          <strong>{c.codigo}</strong>
                        </td>
                        <td>{c.dni || '—'}</td>
                        <td>{c.nombreColaborador}</td>
                        <td>{c.cargo || '—'}</td>
                        <td>{formatearFechaCorta(c.fechaInicio)}</td>
                        <td>{formatearFechaCorta(c.fechaFin)}</td>
                        <td>{c.duracionMeses != null ? `${c.duracionMeses} mes(es)` : '—'}</td>
                        <td>
                          <span className={`crud__badge ${claseEstadoContrato(c)}`}>
                            {c.estadoContrato || '—'}
                          </span>
                        </td>
                        <td>{etiquetaVigenciaContrato(c, DIAS_AVISO_CONTRATO)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {modoPrevia && (
        <VistaPreviaReporte
          modo={modoPrevia}
          titulo={TITULOS_REPORTE[modoPrevia]}
          periodoEtiqueta={
            modoPrevia === 'contratos'
              ? `Al ${formatearFechaCorta(fechaIsoPeru())}`
              : rango.etiqueta
          }
          html={htmlPrevia}
          cargando={(modoPrevia === 'caja' || modoPrevia === 'todos') && cargandoCaja}
          error={modoPrevia === 'caja' || modoPrevia === 'todos' ? estadoCaja.error : ''}
          onCambiarModo={setModoPrevia}
          onImprimir={() => htmlPrevia && imprimirReporteHtml(htmlPrevia)}
          onExportarCsv={() => manejarExportarCsv(modoPrevia)}
          onCerrar={() => setModoPrevia(null)}
        />
      )}
    </div>
  );
}

export default Reportes;
