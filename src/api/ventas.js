import api from './axios.js';
import { listarClientes } from './clientes.js';

// Ventas (GET/POST /api/ventas). El backend toma el precio de cada producto
// de la base de datos, descuenta el stock y calcula subtotal/IGV/vuelto: los
// precios de venta YA incluyen IGV (subtotal = total / 1.18). Cada venta lleva
// una serie de comprobante (B001, F001...) y el backend genera su número.

// Normaliza una venta de GET /api/ventas. Acepta la forma nueva (comprobante,
// cliente y resumenPago anidados) y la anterior (campos planos), para que el
// front siga funcionando mientras el backend se actualiza.
export function adaptarVenta(dto, nombresClientes = new Map()) {
  const pago = dto.resumenPago ?? dto;
  const comprobante = typeof dto.comprobante === 'object' && dto.comprobante !== null ? dto.comprobante : null;
  const cliente =
    typeof dto.cliente === 'object' && dto.cliente !== null
      ? dto.cliente.nombreCompleto
      : nombresClientes.get(String(dto.cliente)) ?? dto.cliente;
  return {
    codigo: dto.idVenta,
    fecha: dto.fecha,
    idTurnoCaja: dto.idTurnoCaja ?? null,
    cliente,
    comprobante: comprobante
      ? comprobante.comprobanteFormateado || comprobante.tipoComprobante
      : dto.comprobante,
    tipoComprobante: comprobante ? comprobante.tipoComprobante : dto.comprobante,
    metodoPago: pago.metodoPago,
    items: (dto.detalles ?? []).length,
    total: Number(pago.total ?? 0),
    // EMITIDA o ANULADA (las ventas no se borran, se anulan)
    estado: dto.estado ?? 'EMITIDA',
    idUsuario: dto.idUsuario ?? null, // quién registró la venta
    anulada: dto.estado === 'ANULADA',
    anulacion: dto.anulacion ?? null,
    detalles: (dto.detalles ?? []).map((d) => ({
      idProducto: d.idProducto ?? d.idproducto,
      cantidad: Number(d.cantidad ?? 0),
      total: Number(d.total ?? 0),
    })),
  };
}

export async function listarVentas() {
  const { data } = await api.get('/ventas');
  // Respuesta antigua: el cliente venía como id, se cambia por su nombre
  const necesitaNombres = data.some((v) => typeof v.cliente !== 'object');
  const clientes = necesitaNombres ? await listarClientes().catch(() => []) : [];
  const nombresClientes = new Map(
    clientes.map((c) => [String(c.id), [c.nombres, c.apellidoPa, c.apellidoMa].filter(Boolean).join(' ')])
  );
  return data.map((v) => adaptarVenta(v, nombresClientes)).sort((a, b) => b.codigo - a.codigo);
}

// Turno de caja abierto DEL USUARIO que inició sesión (cada uno trabaja en
// su propia caja). null si no tiene ninguno abierto. Hace falta para vender.
export async function obtenerTurnoAbierto() {
  const { data, status } = await api.get('/turnos-caja/mio');
  return status === 204 || !data ? null : data;
}

// carrito: [{ idProducto, cantidad }]. `numero` es opcional: si no se envía,
// el backend usa el siguiente correlativo de la serie.
export async function registrarVenta({ idSerie, numero, idTurnoCaja, idCliente, idMetodoPago, montoRecibido, carrito }) {
  const { data } = await api.post('/ventas', {
    idSerie: Number(idSerie),
    ...(numero ? { numero: String(numero).trim() } : {}),
    idTurnoCaja,
    idCliente: Number(idCliente),
    idMetodoPago: Number(idMetodoPago),
    montoRecibido: Number(montoRecibido),
    detalles: carrito.map((i) => ({ idProducto: i.idProducto, cantidad: i.cantidad })),
  });
  const pago = data.resumenPago ?? data;
  return {
    idVenta: data.idVenta,
    vuelto: Number(pago.vuelto ?? 0),
    total: Number(pago.total ?? 0),
    comprobante: data.comprobante?.comprobanteFormateado ?? '',
  };
}

// Venta completa tal como la devuelve el backend (para imprimir el ticket)
export async function obtenerVentaCompleta(idVenta) {
  const { data } = await api.get(`/ventas/${idVenta}`);
  return data;
}

// Anula la venta: el backend devuelve el stock, la saca del arqueo y la
// deja en el kardex. Cajero (con el turno abierto) o dueño; motivo obligatorio.
export async function anularVenta(idVenta, motivo) {
  const { data } = await api.post(`/ventas/${idVenta}/anular`, { motivo: motivo.trim() });
  return adaptarVenta(data);
}
