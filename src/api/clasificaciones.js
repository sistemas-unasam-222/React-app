import api from './axios.js';
import { listarProductosAdmin } from './productos.js';

// Estados y calidades de producto. El backend solo tiene GET
// (/api/estado-producto y /api/calidad-producto): no se pueden crear,
// editar ni eliminar desde el front. La cantidad de productos de cada uno
// se calcula contando los productos.
export async function listarEstadosAdmin() {
  const [{ data }, productos] = await Promise.all([api.get('/estado-producto'), listarProductosAdmin()]);
  return data.map((e) => ({
    id: e.idEstadoProducto,
    estado: e.estadoProducto,
    productos: productos.filter((p) => p.idEstado === String(e.idEstadoProducto)).length,
  }));
}

export async function listarCalidadesAdmin() {
  const [{ data }, productos] = await Promise.all([api.get('/calidad-producto'), listarProductosAdmin()]);
  return data.map((c) => ({
    id: c.idCalidadProducto,
    // El backend lo devuelve como "CalidadProducto" (con mayúscula inicial)
    descripcion: c.calidadProducto ?? c.CalidadProducto,
    productos: productos.filter((p) => p.idCalidad === String(c.idCalidadProducto)).length,
  }));
}
