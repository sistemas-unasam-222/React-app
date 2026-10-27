import api from './axios.js';
import { imagenOptimizada } from '../utils/imagenes.js';

// Fotos de los productos: el dueño las sube desde Productos (columna Foto)
// y quedan en Cloudinary; el backend envía el enlace en `imagen`.
//
// Respaldo local (solo si el producto aún no tiene foto en el backend):
// código del producto → ruta dentro de public/img/productos/.
//
// Fotos disponibles: parlante-jbl-go4, audifono-t11-movisum,
// parlante-jbl-charge5, audifono-enjoy-p1-movisum, cargador-samsung-45w,
// cargador-tronic-5v2a, cargador-tranyoo-120w, usb-kingston-32gb,
// usb-kingston-64gb, usb-sandisk-16gb, cable-auxiliar-romax,
// receptor-bluetooth-tav0032, reloj-digital-bossney, dvd-player-lidimi
// (todas .webp).
export const IMAGENES_POR_PRODUCTO = {
  // 'P0000001': '/img/productos/parlante-jbl-go4.webp',
};

// Convierte un producto del catálogo público (GET /api/tienda/productos →
// ProductoTiendaDTO, sin precio de compra) a la forma que usa la tienda y
// el carrito.
function adaptarProducto(dto) {
  const stock = dto.stockActual ?? 0;
  let estado = dto.estadoProducto ?? 'Disponible';
  // Si no queda stock, se muestra como agotado aunque el estado diga otra cosa
  if (estado === 'Disponible' && stock <= 0) estado = 'Agotado';

  return {
    idProducto: dto.idproducto,
    nombre: dto.nombreProducto,
    precioVenta: Number(dto.precioVenta ?? 0),
    stock,
    categoria: dto.categoriaProducto ?? 'Otros',
    calidad: dto.calidadProducto,
    estado,
    // 400 px alcanza para las tarjetas de la tienda (también en pantallas retina)
    imagen: imagenOptimizada(dto.imagen, 400) || IMAGENES_POR_PRODUCTO[dto.idproducto],
  };
}

// Tienda pública: endpoint sin sesión. /api/productos (con precio de
// compra) queda solo para el panel interno.
export async function obtenerProductos() {
  const { data } = await api.get('/tienda/productos');
  return data.map(adaptarProducto);
}

// ---- Dashboard (gestión de productos) ----
// Fila de la tabla del dashboard. Los ids de categoría/estado/calidad se
// guardan como texto porque así los maneja un <select>.
function adaptarFilaAdmin(dto) {
  return {
    id: dto.idproducto,
    idproducto: dto.idproducto,
    nombre: dto.nombreProducto,
    imagen: dto.imagen,
    precioCompra: Number(dto.precioCompra ?? 0),
    precioVenta: Number(dto.precioVenta ?? 0),
    stock: dto.stockActual ?? 0,
    stockMinimo: dto.stockMinimo ?? 0,
    categoria: dto.categoriaProducto,
    idCategoria: dto.idCategoriaProducto != null ? String(dto.idCategoriaProducto) : '',
    estado: dto.estadoProducto,
    idEstado: dto.idEstadoProducto != null ? String(dto.idEstadoProducto) : '',
    calidad: dto.calidadProducto,
    idCalidad: dto.idCalidadProducto != null ? String(dto.idCalidadProducto) : '',
    necesitaReposicion: Boolean(dto.necesitaReposicion),
  };
}

export async function listarProductosAdmin() {
  const { data } = await api.get('/productos');
  return data.map(adaptarFilaAdmin);
}

// Formulario del dashboard → ProductosRequestDTO (POST /api/productos)
export async function crearProducto(formulario) {
  await api.post('/productos', {
    idproducto: formulario.idproducto.trim().toUpperCase(),
    nombreProducto: formulario.nombre.trim(),
    precioCompra: Number(formulario.precioCompra),
    precioVenta: Number(formulario.precioVenta),
    stockMinimo: Number(formulario.stockMinimo || 0),
    stockActual: Number(formulario.stock || 0),
    idCategoriaProducto: Number(formulario.idCategoria),
    idEstadoProducto: Number(formulario.idEstado),
    idCalidadProducto: Number(formulario.idCalidad),
  });
}

// Formulario del dashboard → ProductosUpdateRequestDTO (PATCH /api/productos/{id}).
// El backend no permite cambiar el código ni el stock desde aquí: el stock
// se mueve con las compras y las ventas.
export async function actualizarProducto(id, formulario) {
  await api.patch(`/productos/${encodeURIComponent(id)}`, {
    nombreProducto: formulario.nombre.trim(),
    precioCompra: Number(formulario.precioCompra),
    precioVenta: Number(formulario.precioVenta),
    stockMinimo: Number(formulario.stockMinimo || 0),
    idCategoriaProducto: Number(formulario.idCategoria),
    idEstadoProducto: Number(formulario.idEstado),
    idCalidadProducto: Number(formulario.idCalidad),
  });
}

// Sube o reemplaza la foto (POST /api/productos/{id}/imagen, solo el dueño).
// Devuelve el producto actualizado, con el enlace nuevo en `imagen`.
export async function subirImagenProducto(id, archivo) {
  const datos = new FormData();
  datos.append('archivo', archivo);
  const { data } = await api.post(`/productos/${encodeURIComponent(id)}/imagen`, datos);
  return data;
}

// ---- Personal que vende (cajero y vendedor) ----
// GET /api/productos/catalogo-venta: sin precio de compra ni stock mínimo.
// Misma forma que listarProductosAdmin en los campos que usa el punto de venta.
export async function listarProductosParaVenta() {
  const { data } = await api.get('/productos/catalogo-venta');
  return data.map((dto) => ({
    id: dto.idproducto,
    idproducto: dto.idproducto,
    nombre: dto.nombreProducto,
    imagen: dto.imagen,
    precioVenta: Number(dto.precioVenta ?? 0),
    stock: dto.stockActual ?? 0,
    categoria: dto.categoriaProducto,
    calidad: dto.calidadProducto,
    estado: dto.estadoProducto,
    necesitaReposicion: Boolean(dto.necesitaReposicion),
  }));
}
