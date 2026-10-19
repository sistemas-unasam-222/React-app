import api from './axios.js';
import { listarClientes } from './clientes.js';

// Ventas (GET/POST /api/ventas). El backend toma el precio de cada producto
// de la base de datos, descuenta el stock y calcula subtotal/IGV/vuelto: los
// precios de venta YA incluyen IGV (subtotal = total / 1.18).
function adaptarVenta(dto, nombresClientes) {
  return {
    codigo: dto.idVenta,
    fecha: dto.fecha,
    // El backend devuelve el id del cliente en este campo: se cambia por su nombre
    cliente: nombresClientes.get(String(dto.cliente)) ?? dto.cliente,
    comprobante: dto.comprobante,
    metodoPago: dto.metodoPago,
    items: (dto.detalles ?? []).length,
    total: Number(dto.total ?? 0),
  };
}

export async function listarVentas() {
  const [{ data }, clientes] = await Promise.all([api.get('/ventas'), listarClientes().catch(() => [])]);
  const nombresClientes = new Map(
    clientes.map((c) => [String(c.id), [c.nombres, c.apellidoPa, c.apellidoMa].filter(Boolean).join(' ')])
  );
  return data.map((v) => adaptarVenta(v, nombresClientes)).sort((a, b) => b.codigo - a.codigo);
}

// Turno de caja abierto (sin fecha de cierre). Hace falta uno para vender.
export async function obtenerTurnoAbierto() {
  const { data } = await api.get('/turnos-caja');
  const abiertos = data.filter((t) => !t.cierre);
  if (abiertos.length === 0) return null;
  return abiertos.reduce((a, b) => (b.idTurnoCaja > a.idTurnoCaja ? b : a));
}

// carrito: [{ idProducto, cantidad }]
export async function registrarVenta({ idTurnoCaja, idCliente, idTipoComprobante, idMetodoPago, montoRecibido, carrito }) {
  const { data } = await api.post('/ventas', {
    idTurnoCaja,
    idCliente: Number(idCliente),
    idTipoComprobante: Number(idTipoComprobante),
    idMetodoPago: Number(idMetodoPago),
    montoRecibido: Number(montoRecibido),
    detalles: carrito.map((i) => ({ idProducto: i.idProducto, cantidad: i.cantidad })),
  });
  return { vuelto: Number(data.vuelto ?? 0), total: Number(data.total ?? 0) };
}
