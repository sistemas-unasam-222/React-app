import { imprimirHtml } from './ticket.js';

export const ZONA_PERU = 'America/Lima';
export const DIAS_AVISO_CONTRATO = 15;
const DIA_MS = 24 * 60 * 60 * 1000;

export function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

export function fechaIsoPeru(fecha = new Date()) {
  return new Date(fecha).toLocaleDateString('en-CA', { timeZone: ZONA_PERU });
}

export function formatearFechaCorta(valor) {
  if (!valor) return '—';
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return new Date(`${valor}T00:00:00`).toLocaleDateString('es-PE');
  }
  const fecha = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '—';
  return fecha.toLocaleDateString('es-PE', { timeZone: ZONA_PERU });
}

export function formatearFechaHora(valor) {
  if (!valor) return '—';
  const fecha = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '—';
  return fecha.toLocaleString('es-PE', {
    timeZone: ZONA_PERU,
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export function formatearHora(valor) {
  if (!valor) return '—';
  const fecha = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '—';
  return fecha.toLocaleTimeString('es-PE', {
    timeZone: ZONA_PERU,
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Rango [desde, hasta] en hora local y en 'AAAA-MM-DD' (America/Lima)
export function rangoDelPeriodo(periodo, desdeManual, hastaManual) {
  const ahora = new Date();
  const hoyIso = fechaIsoPeru(ahora);
  const inicioHoy = new Date(`${hoyIso}T00:00:00`);
  const finHoy = new Date(`${hoyIso}T23:59:59.999`);

  if (periodo === 'diario') {
    return {
      desde: inicioHoy,
      hasta: finHoy,
      desdeIso: hoyIso,
      hastaIso: hoyIso,
      etiqueta: `Diario (${formatearFechaCorta(hoyIso)})`,
      rangoInvalido: false,
    };
  }
  if (periodo === 'semanal') {
    const desde = new Date(inicioHoy.getTime() - 6 * DIA_MS);
    const desdeIso = fechaIsoPeru(desde);
    return {
      desde,
      hasta: finHoy,
      desdeIso,
      hastaIso: hoyIso,
      etiqueta: `Semanal (${formatearFechaCorta(desdeIso)} – ${formatearFechaCorta(hoyIso)})`,
      rangoInvalido: false,
    };
  }
  if (periodo === 'mensual') {
    const desde = new Date(inicioHoy.getTime() - 29 * DIA_MS);
    const desdeIso = fechaIsoPeru(desde);
    return {
      desde,
      hasta: finHoy,
      desdeIso,
      hastaIso: hoyIso,
      etiqueta: `Mensual (${formatearFechaCorta(desdeIso)} – ${formatearFechaCorta(hoyIso)})`,
      rangoInvalido: false,
    };
  }

  const rangoInvalido = Boolean(desdeManual && hastaManual && desdeManual > hastaManual);
  const desde = desdeManual ? new Date(`${desdeManual}T00:00:00`) : new Date(0);
  const hasta = hastaManual ? new Date(`${hastaManual}T23:59:59.999`) : finHoy;
  const desdeIso = desdeManual || '2020-01-01';
  const hastaIso = hastaManual || hoyIso;

  let etiqueta = 'Histórico completo';
  if (desdeManual && hastaManual) {
    etiqueta = `Del ${formatearFechaCorta(desdeManual)} al ${formatearFechaCorta(hastaManual)}`;
  } else if (desdeManual) {
    etiqueta = `Desde ${formatearFechaCorta(desdeManual)} hasta ${formatearFechaCorta(hoyIso)}`;
  } else if (hastaManual) {
    etiqueta = `Hasta ${formatearFechaCorta(hastaManual)}`;
  }

  return { desde, hasta, desdeIso, hastaIso, etiqueta, rangoInvalido };
}

export function etiquetaVigenciaContrato(contrato, diasAviso = DIAS_AVISO_CONTRATO) {
  if (!contrato.vigente) {
    return contrato.estadoContrato || 'No vigente';
  }
  if (contrato.diasRestantes == null) return 'Vigente';
  if (contrato.diasRestantes === 0) return 'Vence hoy';
  if (contrato.diasRestantes === 1) return 'Vence mañana';
  if (contrato.diasRestantes <= diasAviso) return `Vence en ${contrato.diasRestantes} días`;
  return `Vigente (${contrato.diasRestantes} días)`;
}

function esContratoPorVencer(contrato, diasAviso = DIAS_AVISO_CONTRATO) {
  return (
    contrato.vigente &&
    contrato.diasRestantes != null &&
    contrato.diasRestantes >= 0 &&
    contrato.diasRestantes <= diasAviso
  );
}

// ============================================================================
// AGREGADORES DE REPORTES (compartidos por la pantalla, impresión y CSV)
// ============================================================================

export function construirReporteVentas({
  ventas = [],
  productos = [],
  incluirAnuladas = false,
  metodoPago = '',
}) {
  const porMetodoFiltro = metodoPago
    ? ventas.filter((v) => v.metodoPago === metodoPago)
    : ventas;

  const emitidas = porMetodoFiltro.filter((v) => !v.anulada);
  const anuladas = porMetodoFiltro.filter((v) => v.anulada);
  const filas = incluirAnuladas ? porMetodoFiltro : emitidas;

  const ventasPorProducto = new Map();
  const unidadesPorProducto = new Map();
  let unidades = 0;

  emitidas.forEach((v) => {
    v.detalles.forEach((d) => {
      ventasPorProducto.set(d.idProducto, (ventasPorProducto.get(d.idProducto) ?? 0) + d.total);
      unidadesPorProducto.set(d.idProducto, (unidadesPorProducto.get(d.idProducto) ?? 0) + d.cantidad);
      unidades += d.cantidad;
    });
  });

  const productosReporte = productos.map((p) => ({
    idproducto: p.idproducto,
    nombre: p.nombre,
    categoria: p.categoria || 'Sin categoría',
    unidades: unidadesPorProducto.get(p.idproducto) ?? 0,
    ventas: ventasPorProducto.get(p.idproducto) ?? 0,
    stock: p.stock,
    estado: p.stock <= 0 ? 'Agotado' : p.estado,
    bajo: p.necesitaReposicion && p.stock > 0,
  }));

  const mapCategorias = new Map();
  productosReporte.forEach((p) => {
    mapCategorias.set(p.categoria, (mapCategorias.get(p.categoria) ?? 0) + p.ventas);
  });
  const ventasPorCategoria = [...mapCategorias.entries()]
    .map(([categoria, total]) => ({ categoria, ventas: total }))
    .sort((a, b) => b.ventas - a.ventas);

  const mapMetodos = new Map();
  emitidas.forEach((v) => {
    const clave = v.metodoPago || 'Sin especificar';
    const actual = mapMetodos.get(clave) ?? { metodoPago: clave, cantidad: 0, total: 0 };
    actual.cantidad += 1;
    actual.total += v.total;
    mapMetodos.set(clave, actual);
  });
  const ventasPorMetodo = [...mapMetodos.values()].sort((a, b) => b.total - a.total);

  const total = emitidas.reduce((s, v) => s + v.total, 0);
  const subTotal = emitidas.reduce((s, v) => s + v.subTotal, 0);
  const igv = emitidas.reduce((s, v) => s + v.igv, 0);
  const montoAnuladas = anuladas.reduce((s, v) => s + v.total, 0);

  const activos = productosReporte.filter((p) => p.estado === 'Disponible').length;
  const alertas = productos.filter((p) => p.necesitaReposicion).length;
  const bajos = productosReporte.filter((p) => p.estado === 'Disponible' && p.bajo).length;
  const normales = activos - bajos;
  const agotados = productosReporte.filter((p) => p.estado === 'Agotado').length;
  const totalProductos = productosReporte.length || 1;

  return {
    filas,
    emitidas,
    anuladas,
    incluirAnuladas,
    metodoPago,
    totales: {
      cantidadEmitidas: emitidas.length,
      cantidadAnuladas: anuladas.length,
      montoAnuladas,
      subTotal,
      igv,
      total,
      unidades,
      activos,
      alertas,
    },
    ventasPorMetodo,
    ventasPorCategoria,
    productosReporte,
    inventario: {
      normales,
      bajos,
      agotados,
      totalProductos,
      pNormal: (normales / totalProductos) * 100,
      pBajo: (bajos / totalProductos) * 100,
      pAgotado: (agotados / totalProductos) * 100,
    },
  };
}

export function construirReporteCompras({ compras = [], idProveedor = '' }) {
  const filas = idProveedor
    ? compras.filter((c) => String(c.idProveedor) === String(idProveedor))
    : compras;

  const mapProveedores = new Map();
  filas.forEach((c) => {
    const clave = String(c.idProveedor ?? c.proveedor);
    const actual = mapProveedores.get(clave) ?? {
      idProveedor: c.idProveedor,
      proveedor: c.proveedor || 'Sin proveedor',
      rucProveedor: c.rucProveedor || '',
      cantidad: 0,
      unidades: 0,
      subTotal: 0,
      igv: 0,
      total: 0,
    };
    actual.cantidad += 1;
    actual.unidades += c.totalUnidades;
    actual.subTotal += c.subTotal;
    actual.igv += c.igv;
    actual.total += c.total;
    mapProveedores.set(clave, actual);
  });

  const porProveedor = [...mapProveedores.values()].sort((a, b) => b.total - a.total);
  const detallesPlanos = [];
  filas.forEach((c) => {
    c.detalles.forEach((d) => {
      detallesPlanos.push({
        codigoCompra: c.codigo,
        fechaIso: c.fechaIso,
        proveedor: c.proveedor,
        idProducto: d.idProducto,
        nombreProducto: d.nombreProducto,
        cantidad: d.cantidad,
        precioUnitario: d.precioUnitario,
        total: d.total,
      });
    });
  });

  return {
    filas,
    idProveedor,
    porProveedor,
    detallesPlanos,
    totales: {
      cantidadCompras: filas.length,
      subTotal: filas.reduce((s, c) => s + c.subTotal, 0),
      igv: filas.reduce((s, c) => s + c.igv, 0),
      total: filas.reduce((s, c) => s + c.total, 0),
      totalUnidades: filas.reduce((s, c) => s + c.totalUnidades, 0),
      proveedoresDistintos: porProveedor.length,
    },
  };
}

export function construirReporteCaja({ turnos = [], idCaja = '' }) {
  const turnosFiltrados = idCaja ? turnos.filter((t) => t.idCaja === idCaja) : turnos;

  const mapCajas = new Map();
  const mapMetodos = new Map();
  const movimientos = [];

  turnosFiltrados.forEach((t) => {
    const claveCaja = t.idCaja || t.nombreCaja || 'SIN-CAJA';
    const actual = mapCajas.get(claveCaja) ?? {
      idCaja: claveCaja,
      nombreCaja: t.nombreCaja || claveCaja,
      turnos: 0,
      turnosAbiertos: 0,
      montoInicial: 0,
      ventasEfectivo: 0,
      ventasOtrosMedios: 0,
      totalVentas: 0,
      cantidadVentas: 0,
      otrosIngresos: 0,
      totalIngresos: 0,
      otrosEgresos: 0,
      flujoNeto: 0,
      diferencia: 0,
    };

    actual.turnos += 1;
    if (t.abierto) actual.turnosAbiertos += 1;
    actual.montoInicial += Number(t.montoInicial ?? 0);
    actual.ventasEfectivo += Number(t.ventasEfectivo ?? 0);
    actual.ventasOtrosMedios += Number(t.ventasOtrosMedios ?? 0);
    actual.totalVentas += Number(t.totalVendido ?? 0);
    actual.cantidadVentas += Number(t.cantidadVentas ?? 0);
    actual.otrosIngresos += Number(t.otrosIngresos ?? 0);
    actual.totalIngresos += Number(t.totalVendido ?? 0) + Number(t.otrosIngresos ?? 0);
    actual.otrosEgresos += Number(t.otrosEgresos ?? 0);
    actual.flujoNeto += Number(t.flujoNeto ?? 0);
    if (!t.abierto) actual.diferencia += Number(t.diferencia ?? 0);
    mapCajas.set(claveCaja, actual);

    (t.ventasPorMetodo ?? []).forEach((m) => {
      const met = mapMetodos.get(m.metodoPago) ?? { metodoPago: m.metodoPago, cantidad: 0, total: 0 };
      met.cantidad += Number(m.cantidad ?? 0);
      met.total += Number(m.total ?? 0);
      mapMetodos.set(m.metodoPago, met);
    });

    (t.movimientos ?? []).forEach((mov) => movimientos.push(mov));
  });

  movimientos.sort((a, b) => (b.fecha?.getTime() ?? 0) - (a.fecha?.getTime() ?? 0));

  const resumenPorCaja = [...mapCajas.values()].sort((a, b) =>
    a.nombreCaja.localeCompare(b.nombreCaja, 'es')
  );
  const ventasPorMetodo = [...mapMetodos.values()].sort((a, b) => b.total - a.total);

  const totalVentas = resumenPorCaja.reduce((s, c) => s + c.totalVentas, 0);
  const otrosIngresos = resumenPorCaja.reduce((s, c) => s + c.otrosIngresos, 0);
  const otrosEgresos = resumenPorCaja.reduce((s, c) => s + c.otrosEgresos, 0);

  return {
    idCaja,
    turnos: turnosFiltrados,
    resumenPorCaja,
    movimientos,
    ventasPorMetodo,
    totales: {
      cantidadTurnos: turnosFiltrados.length,
      turnosAbiertos: turnosFiltrados.filter((t) => t.abierto).length,
      montoInicial: resumenPorCaja.reduce((s, c) => s + c.montoInicial, 0),
      ventasEfectivo: resumenPorCaja.reduce((s, c) => s + c.ventasEfectivo, 0),
      ventasOtrosMedios: resumenPorCaja.reduce((s, c) => s + c.ventasOtrosMedios, 0),
      totalVentas,
      cantidadVentas: resumenPorCaja.reduce((s, c) => s + c.cantidadVentas, 0),
      otrosIngresos,
      totalIngresos: totalVentas + otrosIngresos,
      otrosEgresos,
      flujoNeto: totalVentas + otrosIngresos - otrosEgresos,
      totalDiferencia: resumenPorCaja.reduce((s, c) => s + c.diferencia, 0),
      cantidadMovimientos: movimientos.length,
    },
  };
}

export function construirReporteContratos({
  contratos = [],
  filtroEstado = 'todos',
  filtroCargo = '',
  diasAviso = DIAS_AVISO_CONTRATO,
}) {
  const filas = contratos.filter((c) => {
    if (filtroCargo && c.cargo !== filtroCargo) return false;
    if (filtroEstado === 'vigentes') return c.vigente;
    if (filtroEstado === 'por_vencer') return esContratoPorVencer(c, diasAviso);
    if (filtroEstado === 'inactivos') return !c.vigente;
    return true;
  });

  const mapCargos = new Map();
  filas.forEach((c) => {
    const clave = c.cargo || 'Sin cargo';
    const actual = mapCargos.get(clave) ?? { cargo: clave, total: 0, vigentes: 0, porVencer: 0 };
    actual.total += 1;
    if (c.vigente) actual.vigentes += 1;
    if (esContratoPorVencer(c, diasAviso)) actual.porVencer += 1;
    mapCargos.set(clave, actual);
  });

  const porCargo = [...mapCargos.values()].sort((a, b) => b.total - a.total);
  const vigentes = filas.filter((c) => c.vigente).length;
  const porVencer = filas.filter((c) => esContratoPorVencer(c, diasAviso)).length;

  return {
    filas,
    filtroEstado,
    filtroCargo,
    diasAviso,
    porCargo,
    totales: {
      total: filas.length,
      vigentes,
      porVencer,
      inactivos: filas.length - vigentes,
    },
  };
}

// ============================================================================
// GENERACIÓN DE DOCUMENTOS HTML IMPRIMIBLES (A4 / PDF)
// ============================================================================

function escapar(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function nombreComprobante(tipo) {
  return String(tipo ?? '').replace(/_/g, ' ');
}

function badgeEstadoHtml(texto, variante = 'neutro') {
  return `<span class="badge badge--${variante}">${escapar(texto)}</span>`;
}

function varianteContrato(c, diasAviso = DIAS_AVISO_CONTRATO) {
  if (/^(despedid|renunci)/i.test(c.estadoContrato)) return 'rojo';
  if (!c.vigente) return 'ambar';
  if (esContratoPorVencer(c, diasAviso)) return 'ambar';
  return 'verde';
}

const ESTILOS_IMPRESION = `
  @page { size: A4 portrait; margin: 14mm 12mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 0;
    font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
    font-size: 9.5pt;
    line-height: 1.38;
    color: #0f172a;
    background: #fff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .doc { max-width: 100%; }
  .cabecera {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    padding-bottom: 10px;
    border-bottom: 2px solid #1e3a8a;
    margin-bottom: 14px;
  }
  .empresa__nombre {
    font-size: 14pt;
    font-weight: 800;
    color: #0f172a;
    margin: 0 0 2px;
    letter-spacing: -0.2px;
  }
  .empresa__dato {
    font-size: 8.2pt;
    color: #475569;
    margin: 1px 0;
  }
  .meta {
    text-align: right;
    min-width: 210px;
  }
  .meta__titulo {
    display: inline-block;
    background: #eff6ff;
    color: #1e3a8a;
    border: 1px solid #bfdbfe;
    border-radius: 6px;
    padding: 4px 10px;
    font-size: 10pt;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    margin-bottom: 5px;
  }
  .meta__linea {
    font-size: 8.2pt;
    color: #475569;
    margin: 2px 0;
  }
  .meta__linea strong { color: #0f172a; }
  .kpis {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    margin-bottom: 14px;
  }
  .kpi {
    border: 1px solid #cbd5e1;
    border-left: 3.5px solid #2563eb;
    border-radius: 6px;
    padding: 7px 10px;
    background: #f8fafc;
    break-inside: avoid;
  }
  .kpi--verde { border-left-color: #15803d; }
  .kpi--rojo { border-left-color: #b91c1c; }
  .kpi--ambar { border-left-color: #b45309; }
  .kpi--celeste { border-left-color: #0ea5e9; }
  .kpi__valor {
    font-size: 11.5pt;
    font-weight: 800;
    color: #0f172a;
    font-variant-numeric: tabular-nums;
  }
  .kpi__etiqueta {
    font-size: 7.6pt;
    font-weight: 600;
    color: #475569;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    margin-top: 2px;
  }
  .kpi__sub {
    font-size: 7.4pt;
    color: #64748b;
    margin-top: 1px;
  }
  .seccion {
    margin-bottom: 14px;
  }
  .seccion--nueva-pagina {
    page-break-before: always;
    break-before: page;
  }
  .seccion__titulo {
    font-size: 10pt;
    font-weight: 800;
    color: #1e3a8a;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    border-bottom: 1px solid #cbd5e1;
    padding-bottom: 4px;
    margin: 12px 0 8px;
  }
  .seccion__encabezado {
    background: #1e3a8a;
    color: #fff;
    padding: 6px 10px;
    border-radius: 6px;
    font-size: 10.5pt;
    font-weight: 800;
    letter-spacing: 0.03em;
    text-transform: uppercase;
    margin: 0 0 10px;
  }
  .nota {
    font-size: 8pt;
    color: #475569;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 6px 9px;
    margin: 0 0 10px;
  }
  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-bottom: 12px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 8.2pt;
    margin-bottom: 8px;
  }
  thead { display: table-header-group; }
  tfoot { display: table-row-group; }
  tr {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  th {
    background: #dbeafe;
    color: #1e3a8a;
    font-weight: 700;
    text-align: left;
    padding: 5px 6px;
    border: 1px solid #bfdbfe;
    font-size: 7.4pt;
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }
  td {
    padding: 4.5px 6px;
    border: 1px solid #e2e8f0;
    vertical-align: top;
    color: #1e293b;
    word-break: break-word;
  }
  tbody tr:nth-child(even) { background: #f8fafc; }
  tfoot td {
    background: #eff6ff;
    font-weight: 700;
    color: #0f172a;
    border-top: 1.5px solid #93c5fd;
  }
  .num {
    text-align: right;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .centro { text-align: center; }
  .texto-rojo { color: #b91c1c; font-weight: 700; }
  .texto-verde { color: #15803d; font-weight: 700; }
  .texto-suave { color: #64748b; font-size: 7.6pt; }
  .fila-anulada td { color: #94a3b8; text-decoration: line-through; }
  .fila-anulada td:last-child { text-decoration: none; }
  .badge {
    display: inline-block;
    padding: 1.5px 6px;
    border-radius: 10px;
    font-size: 7.3pt;
    font-weight: 700;
    white-space: nowrap;
  }
  .badge--verde { background: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; }
  .badge--rojo { background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca; }
  .badge--ambar { background: #fef3c7; color: #b45309; border: 1px solid #fde68a; }
  .badge--azul { background: #dbeafe; color: #1d4ed8; border: 1px solid #bfdbfe; }
  .badge--neutro { background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; }
  .vacio {
    padding: 14px;
    text-align: center;
    color: #64748b;
    font-style: italic;
    border: 1px dashed #cbd5e1;
    border-radius: 6px;
  }
  .pie {
    margin-top: 16px;
    padding-top: 8px;
    border-top: 1px solid #cbd5e1;
    display: flex;
    justify-content: space-between;
    font-size: 7.6pt;
    color: #64748b;
  }
`;

function envolverDocumento({ titulo, subtitulo, meta, cuerpoHtml }) {
  const negocio = meta?.negocio ?? {};
  const nombreNegocio = negocio.nombreComercial || negocio.razonSocial || 'Multiservicios Cristian';
  const emitidoEl = formatearFechaHora(meta?.generadoEn || new Date());
  const usuario = meta?.usuario || '';
  const periodoTexto = meta?.periodoEtiqueta || '';
  const filtrosExtra = meta?.filtrosExtra || '';
  const fechaArchivo = fechaIsoPeru(meta?.generadoEn || new Date());

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>${escapar(titulo)} - ${escapar(fechaArchivo)}</title>
  <style>${ESTILOS_IMPRESION}</style>
</head>
<body>
  <div class="doc">
    <header class="cabecera">
      <div class="empresa">
        <div class="empresa__nombre">${escapar(nombreNegocio)}</div>
        ${
          negocio.nombreComercial && negocio.razonSocial && negocio.razonSocial !== negocio.nombreComercial
            ? `<div class="empresa__dato">${escapar(negocio.razonSocial)}</div>`
            : ''
        }
        ${negocio.ruc ? `<div class="empresa__dato">RUC: ${escapar(negocio.ruc)}</div>` : ''}
        ${negocio.direccion ? `<div class="empresa__dato">${escapar(negocio.direccion)}</div>` : ''}
        ${negocio.telefono ? `<div class="empresa__dato">Tel.: ${escapar(negocio.telefono)}</div>` : ''}
      </div>
      <div class="meta">
        <div class="meta__titulo">${escapar(titulo)}</div>
        ${subtitulo ? `<div class="meta__linea">${escapar(subtitulo)}</div>` : ''}
        ${periodoTexto ? `<div class="meta__linea"><strong>Periodo:</strong> ${escapar(periodoTexto)}</div>` : ''}
        ${filtrosExtra ? `<div class="meta__linea"><strong>Filtros:</strong> ${escapar(filtrosExtra)}</div>` : ''}
        <div class="meta__linea"><strong>Emitido:</strong> ${escapar(emitidoEl)}</div>
        ${usuario ? `<div class="meta__linea"><strong>Responsable:</strong> ${escapar(usuario)}</div>` : ''}
      </div>
    </header>

    ${cuerpoHtml}

    <footer class="pie">
      <span>${escapar(nombreNegocio)} — Sistema de Gestión</span>
      <span>Generado el ${escapar(emitidoEl)}</span>
    </footer>
  </div>
</body>
</html>`;
}

function bloqueKpis(items) {
  return `<div class="kpis">${items
    .map(
      (i) => `
      <div class="kpi ${i.clase ? `kpi--${i.clase}` : ''}">
        <div class="kpi__valor">${escapar(i.valor)}</div>
        <div class="kpi__etiqueta">${escapar(i.etiqueta)}</div>
        ${i.sub ? `<div class="kpi__sub">${escapar(i.sub)}</div>` : ''}
      </div>`
    )
    .join('')}</div>`;
}

function cuerpoVentasHtml(reporte) {
  const { totales, filas, ventasPorMetodo, ventasPorCategoria, productosReporte, incluirAnuladas } = reporte;

  const kpis = bloqueKpis([
    {
      valor: formatearSoles(totales.total),
      etiqueta: 'Ventas emitidas',
      sub: `${totales.cantidadEmitidas} comprobante(s)`,
      clase: 'verde',
    },
    {
      valor: formatearSoles(totales.subTotal),
      etiqueta: 'Op. gravada',
      sub: `IGV (18%): ${formatearSoles(totales.igv)}`,
      clase: 'celeste',
    },
    {
      valor: String(totales.unidades),
      etiqueta: 'Unidades vendidas',
      sub: `${totales.activos} productos activos`,
    },
    {
      valor: String(totales.cantidadAnuladas),
      etiqueta: 'Ventas anuladas',
      sub: totales.cantidadAnuladas > 0 ? formatearSoles(totales.montoAnuladas) : 'Sin anulaciones',
      clase: totales.cantidadAnuladas > 0 ? 'rojo' : 'ambar',
    },
  ]);

  const tablaMetodos =
    ventasPorMetodo.length === 0
      ? '<div class="vacio">Sin ventas emitidas en el periodo.</div>'
      : `<table>
          <thead><tr><th>Método de pago</th><th class="num">Ventas</th><th class="num">Total</th></tr></thead>
          <tbody>
            ${ventasPorMetodo
              .map(
                (m) => `<tr>
                  <td>${escapar(m.metodoPago)}</td>
                  <td class="num">${m.cantidad}</td>
                  <td class="num">${formatearSoles(m.total)}</td>
                </tr>`
              )
              .join('')}
          </tbody>
          <tfoot>
            <tr>
              <td>Total emitido</td>
              <td class="num">${totales.cantidadEmitidas}</td>
              <td class="num">${formatearSoles(totales.total)}</td>
            </tr>
          </tfoot>
        </table>`;

  const categoriasConVenta = ventasPorCategoria.filter((c) => c.ventas > 0);
  const tablaCategorias =
    categoriasConVenta.length === 0
      ? '<div class="vacio">Sin ventas por categoría en el periodo.</div>'
      : `<table>
          <thead><tr><th>Categoría</th><th class="num">Ventas</th></tr></thead>
          <tbody>
            ${categoriasConVenta
              .map(
                (c) => `<tr>
                  <td>${escapar(c.categoria)}</td>
                  <td class="num">${formatearSoles(c.ventas)}</td>
                </tr>`
              )
              .join('')}
          </tbody>
          <tfoot>
            <tr>
              <td>Total</td>
              <td class="num">${formatearSoles(categoriasConVenta.reduce((s, c) => s + c.ventas, 0))}</td>
            </tr>
          </tfoot>
        </table>`;

  const tablaVentas =
    filas.length === 0
      ? '<div class="vacio">No se registraron ventas en el periodo seleccionado.</div>'
      : `<table>
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Comprobante</th>
              <th>Cliente</th>
              <th>Vendedor</th>
              <th>Pago</th>
              <th class="num">Subtotal</th>
              <th class="num">IGV</th>
              <th class="num">Total</th>
              <th class="centro">Estado</th>
            </tr>
          </thead>
          <tbody>
            ${filas
              .map(
                (v) => `<tr class="${v.anulada ? 'fila-anulada' : ''}">
                  <td>${escapar(formatearFechaHora(v.fecha))}</td>
                  <td>
                    <strong>${escapar(v.comprobante || `V-${v.idVenta}`)}</strong>
                    ${v.tipoComprobante ? `<div class="texto-suave">${escapar(nombreComprobante(v.tipoComprobante))}</div>` : ''}
                  </td>
                  <td>
                    ${escapar(v.cliente || '—')}
                    ${v.documentoCliente ? `<div class="texto-suave">${escapar(v.documentoCliente)}</div>` : ''}
                  </td>
                  <td>${escapar(v.vendedor || '—')}</td>
                  <td>${escapar(v.metodoPago || '—')}</td>
                  <td class="num">${formatearSoles(v.subTotal)}</td>
                  <td class="num">${formatearSoles(v.igv)}</td>
                  <td class="num">${formatearSoles(v.total)}</td>
                  <td class="centro">${badgeEstadoHtml(v.anulada ? 'Anulada' : 'Emitida', v.anulada ? 'rojo' : 'verde')}</td>
                </tr>`
              )
              .join('')}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="5">Totales de ventas emitidas (${totales.cantidadEmitidas})</td>
              <td class="num">${formatearSoles(totales.subTotal)}</td>
              <td class="num">${formatearSoles(totales.igv)}</td>
              <td class="num">${formatearSoles(totales.total)}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
        ${
          incluirAnuladas && totales.cantidadAnuladas > 0
            ? '<div class="nota">Las filas tachadas corresponden a ventas anuladas y no se suman en los totales.</div>'
            : ''
        }`;

  const productosOrdenados = [...productosReporte].sort((a, b) => b.ventas - a.ventas || a.nombre.localeCompare(b.nombre, 'es'));
  const tablaProductos =
    productosOrdenados.length === 0
      ? '<div class="vacio">Sin productos registrados.</div>'
      : `<table>
          <thead>
            <tr>
              <th>Código</th>
              <th>Producto</th>
              <th>Categoría</th>
              <th class="num">Unid. vendidas</th>
              <th class="num">Ventas (S/)</th>
              <th class="num">Stock</th>
              <th class="centro">Estado</th>
            </tr>
          </thead>
          <tbody>
            ${productosOrdenados
              .map((p) => {
                const variante = p.estado === 'Agotado' ? 'rojo' : p.bajo ? 'ambar' : p.estado === 'Disponible' ? 'verde' : 'neutro';
                const textoEstado = p.bajo ? 'Bajo stock' : p.estado;
                return `<tr>
                  <td>${escapar(p.idproducto)}</td>
                  <td>${escapar(p.nombre)}</td>
                  <td>${escapar(p.categoria)}</td>
                  <td class="num">${p.unidades}</td>
                  <td class="num">${formatearSoles(p.ventas)}</td>
                  <td class="num">${p.stock}</td>
                  <td class="centro">${badgeEstadoHtml(textoEstado, variante)}</td>
                </tr>`;
              })
              .join('')}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="3">Totales del inventario (${productosOrdenados.length} productos)</td>
              <td class="num">${totales.unidades}</td>
              <td class="num">${formatearSoles(productosOrdenados.reduce((s, p) => s + p.ventas, 0))}</td>
              <td class="num">${productosOrdenados.reduce((s, p) => s + (Number(p.stock) || 0), 0)}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>`;

  return `
    ${kpis}
    <div class="grid-2">
      <section class="seccion">
        <h3 class="seccion__titulo">Ventas por método de pago</h3>
        ${tablaMetodos}
      </section>
      <section class="seccion">
        <h3 class="seccion__titulo">Ventas por categoría</h3>
        ${tablaCategorias}
      </section>
    </div>
    <section class="seccion">
      <h3 class="seccion__titulo">Detalle de ventas del periodo</h3>
      ${tablaVentas}
    </section>
    <section class="seccion">
      <h3 class="seccion__titulo">Ventas por producto y estado de inventario</h3>
      ${tablaProductos}
    </section>
  `;
}

function cuerpoComprasHtml(reporte) {
  const { totales, filas, porProveedor, detallesPlanos } = reporte;

  const kpis = bloqueKpis([
    {
      valor: String(totales.cantidadCompras),
      etiqueta: 'Compras registradas',
      sub: `${totales.proveedoresDistintos} proveedor(es)`,
    },
    {
      valor: formatearSoles(totales.subTotal),
      etiqueta: 'Op. gravada',
      sub: 'Base imponible',
      clase: 'celeste',
    },
    {
      valor: formatearSoles(totales.igv),
      etiqueta: 'IGV (18%)',
      sub: 'Incluido en compras',
      clase: 'ambar',
    },
    {
      valor: formatearSoles(totales.total),
      etiqueta: 'Monto total',
      sub: `${totales.totalUnidades} unidad(es) ingresadas`,
      clase: 'verde',
    },
  ]);

  const tablaProveedores =
    porProveedor.length === 0
      ? '<div class="vacio">Sin compras en el periodo seleccionado.</div>'
      : `<table>
          <thead>
            <tr>
              <th>Proveedor</th>
              <th>RUC</th>
              <th class="num">Compras</th>
              <th class="num">Unidades</th>
              <th class="num">Subtotal</th>
              <th class="num">IGV</th>
              <th class="num">Total</th>
            </tr>
          </thead>
          <tbody>
            ${porProveedor
              .map(
                (p) => `<tr>
                  <td>${escapar(p.proveedor)}</td>
                  <td>${escapar(p.rucProveedor || '—')}</td>
                  <td class="num">${p.cantidad}</td>
                  <td class="num">${p.unidades}</td>
                  <td class="num">${formatearSoles(p.subTotal)}</td>
                  <td class="num">${formatearSoles(p.igv)}</td>
                  <td class="num">${formatearSoles(p.total)}</td>
                </tr>`
              )
              .join('')}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="2">Total</td>
              <td class="num">${totales.cantidadCompras}</td>
              <td class="num">${totales.totalUnidades}</td>
              <td class="num">${formatearSoles(totales.subTotal)}</td>
              <td class="num">${formatearSoles(totales.igv)}</td>
              <td class="num">${formatearSoles(totales.total)}</td>
            </tr>
          </tfoot>
        </table>`;

  const tablaCompras =
    filas.length === 0
      ? '<div class="vacio">No se registraron compras en el periodo seleccionado.</div>'
      : `<table>
          <thead>
            <tr>
              <th>Código</th>
              <th>Fecha</th>
              <th>Proveedor</th>
              <th>Productos</th>
              <th class="num">Subtotal</th>
              <th class="num">IGV</th>
              <th class="num">Total</th>
            </tr>
          </thead>
          <tbody>
            ${filas
              .map((c) => {
                const resumenItems =
                  c.detalles.length > 0
                    ? c.detalles.map((d) => `${d.nombreProducto} (x${d.cantidad})`).join(', ')
                    : '—';
                return `<tr>
                  <td><strong>${escapar(c.codigo)}</strong></td>
                  <td>${escapar(formatearFechaCorta(c.fechaIso))}</td>
                  <td>
                    ${escapar(c.proveedor)}
                    ${c.rucProveedor ? `<div class="texto-suave">RUC ${escapar(c.rucProveedor)}</div>` : ''}
                  </td>
                  <td>${escapar(resumenItems)}</td>
                  <td class="num">${formatearSoles(c.subTotal)}</td>
                  <td class="num">${formatearSoles(c.igv)}</td>
                  <td class="num">${formatearSoles(c.total)}</td>
                </tr>`;
              })
              .join('')}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="4">Totales (${totales.cantidadCompras} compras)</td>
              <td class="num">${formatearSoles(totales.subTotal)}</td>
              <td class="num">${formatearSoles(totales.igv)}</td>
              <td class="num">${formatearSoles(totales.total)}</td>
            </tr>
          </tfoot>
        </table>`;

  const tablaDetalle =
    detallesPlanos.length === 0
      ? ''
      : `<section class="seccion">
          <h3 class="seccion__titulo">Detalle de productos comprados</h3>
          <table>
            <thead>
              <tr>
                <th>Compra</th>
                <th>Fecha</th>
                <th>Proveedor</th>
                <th>Código</th>
                <th>Producto</th>
                <th class="num">Cant.</th>
                <th class="num">P. Unit.</th>
                <th class="num">Importe</th>
              </tr>
            </thead>
            <tbody>
              ${detallesPlanos
                .map(
                  (d) => `<tr>
                    <td>${escapar(d.codigoCompra)}</td>
                    <td>${escapar(formatearFechaCorta(d.fechaIso))}</td>
                    <td>${escapar(d.proveedor)}</td>
                    <td>${escapar(d.idProducto)}</td>
                    <td>${escapar(d.nombreProducto)}</td>
                    <td class="num">${d.cantidad}</td>
                    <td class="num">${formatearSoles(d.precioUnitario)}</td>
                    <td class="num">${formatearSoles(d.total)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </section>`;

  return `
    ${kpis}
    <section class="seccion">
      <h3 class="seccion__titulo">Resumen por proveedor</h3>
      ${tablaProveedores}
    </section>
    <section class="seccion">
      <h3 class="seccion__titulo">Registro de compras del periodo</h3>
      ${tablaCompras}
    </section>
    ${tablaDetalle}
  `;
}

function cuerpoCajaHtml(reporte) {
  const { totales, resumenPorCaja, turnos, movimientos, ventasPorMetodo } = reporte;

  const kpis = bloqueKpis([
    {
      valor: formatearSoles(totales.totalIngresos),
      etiqueta: 'Total ingresos',
      sub: `Ventas ${formatearSoles(totales.totalVentas)} + Otros ${formatearSoles(totales.otrosIngresos)}`,
      clase: 'verde',
    },
    {
      valor: formatearSoles(totales.otrosEgresos),
      etiqueta: 'Total egresos',
      sub: `${movimientos.filter((m) => m.tipo === 'Egreso').length} salida(s) manuales`,
      clase: 'rojo',
    },
    {
      valor: formatearSoles(totales.flujoNeto),
      etiqueta: 'Flujo neto operativo',
      sub: `${totales.cantidadTurnos} turno(s) analizado(s)`,
      clase: 'celeste',
    },
    {
      valor: formatearSoles(totales.totalDiferencia),
      etiqueta: 'Diferencia de arqueos',
      sub: totales.turnosAbiertos > 0 ? `${totales.turnosAbiertos} turno(s) abierto(s)` : 'Turnos cerrados',
      clase: totales.totalDiferencia < -0.005 ? 'rojo' : 'ambar',
    },
  ]);

  const tablaCajas =
    resumenPorCaja.length === 0
      ? '<div class="vacio">No hay turnos de caja registrados en el periodo seleccionado.</div>'
      : `<table>
          <thead>
            <tr>
              <th>Caja</th>
              <th class="num">Turnos</th>
              <th class="num">Inicial</th>
              <th class="num">Ventas efect.</th>
              <th class="num">Otros medios</th>
              <th class="num">Otros ing.</th>
              <th class="num">Total ing.</th>
              <th class="num">Egresos</th>
              <th class="num">Flujo neto</th>
              <th class="num">Dif. arqueo</th>
            </tr>
          </thead>
          <tbody>
            ${resumenPorCaja
              .map(
                (c) => `<tr>
                  <td><strong>${escapar(c.nombreCaja)}</strong></td>
                  <td class="num">${c.turnos}</td>
                  <td class="num">${formatearSoles(c.montoInicial)}</td>
                  <td class="num">${formatearSoles(c.ventasEfectivo)}</td>
                  <td class="num">${formatearSoles(c.ventasOtrosMedios)}</td>
                  <td class="num texto-verde">${formatearSoles(c.otrosIngresos)}</td>
                  <td class="num"><strong>${formatearSoles(c.totalIngresos)}</strong></td>
                  <td class="num texto-rojo">${formatearSoles(c.otrosEgresos)}</td>
                  <td class="num"><strong>${formatearSoles(c.flujoNeto)}</strong></td>
                  <td class="num ${c.diferencia < -0.005 ? 'texto-rojo' : ''}">${formatearSoles(c.diferencia)}</td>
                </tr>`
              )
              .join('')}
          </tbody>
          <tfoot>
            <tr>
              <td>Total consolidado</td>
              <td class="num">${totales.cantidadTurnos}</td>
              <td class="num">${formatearSoles(totales.montoInicial)}</td>
              <td class="num">${formatearSoles(totales.ventasEfectivo)}</td>
              <td class="num">${formatearSoles(totales.ventasOtrosMedios)}</td>
              <td class="num">${formatearSoles(totales.otrosIngresos)}</td>
              <td class="num">${formatearSoles(totales.totalIngresos)}</td>
              <td class="num">${formatearSoles(totales.otrosEgresos)}</td>
              <td class="num">${formatearSoles(totales.flujoNeto)}</td>
              <td class="num">${formatearSoles(totales.totalDiferencia)}</td>
            </tr>
          </tfoot>
        </table>`;

  const tablaTurnos =
    turnos.length === 0
      ? '<div class="vacio">Sin turnos en el periodo.</div>'
      : `<table>
          <thead>
            <tr>
              <th>Fecha / Horario</th>
              <th>Caja</th>
              <th>Responsable</th>
              <th class="num">Inicial</th>
              <th class="num">Ventas</th>
              <th class="num">Ingresos</th>
              <th class="num">Egresos</th>
              <th class="num">Esperado</th>
              <th class="num">Contado</th>
              <th class="num">Diferencia</th>
            </tr>
          </thead>
          <tbody>
            ${turnos
              .map(
                (t) => `<tr>
                  <td>
                    ${escapar(formatearFechaCorta(t.apertura))}
                    <div class="texto-suave">
                      ${escapar(formatearHora(t.apertura))} – ${t.abierto ? 'En curso' : escapar(formatearHora(t.cierre))}
                    </div>
                  </td>
                  <td>
                    ${escapar(t.nombreCaja)}
                    ${t.abierto ? `<div>${badgeEstadoHtml('Abierto', 'azul')}</div>` : ''}
                  </td>
                  <td>${escapar(t.responsable || '—')}</td>
                  <td class="num">${formatearSoles(t.montoInicial)}</td>
                  <td class="num">${formatearSoles(t.totalVendido)}</td>
                  <td class="num texto-verde">${formatearSoles(t.otrosIngresos)}</td>
                  <td class="num texto-rojo">${formatearSoles(t.otrosEgresos)}</td>
                  <td class="num">${formatearSoles(t.esperadoEnCaja)}</td>
                  <td class="num">${t.abierto ? '—' : formatearSoles(t.montoContado)}</td>
                  <td class="num ${!t.abierto && t.diferencia < -0.005 ? 'texto-rojo' : ''}">
                    ${t.abierto ? '—' : formatearSoles(t.diferencia)}
                  </td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>`;

  const tablaMovimientos =
    movimientos.length === 0
      ? '<div class="vacio">No se registraron movimientos manuales (ingresos/egresos) en los turnos del periodo.</div>'
      : `<table>
          <thead>
            <tr>
              <th>Fecha y hora</th>
              <th>Caja</th>
              <th>Turno</th>
              <th>Responsable</th>
              <th class="centro">Tipo</th>
              <th class="num">Monto</th>
              <th>Motivo / Descripción</th>
            </tr>
          </thead>
          <tbody>
            ${movimientos
              .map(
                (m) => `<tr>
                  <td>${escapar(formatearFechaHora(m.fecha))}</td>
                  <td>${escapar(m.nombreCaja)}</td>
                  <td>#${escapar(m.idTurnoCaja)}</td>
                  <td>${escapar(m.responsable || '—')}</td>
                  <td class="centro">${badgeEstadoHtml(m.tipo, m.tipo === 'Ingreso' ? 'verde' : 'rojo')}</td>
                  <td class="num ${m.tipo === 'Ingreso' ? 'texto-verde' : 'texto-rojo'}">
                    ${m.tipo === 'Ingreso' ? '+' : '−'}${formatearSoles(m.importe)}
                  </td>
                  <td>${escapar(m.motivo || '—')}</td>
                </tr>`
              )
              .join('')}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="5">Neto de movimientos manuales (${movimientos.length})</td>
              <td class="num">${formatearSoles(totales.otrosIngresos - totales.otrosEgresos)}</td>
              <td>Ingresos: ${formatearSoles(totales.otrosIngresos)} · Egresos: ${formatearSoles(totales.otrosEgresos)}</td>
            </tr>
          </tfoot>
        </table>`;

  const bloqueMetodos =
    ventasPorMetodo.length === 0
      ? ''
      : `<section class="seccion">
          <h3 class="seccion__titulo">Ingresos por ventas según método de pago</h3>
          <table>
            <thead><tr><th>Método de pago</th><th class="num">Cantidad</th><th class="num">Importe</th></tr></thead>
            <tbody>
              ${ventasPorMetodo
                .map(
                  (m) => `<tr>
                    <td>${escapar(m.metodoPago)}</td>
                    <td class="num">${m.cantidad}</td>
                    <td class="num">${formatearSoles(m.total)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </section>`;

  return `
    ${kpis}
    <section class="seccion">
      <h3 class="seccion__titulo">Consolidado de ingresos y egresos por caja</h3>
      ${tablaCajas}
    </section>
    ${bloqueMetodos}
    <section class="seccion">
      <h3 class="seccion__titulo">Detalle de turnos de caja</h3>
      ${tablaTurnos}
    </section>
    <section class="seccion">
      <h3 class="seccion__titulo">Movimientos manuales de caja (ingresos y egresos)</h3>
      ${tablaMovimientos}
    </section>
  `;
}

function cuerpoContratosHtml(reporte) {
  const { totales, filas, porCargo, diasAviso } = reporte;

  const kpis = bloqueKpis([
    {
      valor: String(totales.total),
      etiqueta: 'Total contratos',
      sub: `${porCargo.length} cargo(s)`,
    },
    {
      valor: String(totales.vigentes),
      etiqueta: 'Contratos vigentes',
      sub: 'Personal activo',
      clase: 'verde',
    },
    {
      valor: String(totales.porVencer),
      etiqueta: `Por vencer (≤ ${diasAviso} d)`,
      sub: 'Requieren renovación',
      clase: 'ambar',
    },
    {
      valor: String(totales.inactivos),
      etiqueta: 'Finalizados / Bajas',
      sub: 'No vigentes',
      clase: 'rojo',
    },
  ]);

  const tablaCargos =
    porCargo.length === 0
      ? ''
      : `<section class="seccion">
          <h3 class="seccion__titulo">Resumen por cargo laboral</h3>
          <table>
            <thead>
              <tr>
                <th>Cargo</th>
                <th class="num">Total</th>
                <th class="num">Vigentes</th>
                <th class="num">Por vencer</th>
              </tr>
            </thead>
            <tbody>
              ${porCargo
                .map(
                  (c) => `<tr>
                    <td>${escapar(c.cargo)}</td>
                    <td class="num">${c.total}</td>
                    <td class="num">${c.vigentes}</td>
                    <td class="num">${c.porVencer}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </section>`;

  const tablaContratos =
    filas.length === 0
      ? '<div class="vacio">No hay contratos que coincidan con los filtros seleccionados.</div>'
      : `<table>
          <thead>
            <tr>
              <th>Código</th>
              <th>DNI</th>
              <th>Colaborador</th>
              <th>Cargo</th>
              <th>Inicio</th>
              <th>Fin</th>
              <th class="num">Duración</th>
              <th class="centro">Estado</th>
              <th>Vigencia</th>
            </tr>
          </thead>
          <tbody>
            ${filas
              .map(
                (c) => `<tr>
                  <td><strong>${escapar(c.codigo)}</strong></td>
                  <td>${escapar(c.dni || '—')}</td>
                  <td>
                    ${escapar(c.nombreColaborador)}
                    ${c.celular ? `<div class="texto-suave">Cel. ${escapar(c.celular)}</div>` : ''}
                  </td>
                  <td>${escapar(c.cargo || '—')}</td>
                  <td>${escapar(formatearFechaCorta(c.fechaInicio))}</td>
                  <td>${escapar(formatearFechaCorta(c.fechaFin))}</td>
                  <td class="num">${c.duracionMeses != null ? `${c.duracionMeses} mes(es)` : '—'}</td>
                  <td class="centro">${badgeEstadoHtml(c.estadoContrato || '—', varianteContrato(c, diasAviso))}</td>
                  <td>${escapar(etiquetaVigenciaContrato(c, diasAviso))}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>`;

  return `
    ${kpis}
    ${tablaCargos}
    <section class="seccion">
      <h3 class="seccion__titulo">Relación de contratos de colaboradores</h3>
      ${tablaContratos}
    </section>
  `;
}

export function htmlReporteVentas(reporte, meta) {
  const filtros = [];
  if (reporte.metodoPago) filtros.push(`Pago: ${reporte.metodoPago}`);
  if (reporte.incluirAnuladas) filtros.push('Incluye anuladas');
  return envolverDocumento({
    titulo: 'Reporte de Ventas e Inventario',
    subtitulo: 'Detalle de comprobantes, métodos de pago y rendimiento de productos',
    meta: { ...meta, filtrosExtra: filtros.join(' · ') },
    cuerpoHtml: cuerpoVentasHtml(reporte),
  });
}

export function htmlReporteCompras(reporte, meta) {
  const proveedorSel = reporte.idProveedor ? reporte.porProveedor[0]?.proveedor : '';
  return envolverDocumento({
    titulo: 'Reporte de Compras',
    subtitulo: 'Compras a proveedores y detalle de productos adquiridos',
    meta: { ...meta, filtrosExtra: proveedorSel ? `Proveedor: ${proveedorSel}` : '' },
    cuerpoHtml: cuerpoComprasHtml(reporte),
  });
}

export function htmlReporteCaja(reporte, meta) {
  const cajaSel = reporte.idCaja ? reporte.resumenPorCaja[0]?.nombreCaja || reporte.idCaja : '';
  return envolverDocumento({
    titulo: 'Reporte de Ingresos y Egresos por Caja',
    subtitulo: 'Consolidado por caja física, turnos de arqueo y movimientos manuales',
    meta: { ...meta, filtrosExtra: cajaSel ? `Caja: ${cajaSel}` : 'Todas las cajas' },
    cuerpoHtml: cuerpoCajaHtml(reporte),
  });
}

const ETIQUETA_ESTADO_CONTRATO = {
  todos: 'Todos los estados',
  vigentes: 'Solo vigentes',
  por_vencer: `Por vencer (≤ ${DIAS_AVISO_CONTRATO} días)`,
  inactivos: 'Finalizados y bajas',
};

export function htmlReporteContratos(reporte, meta) {
  const filtros = [ETIQUETA_ESTADO_CONTRATO[reporte.filtroEstado] || 'Todos'];
  if (reporte.filtroCargo) filtros.push(`Cargo: ${reporte.filtroCargo}`);
  return envolverDocumento({
    titulo: 'Reporte de Contratos de Colaboradores',
    subtitulo: 'Situación contractual, vigencia y próximos vencimientos del personal',
    meta: {
      ...meta,
      periodoEtiqueta: `Al ${formatearFechaCorta(fechaIsoPeru(meta?.generadoEn || new Date()))}`,
      filtrosExtra: filtros.join(' · '),
    },
    cuerpoHtml: cuerpoContratosHtml(reporte),
  });
}

export function htmlReporteGeneral({ ventas, compras, caja, contratos }, meta) {
  const balanceComercial = ventas.totales.total - compras.totales.total;
  const resumenEjecutivo = `
    <section class="seccion">
      <div class="seccion__encabezado">Resumen ejecutivo consolidado</div>
      ${bloqueKpis([
        {
          valor: formatearSoles(ventas.totales.total),
          etiqueta: 'Ventas emitidas',
          sub: `${ventas.totales.cantidadEmitidas} ventas · ${ventas.totales.unidades} unid.`,
          clase: 'verde',
        },
        {
          valor: formatearSoles(compras.totales.total),
          etiqueta: 'Compras a proveedores',
          sub: `${compras.totales.cantidadCompras} compras · ${compras.totales.totalUnidades} unid.`,
          clase: 'ambar',
        },
        {
          valor: formatearSoles(caja.totales.flujoNeto),
          etiqueta: 'Flujo neto de caja',
          sub: `Ing. ${formatearSoles(caja.totales.totalIngresos)} · Egr. ${formatearSoles(caja.totales.otrosEgresos)}`,
          clase: 'celeste',
        },
        {
          valor: `${contratos.totales.vigentes} / ${contratos.totales.total}`,
          etiqueta: 'Contratos vigentes',
          sub: `${contratos.totales.porVencer} por vencer en ≤ ${contratos.diasAviso} días`,
        },
      ])}
      <div class="nota">
        <strong>Balance ventas vs. compras del periodo:</strong>
        ${formatearSoles(balanceComercial)}
        (Ventas ${formatearSoles(ventas.totales.total)} − Compras ${formatearSoles(compras.totales.total)}).
      </div>
    </section>

    <section class="seccion">
      <div class="seccion__encabezado">1. Reporte de Ventas e Inventario</div>
      ${cuerpoVentasHtml(ventas)}
    </section>

    <section class="seccion seccion--nueva-pagina">
      <div class="seccion__encabezado">2. Reporte de Compras</div>
      ${cuerpoComprasHtml(compras)}
    </section>

    <section class="seccion seccion--nueva-pagina">
      <div class="seccion__encabezado">3. Reporte de Ingresos y Egresos por Caja</div>
      ${cuerpoCajaHtml(caja)}
    </section>

    <section class="seccion seccion--nueva-pagina">
      <div class="seccion__encabezado">4. Reporte de Contratos de Colaboradores</div>
      ${cuerpoContratosHtml(contratos)}
    </section>
  `;

  return envolverDocumento({
    titulo: 'Reporte General del Negocio',
    subtitulo: 'Consolidado de Ventas, Compras, Ingresos y Egresos por Caja y Contratos',
    meta,
    cuerpoHtml: resumenEjecutivo,
  });
}

export function imprimirReporteHtml(html) {
  imprimirHtml(html);
}

// ============================================================================
// EXPORTACIÓN CSV (compatible con Excel y LibreOffice Calc, UTF-8 con BOM)
// ============================================================================

function celdaCsv(valor) {
  if (valor == null) return '';
  let texto = typeof valor === 'number' ? String(valor) : String(valor);
  // Evita interpretación de fórmulas en hojas de cálculo manteniendo números negativos
  if (typeof valor !== 'number' && /^[=@\t\r]/.test(texto)) {
    texto = `'${texto}`;
  }
  if (/[",\r\n;]/.test(texto)) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

function filaCsv(columnas) {
  return columnas.map(celdaCsv).join(',');
}

function montoNumero(valor) {
  return Number((Number(valor) || 0).toFixed(2));
}

function encabezadoCsv(titulo, meta) {
  const negocio = meta?.negocio ?? {};
  const nombre = negocio.nombreComercial || negocio.razonSocial || 'Multiservicios Cristian';
  return [
    filaCsv([nombre, negocio.ruc ? `RUC ${negocio.ruc}` : '']),
    filaCsv([titulo]),
    filaCsv(['Periodo', meta?.periodoEtiqueta || '']),
    filaCsv(['Emitido', formatearFechaHora(meta?.generadoEn || new Date())]),
    '',
  ];
}

export function csvReporteVentas(reporte, meta) {
  const lineas = [
    ...encabezadoCsv('REPORTE DE VENTAS E INVENTARIO', meta),
    filaCsv(['RESUMEN DE VENTAS']),
    filaCsv(['Ventas emitidas', reporte.totales.cantidadEmitidas]),
    filaCsv(['Op. gravada (S/)', montoNumero(reporte.totales.subTotal)]),
    filaCsv(['IGV 18% (S/)', montoNumero(reporte.totales.igv)]),
    filaCsv(['Total vendido (S/)', montoNumero(reporte.totales.total)]),
    filaCsv(['Unidades vendidas', reporte.totales.unidades]),
    filaCsv(['Ventas anuladas', reporte.totales.cantidadAnuladas]),
    '',
    filaCsv(['DETALLE DE VENTAS']),
    filaCsv([
      'Fecha',
      'Comprobante',
      'Tipo',
      'Cliente',
      'Documento',
      'Vendedor',
      'Método de pago',
      'Subtotal (S/)',
      'IGV (S/)',
      'Total (S/)',
      'Estado',
    ]),
    ...reporte.filas.map((v) =>
      filaCsv([
        formatearFechaHora(v.fecha),
        v.comprobante || `V-${v.idVenta}`,
        nombreComprobante(v.tipoComprobante),
        v.cliente,
        v.documentoCliente,
        v.vendedor,
        v.metodoPago,
        montoNumero(v.subTotal),
        montoNumero(v.igv),
        montoNumero(v.total),
        v.anulada ? 'ANULADA' : 'EMITIDA',
      ])
    ),
    '',
    filaCsv(['VENTAS POR PRODUCTO E INVENTARIO']),
    filaCsv(['Código', 'Producto', 'Categoría', 'Unidades vendidas', 'Ventas (S/)', 'Stock actual', 'Estado']),
    ...reporte.productosReporte.map((p) =>
      filaCsv([
        p.idproducto,
        p.nombre,
        p.categoria,
        p.unidades,
        montoNumero(p.ventas),
        p.stock,
        p.bajo ? 'Bajo stock' : p.estado,
      ])
    ),
  ];
  return lineas.join('\r\n');
}

export function csvReporteCompras(reporte, meta) {
  const lineas = [
    ...encabezadoCsv('REPORTE DE COMPRAS', meta),
    filaCsv(['RESUMEN DE COMPRAS']),
    filaCsv(['Total compras', reporte.totales.cantidadCompras]),
    filaCsv(['Proveedores distintos', reporte.totales.proveedoresDistintos]),
    filaCsv(['Unidades compradas', reporte.totales.totalUnidades]),
    filaCsv(['Op. gravada (S/)', montoNumero(reporte.totales.subTotal)]),
    filaCsv(['IGV 18% (S/)', montoNumero(reporte.totales.igv)]),
    filaCsv(['Monto total (S/)', montoNumero(reporte.totales.total)]),
    '',
    filaCsv(['REGISTRO DE COMPRAS']),
    filaCsv(['Código', 'Fecha', 'Proveedor', 'RUC', 'Ítems', 'Unidades', 'Subtotal (S/)', 'IGV (S/)', 'Total (S/)']),
    ...reporte.filas.map((c) =>
      filaCsv([
        c.codigo,
        formatearFechaCorta(c.fechaIso),
        c.proveedor,
        c.rucProveedor,
        c.cantidadItems,
        c.totalUnidades,
        montoNumero(c.subTotal),
        montoNumero(c.igv),
        montoNumero(c.total),
      ])
    ),
    '',
    filaCsv(['DETALLE DE PRODUCTOS COMPRADOS']),
    filaCsv(['Compra', 'Fecha', 'Proveedor', 'Código producto', 'Producto', 'Cantidad', 'P. Unitario (S/)', 'Importe (S/)']),
    ...reporte.detallesPlanos.map((d) =>
      filaCsv([
        d.codigoCompra,
        formatearFechaCorta(d.fechaIso),
        d.proveedor,
        d.idProducto,
        d.nombreProducto,
        d.cantidad,
        montoNumero(d.precioUnitario),
        montoNumero(d.total),
      ])
    ),
  ];
  return lineas.join('\r\n');
}

export function csvReporteCaja(reporte, meta) {
  const lineas = [
    ...encabezadoCsv('REPORTE DE INGRESOS Y EGRESOS POR CAJA', meta),
    filaCsv(['CONSOLIDADO POR CAJA']),
    filaCsv([
      'Caja',
      'Turnos',
      'Monto inicial (S/)',
      'Ventas efectivo (S/)',
      'Ventas otros medios (S/)',
      'Otros ingresos (S/)',
      'Total ingresos (S/)',
      'Otros egresos (S/)',
      'Flujo neto (S/)',
      'Diferencia arqueos (S/)',
    ]),
    ...reporte.resumenPorCaja.map((c) =>
      filaCsv([
        c.nombreCaja,
        c.turnos,
        montoNumero(c.montoInicial),
        montoNumero(c.ventasEfectivo),
        montoNumero(c.ventasOtrosMedios),
        montoNumero(c.otrosIngresos),
        montoNumero(c.totalIngresos),
        montoNumero(c.otrosEgresos),
        montoNumero(c.flujoNeto),
        montoNumero(c.diferencia),
      ])
    ),
    '',
    filaCsv(['DETALLE DE TURNOS']),
    filaCsv([
      'Turno',
      'Apertura',
      'Cierre',
      'Estado',
      'Caja',
      'Responsable',
      'Inicial (S/)',
      'Ventas (S/)',
      'Otros ingresos (S/)',
      'Otros egresos (S/)',
      'Esperado (S/)',
      'Contado (S/)',
      'Diferencia (S/)',
    ]),
    ...reporte.turnos.map((t) =>
      filaCsv([
        `#${t.idTurnoCaja}`,
        formatearFechaHora(t.apertura),
        t.abierto ? 'En curso' : formatearFechaHora(t.cierre),
        t.abierto ? 'ABIERTO' : 'CERRADO',
        t.nombreCaja,
        t.responsable,
        montoNumero(t.montoInicial),
        montoNumero(t.totalVendido),
        montoNumero(t.otrosIngresos),
        montoNumero(t.otrosEgresos),
        montoNumero(t.esperadoEnCaja),
        t.abierto ? '' : montoNumero(t.montoContado),
        t.abierto ? '' : montoNumero(t.diferencia),
      ])
    ),
    '',
    filaCsv(['MOVIMIENTOS MANUALES (INGRESOS Y EGRESOS)']),
    filaCsv(['Fecha y hora', 'Caja', 'Turno', 'Responsable', 'Tipo', 'Monto (S/)', 'Motivo']),
    ...reporte.movimientos.map((m) =>
      filaCsv([
        formatearFechaHora(m.fecha),
        m.nombreCaja,
        `#${m.idTurnoCaja}`,
        m.responsable,
        m.tipo,
        montoNumero(m.tipo === 'Ingreso' ? m.importe : -m.importe),
        m.motivo,
      ])
    ),
  ];
  return lineas.join('\r\n');
}

export function csvReporteContratos(reporte, meta) {
  const lineas = [
    ...encabezadoCsv('REPORTE DE CONTRATOS DE COLABORADORES', {
      ...meta,
      periodoEtiqueta: `Al ${formatearFechaCorta(fechaIsoPeru(meta?.generadoEn || new Date()))}`,
    }),
    filaCsv(['RESUMEN DE CONTRATOS']),
    filaCsv(['Total contratos', reporte.totales.total]),
    filaCsv(['Vigentes', reporte.totales.vigentes]),
    filaCsv([`Por vencer (<= ${reporte.diasAviso} días)`, reporte.totales.porVencer]),
    filaCsv(['Finalizados / Bajas', reporte.totales.inactivos]),
    '',
    filaCsv(['RELACIÓN DE CONTRATOS']),
    filaCsv([
      'Código',
      'DNI',
      'Colaborador',
      'Cargo',
      'Celular',
      'Correo',
      'Fecha inicio',
      'Fecha fin',
      'Duración (meses)',
      'Estado',
      'Vigencia',
    ]),
    ...reporte.filas.map((c) =>
      filaCsv([
        c.codigo,
        c.dni,
        c.nombreColaborador,
        c.cargo,
        c.celular,
        c.correo,
        formatearFechaCorta(c.fechaInicio),
        formatearFechaCorta(c.fechaFin),
        c.duracionMeses ?? '',
        c.estadoContrato,
        etiquetaVigenciaContrato(c, reporte.diasAviso),
      ])
    ),
  ];
  return lineas.join('\r\n');
}

export function csvReporteGeneral({ ventas, compras, caja, contratos }, meta) {
  return [
    csvReporteVentas(ventas, meta),
    '',
    '========================================',
    '',
    csvReporteCompras(compras, meta),
    '',
    '========================================',
    '',
    csvReporteCaja(caja, meta),
    '',
    '========================================',
    '',
    csvReporteContratos(contratos, meta),
  ].join('\r\n');
}

export function descargarCsv(contenido, nombreArchivo) {
  const blob = new Blob(['\uFEFF', contenido], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
