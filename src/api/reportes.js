import api from './axios.js';
import { listarProductosAdmin } from './productos.js';
import { adaptarVenta } from './ventas.js';

// El backend no tiene endpoints de reportes: se arman en el front con las
// ventas (con su detalle) y el catálogo de productos.
export async function obtenerDatosReporte() {
  const [{ data: ventas }, productos] = await Promise.all([api.get('/ventas'), listarProductosAdmin()]);
  return {
    productos,
    // Las ventas anuladas no cuentan en los reportes
    ventas: ventas
      .map((v) => adaptarVenta(v))
      .filter((venta) => !venta.anulada)
      .map((venta) => ({ fecha: new Date(venta.fecha), total: venta.total, detalles: venta.detalles })),
  };
}
