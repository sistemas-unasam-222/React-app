import api from './axios.js';
import { listarProductosAdmin } from './productos.js';
import { listarClientes } from './clientes.js';
import { listarTerceros } from './terceros.js';
import {
  listarHistorialCaja,
  listarMovimientosDeTurno,
  obtenerResumenTurno,
  obtenerTurnoAbierto,
} from './caja.js';
import { obtenerSesion } from '../auth/sesion.js';

const ZONA = 'America/Lima';
const TAMANO_LOTE_CAJA = 6;

// Caché de detalle (resumen + movimientos) para turnos cerrados dentro de la
// visita actual a Reportes; se limpia al recargar los datos base.
const cacheDetalleTurno = new Map();

function fechaIsoPeru(fecha) {
  return new Date(fecha).toLocaleDateString('en-CA', { timeZone: ZONA });
}

function adaptarVentaReporte(dto, nombresClientes = new Map()) {
  const pago = dto.resumenPago ?? dto;
  const comprobante = typeof dto.comprobante === 'object' && dto.comprobante !== null ? dto.comprobante : null;
  const clienteObj = typeof dto.cliente === 'object' && dto.cliente !== null ? dto.cliente : null;
  const total = Number(pago.total ?? 0);
  const subTotal =
    pago.subTotal != null ? Number(pago.subTotal) : Math.round((total / 1.18) * 100) / 100;
  const igv = pago.igv != null ? Number(pago.igv) : Math.round((total - subTotal) * 100) / 100;

  return {
    idVenta: dto.idVenta,
    fecha: new Date(dto.fecha),
    fechaIso: dto.fecha ? fechaIsoPeru(dto.fecha) : '',
    idTurnoCaja: dto.idTurnoCaja ?? null,
    comprobante: comprobante
      ? comprobante.comprobanteFormateado || comprobante.tipoComprobante || ''
      : dto.comprobante ?? '',
    tipoComprobante: comprobante ? comprobante.tipoComprobante ?? '' : dto.comprobante ?? '',
    cliente: clienteObj
      ? clienteObj.nombreCompleto ?? ''
      : nombresClientes.get(String(dto.cliente)) ?? String(dto.cliente ?? ''),
    documentoCliente: clienteObj?.numeroDocumento ?? '',
    vendedor: dto.vendedor ?? '',
    metodoPago: pago.metodoPago ?? '',
    subTotal,
    igv,
    total,
    estado: dto.estado ?? 'EMITIDA',
    anulada: dto.estado === 'ANULADA',
    anulacion: dto.anulacion ?? null,
    detalles: (dto.detalles ?? []).map((d) => ({
      idProducto: d.idProducto ?? d.idproducto ?? '',
      nombreProducto: d.nombreProducto ?? '',
      cantidad: Number(d.cantidad ?? 0),
      precioUnitario: Number(d.precioUnitario ?? 0),
      total: Number(d.total ?? 0),
    })),
  };
}

function adaptarCompraReporte(dto, rucPorProveedor = new Map()) {
  const fechaIso = dto.fecha ?? '';
  const fecha = fechaIso ? new Date(`${fechaIso}T00:00:00`) : new Date(0);
  const detalles = (dto.detalles ?? []).map((d) => ({
    idDetalle: d.iddetalleCompra,
    idProducto: d.idProducto ?? '',
    nombreProducto: d.nombreProducto ?? '',
    cantidad: Number(d.cantidad ?? 0),
    precioUnitario: Number(d.precioUnitario ?? 0),
    total: Number(d.total ?? 0),
    stockActualDespues: d.stockActualDespues ?? null,
  }));
  const total = Number(dto.total ?? 0);
  const subTotal = dto.subTotal != null ? Number(dto.subTotal) : Math.round((total / 1.18) * 100) / 100;
  const igv = dto.igv != null ? Number(dto.igv) : Math.round((total - subTotal) * 100) / 100;

  return {
    idCompra: dto.idcompra,
    codigo: `C-${String(dto.idcompra ?? '').padStart(3, '0')}`,
    fecha,
    fechaIso,
    idProveedor: dto.idProveedor ?? null,
    proveedor: dto.razonSocialProveedor ?? '',
    rucProveedor: rucPorProveedor.get(String(dto.idProveedor)) ?? '',
    subTotal,
    igv,
    total,
    cantidadItems: detalles.length,
    totalUnidades: detalles.reduce((s, d) => s + d.cantidad, 0),
    detalles,
  };
}

function adaptarContratoReporte(dto, tercerosPorId, colaboradoresPorId, hoy) {
  const tercero = tercerosPorId.get(String(dto.idColaborador)) ?? {};
  const colab = colaboradoresPorId.get(String(dto.idColaborador)) ?? {};
  const fin = dto.fechaFin ? new Date(`${dto.fechaFin}T00:00:00`) : null;
  const diasRestantes = fin ? Math.round((fin - hoy) / 86400000) : null;

  return {
    idContrato: dto.idcontrato,
    codigo: `CT-${String(dto.idcontrato ?? '').padStart(3, '0')}`,
    idColaborador: dto.idColaborador,
    dni: tercero.dni ?? '',
    nombreColaborador: dto.nombreColaborador ?? colab.nombreCompleto ?? '',
    celular: colab.celular ?? tercero.celular ?? '',
    correo: colab.correo ?? tercero.correo ?? '',
    fechaIngreso: colab.fechaIngreso ?? '',
    cargo: dto.cargo ?? '',
    idCargo: dto.idCargo ?? null,
    fechaInicio: dto.fechaInicio ?? '',
    fechaFin: dto.fechaFin ?? '',
    duracionMeses: dto.duracionMeses ?? null,
    estadoContrato: dto.estadoContrato ?? '',
    vigente: Boolean(dto.vigente),
    diasRestantes,
  };
}

// El backend no tiene endpoints dedicados de reportes: se arman en el front
// combinando ventas, productos, compras, contratos, colaboradores y cajas.
export async function obtenerDatosReporte() {
  cacheDetalleTurno.clear();

  const [
    ventasRes,
    productosRes,
    comprasRes,
    contratosRes,
    cajasRes,
    proveedoresRes,
    colaboradoresRes,
    tercerosRes,
  ] = await Promise.allSettled([
    api.get('/ventas').then((r) => r.data),
    listarProductosAdmin(),
    api.get('/compras').then((r) => r.data),
    api.get('/contratos').then((r) => r.data),
    api.get('/caja').then((r) => r.data),
    api.get('/proveedores').then((r) => r.data),
    api.get('/colaboradores').then((r) => r.data),
    listarTerceros(),
  ]);

  // Si fallan todos los módulos principales, propagar el error principal
  if (
    ventasRes.status === 'rejected' &&
    productosRes.status === 'rejected' &&
    comprasRes.status === 'rejected' &&
    contratosRes.status === 'rejected'
  ) {
    throw ventasRes.reason;
  }

  const ventasRaw = ventasRes.status === 'fulfilled' ? ventasRes.value : [];
  const productos = productosRes.status === 'fulfilled' ? productosRes.value : [];
  const comprasRaw = comprasRes.status === 'fulfilled' ? comprasRes.value : [];
  const contratosRaw = contratosRes.status === 'fulfilled' ? contratosRes.value : [];
  const cajasRaw = cajasRes.status === 'fulfilled' ? cajasRes.value : [];
  const proveedoresRaw = proveedoresRes.status === 'fulfilled' ? proveedoresRes.value : [];
  const colaboradoresRaw = colaboradoresRes.status === 'fulfilled' ? colaboradoresRes.value : [];
  const tercerosRaw = tercerosRes.status === 'fulfilled' ? tercerosRes.value : [];

  const necesitaNombres = ventasRaw.some((v) => typeof v.cliente !== 'object');
  const clientes = necesitaNombres ? await listarClientes().catch(() => []) : [];
  const nombresClientes = new Map(
    clientes.map((c) => [String(c.id), [c.nombres, c.apellidoPa, c.apellidoMa].filter(Boolean).join(' ')])
  );

  const ventas = ventasRaw
    .map((v) => adaptarVentaReporte(v, nombresClientes))
    .sort((a, b) => b.fecha - a.fecha);

  const rucPorProveedor = new Map(proveedoresRaw.map((p) => [String(p.idtercero), p.ruc ?? '']));
  const compras = comprasRaw
    .map((c) => adaptarCompraReporte(c, rucPorProveedor))
    .sort((a, b) => b.idCompra - a.idCompra);

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const tercerosPorId = new Map(tercerosRaw.map((t) => [String(t.idTercero), t]));
  const colaboradoresPorId = new Map(colaboradoresRaw.map((c) => [String(c.idtercero), c]));
  const contratos = contratosRaw
    .map((c) => adaptarContratoReporte(c, tercerosPorId, colaboradoresPorId, hoy))
    .sort((a, b) => b.idContrato - a.idContrato);

  const cajas = cajasRaw.map((c) => ({
    idCaja: c.idCaja,
    nombreCaja: c.nombreCaja,
    numero: c.numero,
    estadoCaja: c.estadoCaja,
  }));

  const erroresModulos = {};
  if (ventasRes.status === 'rejected') erroresModulos.ventas = ventasRes.reason;
  if (productosRes.status === 'rejected') erroresModulos.productos = productosRes.reason;
  if (comprasRes.status === 'rejected') erroresModulos.compras = comprasRes.reason;
  if (contratosRes.status === 'rejected') erroresModulos.contratos = contratosRes.reason;
  if (cajasRes.status === 'rejected') erroresModulos.cajas = cajasRes.reason;

  return {
    ventas,
    productos,
    compras,
    contratos,
    cajas,
    erroresModulos,
  };
}

async function cargarDetalleTurno(turno) {
  const id = turno.idTurnoCaja;
  if (!turno.abierto && cacheDetalleTurno.has(id)) {
    return cacheDetalleTurno.get(id);
  }

  const [resumenRes, movsRes] = await Promise.allSettled([
    obtenerResumenTurno(id),
    listarMovimientosDeTurno(id),
  ]);

  const resumen =
    resumenRes.status === 'fulfilled'
      ? resumenRes.value
      : {
          montoInicial: turno.montoInicial ?? 0,
          ventasEfectivo: 0,
          ventasOtrosMedios: 0,
          movimientosNeto: 0,
          esperadoEnCaja: turno.esperadoEnCaja ?? turno.montoInicial ?? 0,
          totalVentas: turno.totalVendido ?? 0,
          cantidadVentas: turno.cantidadVentas ?? 0,
          ventasAnuladas: 0,
          otrosIngresos: 0,
          otrosEgresos: 0,
          ventasPorMetodo: [],
        };

  const movimientosRaw = movsRes.status === 'fulfilled' ? movsRes.value : [];
  const detalle = { resumen, movimientosRaw };
  if (!turno.abierto && resumenRes.status === 'fulfilled' && movsRes.status === 'fulfilled') {
    cacheDetalleTurno.set(id, detalle);
  }
  return detalle;
}

// Carga los turnos cerrados del rango (GET /api/turnos-caja/historial), más el
// turno abierto del usuario actual si cae en el rango y cualquier turno abierto
// detectado en las ventas del periodo. Para cada turno consulta su resumen y
// sus movimientos manuales (ingresos y egresos) en lotes controlados.
export async function obtenerTurnosCajaReporte({ desdeIso, hastaIso, ventasPeriodo = [] }) {
  if (!desdeIso || !hastaIso || desdeIso > hastaIso) return [];

  const [historial, turnoMio] = await Promise.all([
    listarHistorialCaja({ desde: desdeIso, hasta: hastaIso }),
    obtenerTurnoAbierto().catch(() => null),
  ]);

  const porId = new Map();
  historial.forEach((t) => {
    porId.set(t.idTurnoCaja, {
      ...t,
      abierto: false,
    });
  });

  if (turnoMio && !porId.has(turnoMio.idTurnoCaja)) {
    const aperturaIso = turnoMio.apertura ? fechaIsoPeru(turnoMio.apertura) : '';
    if (!aperturaIso || (aperturaIso >= desdeIso && aperturaIso <= hastaIso)) {
      const sesion = obtenerSesion();
      porId.set(turnoMio.idTurnoCaja, {
        idTurnoCaja: turnoMio.idTurnoCaja,
        apertura: turnoMio.apertura,
        cierre: null,
        idCaja: turnoMio.idCaja,
        nombreCaja: turnoMio.nombreCaja || turnoMio.idCaja || 'Caja actual',
        idColaborador: turnoMio.idColaborador,
        responsable: sesion?.nombreCompleto || sesion?.usuario || 'Usuario actual',
        montoInicial: Number(turnoMio.montoInicial ?? 0),
        totalVendido: 0,
        cantidadVentas: 0,
        esperadoEnCaja: Number(turnoMio.montoInicial ?? 0),
        montoContado: null,
        diferencia: 0,
        justificacion: null,
        abierto: true,
      });
    }
  }

  // Turnos abiertos de otros colaboradores que ya registraron ventas en el periodo
  ventasPeriodo.forEach((v) => {
    if (v.idTurnoCaja == null || porId.has(v.idTurnoCaja)) return;
    porId.set(v.idTurnoCaja, {
      idTurnoCaja: v.idTurnoCaja,
      apertura: v.fecha?.toISOString?.() ?? null,
      cierre: null,
      idCaja: `TURNO-${v.idTurnoCaja}`,
      nombreCaja: `Turno #${v.idTurnoCaja} (en curso)`,
      idColaborador: null,
      responsable: v.vendedor || 'En curso',
      montoInicial: 0,
      totalVendido: 0,
      cantidadVentas: 0,
      esperadoEnCaja: 0,
      montoContado: null,
      diferencia: 0,
      justificacion: null,
      abierto: true,
    });
  });

  const turnosBase = [...porId.values()].sort(
    (a, b) => new Date(b.apertura || 0) - new Date(a.apertura || 0)
  );

  const enriquecidos = [];
  for (let i = 0; i < turnosBase.length; i += TAMANO_LOTE_CAJA) {
    const lote = turnosBase.slice(i, i + TAMANO_LOTE_CAJA);
    const detalles = await Promise.all(lote.map(cargarDetalleTurno));
    lote.forEach((turno, idx) => {
      const { resumen, movimientosRaw } = detalles[idx];
      const movimientos = movimientosRaw
        .map((m) => {
          const monto = Number(m.monto ?? 0);
          return {
            idMovimientoCaja: m.idMovimientoCaja,
            fecha: m.fecha ? new Date(m.fecha) : null,
            tipo: monto >= 0 ? 'Ingreso' : 'Egreso',
            monto,
            importe: Math.abs(monto),
            motivo: m.motivo ?? '',
            idTurnoCaja: turno.idTurnoCaja,
            idCaja: turno.idCaja,
            nombreCaja: turno.nombreCaja,
            responsable: turno.responsable,
          };
        })
        .sort((a, b) => (b.fecha?.getTime() ?? 0) - (a.fecha?.getTime() ?? 0));

      enriquecidos.push({
        ...turno,
        montoInicial: resumen.montoInicial ?? turno.montoInicial,
        ventasEfectivo: resumen.ventasEfectivo,
        ventasOtrosMedios: resumen.ventasOtrosMedios,
        totalVendido: resumen.totalVentas,
        cantidadVentas: resumen.cantidadVentas,
        ventasAnuladas: resumen.ventasAnuladas,
        otrosIngresos: resumen.otrosIngresos,
        otrosEgresos: resumen.otrosEgresos,
        movimientosNeto: resumen.movimientosNeto,
        esperadoEnCaja: turno.abierto ? resumen.esperadoEnCaja : turno.esperadoEnCaja,
        flujoNeto: resumen.totalVentas + resumen.otrosIngresos - resumen.otrosEgresos,
        ventasPorMetodo: resumen.ventasPorMetodo,
        movimientos,
      });
    });
  }

  return enriquecidos;
}
