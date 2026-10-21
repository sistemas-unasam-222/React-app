import api from './axios.js';

// Kardex (historial de stock) y ajustes manuales de inventario. Solo dueño.
// Tipos de movimiento: INICIAL, VENTA, COMPRA, ANULACION_VENTA, AJUSTE, MERMA.

export async function kardexDeProducto(idProducto) {
  const { data } = await api.get(`/inventario/kardex/${encodeURIComponent(idProducto)}`);
  return data.map((m) => ({
    id: m.idMovimiento,
    fecha: m.fecha,
    tipo: m.tipo,
    cantidad: m.cantidad,
    stockResultante: m.stockResultante,
    referencia: m.referencia ?? '',
    motivo: m.motivo ?? '',
    usuario: m.usuario ?? '',
  }));
}

// tipo: AJUSTE (cantidad + o -) o MERMA (siempre resta)
export async function registrarAjuste({ idProducto, tipo, cantidad, motivo }) {
  await api.post('/inventario/ajustes', {
    idProducto,
    tipo,
    cantidad: Number(cantidad),
    motivo: motivo.trim(),
  });
}
