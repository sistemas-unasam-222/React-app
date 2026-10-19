import api from './axios.js';
import { listarProductosAdmin } from './productos.js';

// El backend no tiene endpoints de reportes: se arman en el front con las
// ventas (con su detalle) y el catálogo de productos.
export async function obtenerDatosReporte() {
  const [{ data: ventas }, productos] = await Promise.all([api.get('/ventas'), listarProductosAdmin()]);
  return {
    productos,
    ventas: ventas.map((v) => ({
      fecha: new Date(v.fecha),
      total: Number(v.total ?? 0),
      detalles: (v.detalles ?? []).map((d) => ({
        idProducto: d.idproducto,
        cantidad: Number(d.cantidad ?? 0),
        total: Number(d.total ?? 0),
      })),
    })),
  };
}
