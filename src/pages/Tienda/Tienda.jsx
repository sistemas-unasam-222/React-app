import { useEffect, useMemo, useRef, useState } from 'react';
import {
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
import { obtenerProductos } from '../../api/productos.js';
import { coincideBusqueda } from '../../utils/busqueda.js';
import './Tienda.css';

// Tienda pública (catálogo estilo "Shop" de Shopify, adaptado a artefactos
// eléctricos y en español). Los productos vienen del backend
// (GET /api/productos, ver src/api/productos.js).

// Ícono y color de cada categoría conocida. Si el backend trae una
// categoría que no está aquí, se muestra con el ícono/color genérico.
const ESTILO_CATEGORIAS = {
  Audio: { icono: IconParlante, color: '#5433eb' },
  Accesorios: { icono: IconBox, color: '#9333ea' },
  'Carga eléctrica': { icono: IconCargador, color: '#e8663c' },
  Conectividad: { icono: IconCable, color: '#3b82c4' },
  'Imagen y video': { icono: IconCamara, color: '#1c9c6e' },
};
const ESTILO_GENERICO = { icono: IconBox, color: '#64748b' };

function estiloCategoria(nombre) {
  return ESTILO_CATEGORIAS[nombre] ?? ESTILO_GENERICO;
}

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
// respetando el orden de la lista de categorías recibida.
function agruparPorCategoria(productos, categorias) {
  const visibles = productos.filter((producto) => producto.estado !== 'Deshabilitado');
  return categorias.map(({ nombre }) => ({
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

  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  function cargarProductos() {
    setCargando(true);
    setError(null);
    obtenerProductos()
      .then(setProductos)
      .catch(() => setError('No se pudo cargar el catálogo. Revisa que el servidor esté encendido.'))
      .finally(() => setCargando(false));
  }

  useEffect(() => {
    cargarProductos();
  }, []);

  // Categorías que realmente tienen productos visibles, en orden alfabético
  const categorias = useMemo(() => {
    const nombres = new Set(
      productos.filter((p) => p.estado !== 'Deshabilitado').map((p) => p.categoria)
    );
    return [...nombres]
      .sort((a, b) => a.localeCompare(b, 'es'))
      .map((nombre) => ({ nombre, ...estiloCategoria(nombre) }));
  }, [productos]);

  const destacados = productos.filter((p) => p.estado === 'Disponible').slice(0, 3);

  // Filtro en tiempo real: por texto (nombre, sin tildes) y por categoría
  // activa (si se hizo click en una de las píldoras). Ambos se combinan.
  const productosFiltrados = useMemo(() => {
    const termino = normalizar(busqueda);
    return productos.filter((producto) => {
      if (categoriaActiva && producto.categoria !== categoriaActiva) return false;
      // Sin tildes, por palabras en cualquier orden y aceptando plurales
      if (termino && !coincideBusqueda(producto.nombre, busqueda)) return false;
      return true;
    });
  }, [productos, busqueda, categoriaActiva]);

  const secciones = agruparPorCategoria(productosFiltrados, categorias);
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

      <main className={`shop__main ${hayFiltroActivo ? 'shop__main--buscando' : ''}`}>
        <section className="shop__hero">
          {/* Mientras hay búsqueda o categoría activa, las tarjetas flotantes y
              el título se pliegan para que el buscador suba y los resultados
              se vean sin tener que bajar. Al limpiar el filtro, vuelven. */}
          <div className="shop__hero-intro" aria-hidden={hayFiltroActivo}>
            <div className="shop__hero-intro-contenido">
          <div className="shop__hero-cards">
            {destacados.map((producto, indice) => {
              const { icono: Icono, color } = estiloCategoria(producto.categoria);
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
            </div>
          </div>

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
            {categorias.map(({ nombre, icono: Icono, color }) => {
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
          {cargando && <p className="shop__estado">Cargando productos…</p>}

          {error && (
            <div className="shop__estado shop__estado--error">
              <p>{error}</p>
              <button type="button" className="shop__filtro-limpiar" onClick={cargarProductos}>
                Reintentar
              </button>
            </div>
          )}

          {!cargando && !error && productos.length === 0 && (
            <p className="shop__estado">Todavía no hay productos en el catálogo.</p>
          )}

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
