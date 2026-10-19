import api from './axios.js';
import { listarProductosAdmin } from './productos.js';

// Categorías de producto (GET /api/categoria-productos/mostrar y
// POST /api/categoria-productos/registrar). El backend aún no tiene
// editar ni eliminar. La cantidad de productos se calcula aquí contando
// los productos de cada categoría.
export async function listarCategoriasAdmin() {
  const [{ data: categorias }, productos] = await Promise.all([
    api.get('/categoria-productos/mostrar'),
    listarProductosAdmin(),
  ]);
  return categorias.map((c) => ({
    id: c.idCategoriaProducto,
    nombre: c.categoriaProducto,
    productos: productos.filter((p) => p.idCategoria === String(c.idCategoriaProducto)).length,
  }));
}

export async function crearCategoria(formulario) {
  await api.post('/categoria-productos/registrar', {
    categoriaProducto: formulario.nombre.trim(),
  });
}
