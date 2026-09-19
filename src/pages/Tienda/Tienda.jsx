import { Link } from 'react-router-dom';
import {
  IconUserCircle,
  IconArrowRight,
  IconChevronRight,
  IconCargador,
  IconParlante,
  IconAudifonos,
  IconCable,
  IconCamara,
  IconBox,
  IconPlus,
} from '../../components/icons/icons.jsx';
import ShopRail from '../../components/ShopRail/ShopRail.jsx';
import { agregarAlCarrito } from '../../utils/carrito.js';
import './Tienda.css';

// Tienda pública (catálogo estilo "Shop" de Shopify, adaptado a artefactos
// eléctricos y en español). Todo es visual/estático por ahora — los
// productos de abajo son de ejemplo y los íconos son un marcador de
// posición en vez de fotos reales.
//
// IMPORTANTE: la "forma" de cada producto (idProducto, nombre, precioVenta,
// stock, categoria, calidad, estado) está pensada para calzar directo con
// lo que devolverá el backend real (tabla `productos`, con `categorias`,
// `calidad_productos` y `estado_producto` ya resueltos a texto). Cuando se
// conecte el endpoint, solo hay que reemplazar el array PRODUCTOS por la
// respuesta de `GET /api/productos` — el resto de la página no cambia.
// Las 5 categorías de abajo son las reales de la base de datos, no
// inventadas.

const CATEGORIAS = [
  { nombre: 'Audio', icono: IconParlante, color: '#5433eb' },
  { nombre: 'Accesorios', icono: IconBox, color: '#9333ea' },
  { nombre: 'Carga eléctrica', icono: IconCargador, color: '#e8663c' },
  { nombre: 'Conectividad', icono: IconCable, color: '#3b82c4' },
  { nombre: 'Imagen y video', icono: IconCamara, color: '#1c9c6e' },
];

const ICONO_POR_CATEGORIA = Object.fromEntries(
  CATEGORIAS.map(({ nombre, icono, color }) => [nombre, { icono, color }])
);

// Datos de ejemplo con nombres reales del catálogo de MS Cristian, con la
// misma forma que tendrá la respuesta del backend. `estado` puede ser
// 'Disponible', 'Agotado' o 'Deshabilitado' — los deshabilitados nunca se
// muestran en la tienda pública (se filtran más abajo).
const PRODUCTOS = [
  { idProducto: 'P0008', nombre: 'Parlante JBL GO4', precioVenta: 69.99, stock: 25, categoria: 'Audio', calidad: 'Gama Alta', estado: 'Disponible' },
  { idProducto: 'P0031', nombre: 'Audífono T11 Movisum', precioVenta: 24.99, stock: 50, categoria: 'Audio', calidad: 'Gama Baja', estado: 'Disponible' },
  { idProducto: 'P0012', nombre: 'Parlante JBL Charge5', precioVenta: 99.99, stock: 0, categoria: 'Audio', calidad: 'Gama Alta', estado: 'Agotado' },
  { idProducto: 'P0043', nombre: 'Audífono Enjoy P1 Movisum', precioVenta: 44.99, stock: 20, categoria: 'Audio', calidad: 'Gama Alta', estado: 'Disponible' },

  { idProducto: 'P0079', nombre: 'Cargador Samsung 45W TC', precioVenta: 24.99, stock: 50, categoria: 'Carga eléctrica', calidad: 'Gama Alta', estado: 'Disponible' },
  { idProducto: 'P0061', nombre: 'Cargador 5V-2A Tronic', precioVenta: 9.99, stock: 100, categoria: 'Carga eléctrica', calidad: 'Gama Baja', estado: 'Disponible' },
  { idProducto: 'P0080', nombre: 'Cargador Tranyoo 120W TC', precioVenta: 29.99, stock: 40, categoria: 'Carga eléctrica', calidad: 'Gama Alta', estado: 'Disponible' },

  { idProducto: 'P0089', nombre: 'USB Kingston 32 GB', precioVenta: 15.99, stock: 80, categoria: 'Conectividad', calidad: 'Gama Media', estado: 'Disponible' },
  { idProducto: 'P0100', nombre: 'Memoria USB Kingston 64 GB', precioVenta: 25.99, stock: 70, categoria: 'Conectividad', calidad: 'Gama Alta', estado: 'Disponible' },
  { idProducto: 'P0092', nombre: 'USB SanDisk 16 GB', precioVenta: 13.99, stock: 90, categoria: 'Conectividad', calidad: 'Gama Media', estado: 'Disponible' },

  { idProducto: 'P0103', nombre: 'Cable auxiliar TSC0044 Romax', precioVenta: 9.99, stock: 100, categoria: 'Accesorios', calidad: 'Gama Baja', estado: 'Disponible' },
  { idProducto: 'P0110', nombre: 'Receptor bluetooth TAV0032', precioVenta: 15.99, stock: 200, categoria: 'Accesorios', calidad: 'Gama Media', estado: 'Disponible' },
  { idProducto: 'P0112', nombre: 'Reloj digital BS-K2558 Bossney', precioVenta: 35.50, stock: 50, categoria: 'Accesorios', calidad: 'Gama Media', estado: 'Disponible' },

  { idProducto: 'P0113', nombre: 'DVD player LD-D5213HD Lidimi', precioVenta: 60.00, stock: 30, categoria: 'Imagen y video', calidad: 'Gama Alta', estado: 'Disponible' },

  // Ejemplo de producto deshabilitado: nunca aparece en la tienda pública.
  { idProducto: 'P0999', nombre: 'Producto descontinuado', precioVenta: 19.99, stock: 5, categoria: 'Accesorios', calidad: 'Gama Baja', estado: 'Deshabilitado' },
];

function formatearPrecio(precio) {
  return `S/ ${precio.toFixed(2)}`;
}

// Agrupa los productos visibles (no deshabilitados) por categoría,
// respetando el orden de CATEGORIAS.
function agruparPorCategoria(productos) {
  const visibles = productos.filter((producto) => producto.estado !== 'Deshabilitado');
  return CATEGORIAS.map(({ nombre }) => ({
    categoria: nombre,
    productos: visibles.filter((producto) => producto.categoria === nombre),
  })).filter((grupo) => grupo.productos.length > 0);
}

function TarjetaProducto({ producto, onAgregar }) {
  const { nombre, precioVenta, calidad, estado } = producto;
  const agotado = estado === 'Agotado';
  return (
    <div className={`shop-card ${agotado ? 'shop-card--agotado' : ''}`}>
      <div className="shop-card__image">
        <IconBox size={40} />
        {agotado && <span className="shop-card__badge">Agotado</span>}
        {!agotado && (
          <button
            type="button"
            className="shop-card__agregar"
            title="Agregar al carrito"
            onClick={() => onAgregar(producto)}
          >
            <IconPlus size={16} />
          </button>
        )}
      </div>
      <p className="shop-card__nombre">{nombre}</p>
      <div className="shop-card__pie">
        <span className="shop-card__precio">{formatearPrecio(precioVenta)}</span>
        {calidad && <span className="shop-card__calidad">{calidad}</span>}
      </div>
    </div>
  );
}

function SeccionProductos({ titulo, productos, onAgregar }) {
  return (
    <section className="shop-section">
      <div className="shop-section__header">
        <h2>{titulo}</h2>
        <IconChevronRight size={16} />
      </div>
      <div className="shop-grid">
        {productos.map((producto) => (
          <TarjetaProducto key={producto.idProducto} producto={producto} onAgregar={onAgregar} />
        ))}
      </div>
    </section>
  );
}

function Tienda() {
  const secciones = agruparPorCategoria(PRODUCTOS);
  const destacados = PRODUCTOS.filter((p) => p.estado === 'Disponible').slice(0, 3);

  function manejarAgregar(producto) {
    agregarAlCarrito(producto);
  }

  return (
    <div className="shop">
      <ShopRail />

      <main className="shop__main">
        <div className="shop__topbar">
          <Link to="/login" className="shop__login-btn">
            <IconUserCircle size={16} />
            Iniciar sesión
          </Link>
        </div>

        <section className="shop__hero">
          <div className="shop__hero-cards">
            {destacados.map((producto, indice) => {
              const { icono: Icono, color } = ICONO_POR_CATEGORIA[producto.categoria];
              return (
                <div className={`shop__hero-card shop__hero-card--${indice}`} key={producto.idProducto}>
                  <div className="shop-card__image" style={{ background: `${color}14` }}>
                    <Icono size={48} style={{ color }} />
                  </div>
                  <p className="shop-card__nombre">{producto.nombre}</p>
                  <p className="shop-card__precio">{formatearPrecio(producto.precioVenta)}</p>
                </div>
              );
            })}
          </div>

          <h1 className="shop__wordmark">
            MS Cristian<span>.</span>
          </h1>

          <form className="shop__search" onSubmit={(event) => event.preventDefault()}>
            <input type="text" placeholder="¿Qué estás buscando hoy?" />
            <button type="submit" aria-label="Buscar">
              <IconArrowRight size={18} />
            </button>
          </form>

          <div className="shop__categorias">
            {CATEGORIAS.map(({ nombre, icono: Icono, color }) => (
              <button type="button" className="shop__pill" key={nombre}>
                <span className="shop__pill-icono" style={{ color }}>
                  <Icono size={16} />
                </span>
                {nombre}
              </button>
            ))}
          </div>
        </section>

        {secciones.map(({ categoria, productos }) => (
          <SeccionProductos
            key={categoria}
            titulo={categoria}
            productos={productos}
            onAgregar={manejarAgregar}
          />
        ))}
      </main>
    </div>
  );
}

export default Tienda;
