import { useMemo, useRef, useState } from 'react';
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
  { idProducto: 'P0008', nombre: 'Parlante JBL GO4', precioVenta: 69.99, stock: 25, categoria: 'Audio', calidad: 'Gama Alta', estado: 'Disponible', imagen: '/img/productos/parlante-jbl-go4.webp' },
  { idProducto: 'P0031', nombre: 'Audífono T11 Movisum', precioVenta: 24.99, stock: 50, categoria: 'Audio', calidad: 'Gama Baja', estado: 'Disponible', imagen: '/img/productos/audifono-t11-movisum.webp' },
  { idProducto: 'P0012', nombre: 'Parlante JBL Charge5', precioVenta: 99.99, stock: 0, categoria: 'Audio', calidad: 'Gama Alta', estado: 'Agotado', imagen: '/img/productos/parlante-jbl-charge5.webp' },
  { idProducto: 'P0043', nombre: 'Audífono Enjoy P1 Movisum', precioVenta: 44.99, stock: 20, categoria: 'Audio', calidad: 'Gama Alta', estado: 'Disponible', imagen: '/img/productos/audifono-enjoy-p1-movisum.webp' },

  { idProducto: 'P0079', nombre: 'Cargador Samsung 45W TC', precioVenta: 24.99, stock: 50, categoria: 'Carga eléctrica', calidad: 'Gama Alta', estado: 'Disponible', imagen: '/img/productos/cargador-samsung-45w.webp' },
  { idProducto: 'P0061', nombre: 'Cargador 5V-2A Tronic', precioVenta: 9.99, stock: 100, categoria: 'Carga eléctrica', calidad: 'Gama Baja', estado: 'Disponible', imagen: '/img/productos/cargador-tronic-5v2a.webp' },
  { idProducto: 'P0080', nombre: 'Cargador Tranyoo 120W TC', precioVenta: 29.99, stock: 40, categoria: 'Carga eléctrica', calidad: 'Gama Alta', estado: 'Disponible', imagen: '/img/productos/cargador-tranyoo-120w.webp' },

  { idProducto: 'P0089', nombre: 'USB Kingston 32 GB', precioVenta: 15.99, stock: 80, categoria: 'Conectividad', calidad: 'Gama Media', estado: 'Disponible', imagen: '/img/productos/usb-kingston-32gb.webp' },
  { idProducto: 'P0100', nombre: 'Memoria USB Kingston 64 GB', precioVenta: 25.99, stock: 70, categoria: 'Conectividad', calidad: 'Gama Alta', estado: 'Disponible', imagen: '/img/productos/usb-kingston-64gb.webp' },
  { idProducto: 'P0092', nombre: 'USB SanDisk 16 GB', precioVenta: 13.99, stock: 90, categoria: 'Conectividad', calidad: 'Gama Media', estado: 'Disponible', imagen: '/img/productos/usb-sandisk-16gb.webp' },

  { idProducto: 'P0103', nombre: 'Cable auxiliar TSC0044 Romax', precioVenta: 9.99, stock: 100, categoria: 'Accesorios', calidad: 'Gama Baja', estado: 'Disponible', imagen: '/img/productos/cable-auxiliar-romax.webp' },
  { idProducto: 'P0110', nombre: 'Receptor bluetooth TAV0032', precioVenta: 15.99, stock: 200, categoria: 'Accesorios', calidad: 'Gama Media', estado: 'Disponible', imagen: '/img/productos/receptor-bluetooth-tav0032.webp' },
  { idProducto: 'P0112', nombre: 'Reloj digital BS-K2558 Bossney', precioVenta: 35.50, stock: 50, categoria: 'Accesorios', calidad: 'Gama Media', estado: 'Disponible', imagen: '/img/productos/reloj-digital-bossney.webp' },

  { idProducto: 'P0113', nombre: 'DVD player LD-D5213HD Lidimi', precioVenta: 60.00, stock: 30, categoria: 'Imagen y video', calidad: 'Gama Alta', estado: 'Disponible', imagen: '/img/productos/dvd-player-lidimi.webp' },

  // Ejemplo de producto deshabilitado: nunca aparece en la tienda pública.
  { idProducto: 'P0999', nombre: 'Producto descontinuado', precioVenta: 19.99, stock: 5, categoria: 'Accesorios', calidad: 'Gama Baja', estado: 'Deshabilitado' },
];

function formatearPrecio(precio) {
  return `S/ ${precio.toFixed(2)}`;
}

// Quita tildes/diacríticos para que la búsqueda encuentre "audifono" aunque
// el nombre real diga "Audífono" (y viceversa).
function normalizar(texto) {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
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

function TarjetaProducto({ producto, onAgregar, resaltada }) {
  const { idProducto, nombre, precioVenta, calidad, estado, imagen } = producto;
  const agotado = estado === 'Agotado';

  // Hover = "activa" la tarjeta (se agranda un poco) y, mientras el mouse
  // se mueve por encima, se inclina siguiendo el cursor (efecto tilt 3D,
  // tipo carta coleccionable). Al sacar el mouse, vuelve a su lugar.
  const [activa, setActiva] = useState(false);
  const [tilt, setTilt] = useState({ rotX: 0, rotY: 0 });

  function manejarEntrada() {
    setActiva(true);
  }

  function manejarMovimiento(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    setTilt({
      rotY: (px - 0.5) * 16,
      rotX: -(py - 0.5) * 16,
    });
  }

  function manejarSalida() {
    setActiva(false);
    setTilt({ rotX: 0, rotY: 0 });
  }

  return (
    <div
      id={`producto-${idProducto}`}
      className={`shop-card ${agotado ? 'shop-card--agotado' : ''} ${resaltada ? 'shop-card--resaltada' : ''} ${activa ? 'shop-card--activa' : ''}`}
      style={
        activa
          ? { transform: `perspective(700px) scale(1.07) rotateX(${tilt.rotX}deg) rotateY(${tilt.rotY}deg)` }
          : undefined
      }
      onMouseEnter={manejarEntrada}
      onMouseMove={manejarMovimiento}
      onMouseLeave={manejarSalida}
    >
      <div className="shop-card__image">
        {imagen ? (
          <img src={imagen} alt={nombre} loading="lazy" />
        ) : (
          <IconBox size={40} />
        )}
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

function SeccionProductos({ titulo, productos, onAgregar, idResaltado }) {
  return (
    <section className="shop-section">
      <div className="shop-section__header">
        <h2>{titulo}</h2>
        <IconChevronRight size={16} />
      </div>
      <div className="shop-grid">
        {productos.map((producto) => (
          <TarjetaProducto
            key={producto.idProducto}
            producto={producto}
            onAgregar={onAgregar}
            resaltada={producto.idProducto === idResaltado}
          />
        ))}
      </div>
    </section>
  );
}

function Tienda() {
  const [busqueda, setBusqueda] = useState('');
  const [categoriaActiva, setCategoriaActiva] = useState(null);
  const [idResaltado, setIdResaltado] = useState(null);
  const temporizadorResaltado = useRef(null);

  const destacados = PRODUCTOS.filter((p) => p.estado === 'Disponible').slice(0, 3);

  // Filtro en tiempo real: por texto (nombre, sin tildes) y por categoría
  // activa (si se hizo click en una de las píldoras). Ambos se combinan.
  const productosFiltrados = useMemo(() => {
    const termino = normalizar(busqueda);
    return PRODUCTOS.filter((producto) => {
      if (categoriaActiva && producto.categoria !== categoriaActiva) return false;
      if (termino && !normalizar(producto.nombre).includes(termino)) return false;
      return true;
    });
  }, [busqueda, categoriaActiva]);

  const secciones = agruparPorCategoria(productosFiltrados);
  const hayFiltroActivo = busqueda.trim() !== '' || categoriaActiva !== null;

  function manejarAgregar(producto) {
    agregarAlCarrito(producto);
  }

  function manejarClickCategoria(nombre) {
    // Click de nuevo sobre la misma categoría = la desactiva (toggle)
    setCategoriaActiva((actual) => (actual === nombre ? null : nombre));
    document.getElementById('shop-catalogo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function limpiarFiltros() {
    setBusqueda('');
    setCategoriaActiva(null);
  }

  // Va directo a la tarjeta de un producto: scroll hasta ella y un
  // resaltado momentáneo. La usan tanto el buscador (Enter / flechita)
  // como el click en una de las tarjetas destacadas de arriba.
  function irAlProducto(idProducto) {
    const elemento = document.getElementById(`producto-${idProducto}`);
    elemento?.scrollIntoView({ behavior: 'smooth', block: 'center' });

    setIdResaltado(idProducto);
    window.clearTimeout(temporizadorResaltado.current);
    temporizadorResaltado.current = window.setTimeout(() => setIdResaltado(null), 1600);
  }

  // Enter en el buscador (o click en la flechita) = ir directo al primer
  // resultado.
  function manejarBuscar(event) {
    event.preventDefault();
    const primerResultado = productosFiltrados[0];
    if (!primerResultado) return;
    irAlProducto(primerResultado.idProducto);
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
                <div
                  className={`shop__hero-card shop__hero-card--${indice}`}
                  key={producto.idProducto}
                  onClick={() => irAlProducto(producto.idProducto)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') irAlProducto(producto.idProducto);
                  }}
                >
                  <div className="shop-card__image" style={{ background: `${color}14` }}>
                    {producto.imagen ? (
                      <img src={producto.imagen} alt={producto.nombre} loading="lazy" />
                    ) : (
                      <Icono size={48} style={{ color }} />
                    )}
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

          <form className="shop__search" onSubmit={manejarBuscar}>
            <input
              type="text"
              placeholder="¿Qué estás buscando hoy?"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
            />
            <button type="submit" aria-label="Buscar">
              <IconArrowRight size={18} />
            </button>
          </form>

          <div className="shop__categorias">
            {CATEGORIAS.map(({ nombre, icono: Icono, color }) => {
              const activa = categoriaActiva === nombre;
              return (
                <button
                  type="button"
                  className={`shop__pill ${activa ? 'shop__pill--activa' : ''}`}
                  key={nombre}
                  onClick={() => manejarClickCategoria(nombre)}
                  aria-pressed={activa}
                >
                  <span
                    className="shop__pill-icono"
                    style={activa ? { background: color, color: '#fff' } : { color }}
                  >
                    <Icono size={16} />
                  </span>
                  {nombre}
                </button>
              );
            })}
          </div>
        </section>

        <div id="shop-catalogo">
          {hayFiltroActivo && (
            <div className="shop__filtro-info">
              <span>
                {productosFiltrados.length === 0
                  ? 'No encontramos productos con ese filtro.'
                  : `${productosFiltrados.length} producto${productosFiltrados.length === 1 ? '' : 's'} encontrado${productosFiltrados.length === 1 ? '' : 's'}`}
                {categoriaActiva && <> en <strong>{categoriaActiva}</strong></>}
                {busqueda.trim() && <> para "<strong>{busqueda.trim()}</strong>"</>}
              </span>
              <button type="button" className="shop__filtro-limpiar" onClick={limpiarFiltros}>
                Limpiar filtro
              </button>
            </div>
          )}

          {secciones.map(({ categoria, productos }) => (
            <SeccionProductos
              key={categoria}
              titulo={categoria}
              productos={productos}
              onAgregar={manejarAgregar}
              idResaltado={idResaltado}
            />
          ))}

          {hayFiltroActivo && secciones.length === 0 && (
            <div className="shop__vacio">
              <IconBox size={32} />
              <p>No hay productos que coincidan con tu búsqueda.</p>
            </div>
          )}
        </div>
      </main>

      <a
        href="https://wa.me/51917855715?text=Hola%2C%20quiero%20m%C3%A1s%20informaci%C3%B3n"
        className="shop__whatsapp"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Escríbenos por WhatsApp"
        title="Escríbenos por WhatsApp"
      >
        <img src="/img/whatsapp.webp" alt="WhatsApp" />
      </a>
    </div>
  );
}

export default Tienda;
