import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { RUTAS } from '../../rutas.js';
import {
  IconArrowRight,
  IconChevronRight,
  IconCargador,
  IconParlante,
  IconCable,
  IconCamara,
  IconBox,
  IconPlus,
  IconCart,
  IconSearch,
} from '../../components/icons/icons.jsx';
import ShopRail from '../../components/ShopRail/ShopRail.jsx';
import { agregarAlCarrito, contarItems, leerCarrito, NUMERO_WHATSAPP } from '../../utils/carrito.js';
import { obtenerProductos } from '../../api/productos.js';
import { coincideBusqueda } from '../../utils/busqueda.js';
import './Tienda.css';

// Tienda pública. Organización inspirada en Amazon (barra fija con buscador,
// categorías a un clic, muchos productos en la primera pantalla) con el
// estilo propio de la tienda (tarjetas redondeadas, violeta, íconos).
// Los productos vienen del catálogo público (GET /api/tienda/productos).

// Ícono y color de cada categoría conocida. Si el backend trae una
// categoría que no está aquí, se muestra con el ícono/color genérico.
const ESTILO_CATEGORIAS = {
  Audio: { icono: IconParlante, color: '#5433eb' },
  // Rosado y no violeta: así su franja no se confunde con la de Audio
  Accesorios: { icono: IconBox, color: '#db2777' },
  'Carga eléctrica': { icono: IconCargador, color: '#e8663c' },
  Conectividad: { icono: IconCable, color: '#3b82c4' },
  'Imagen y video': { icono: IconCamara, color: '#1c9c6e' },
};
const ESTILO_GENERICO = { icono: IconBox, color: '#64748b' };

// Cuántos productos se muestran por categoría antes de "Ver todo"
const POR_SECCION = 12;
const MAX_SUGERENCIAS = 6;
// Con este stock o menos se avisa "Últimas unidades"
const POCAS_UNIDADES = 3;

function estiloCategoria(nombre) {
  return ESTILO_CATEGORIAS[nombre] ?? ESTILO_GENERICO;
}

function formatearPrecio(precio) {
  return `S/ ${precio.toFixed(2)}`;
}

// El backend ya no envía productos deshabilitados (el estado en la base
// incluso está escrito "Dehabilitado"); esto queda como respaldo.
// Agrupa los productos visibles (no deshabilitados) por categoría,
// respetando el orden de la lista de categorías recibida.
function agruparPorCategoria(productos, categorias) {
  const visibles = productos.filter((producto) => producto.estado !== 'Deshabilitado');
  return categorias
    .map(({ nombre }) => ({
      categoria: nombre,
      productos: visibles.filter((producto) => producto.categoria === nombre),
    }))
    .filter((grupo) => grupo.productos.length > 0);
}

// Imagen del producto o, si no tiene, el ícono de su categoría
function ImagenProducto({ producto, tamano = 40 }) {
  const { icono: Icono, color } = estiloCategoria(producto.categoria);
  return producto.imagen ? (
    <img src={producto.imagen} alt={producto.nombre} loading="lazy" />
  ) : (
    <Icono size={tamano} style={{ color }} />
  );
}

function TarjetaProducto({ producto, onAgregar, resaltada }) {
  const { idProducto, nombre, precioVenta, calidad, estado, stock } = producto;
  const agotado = estado === 'Agotado' || stock <= 0;
  const pocas = !agotado && stock <= POCAS_UNIDADES;
  const { color } = estiloCategoria(producto.categoria);

  // Hover = "activa" la tarjeta (se agranda un poco) y, mientras el mouse
  // se mueve por encima, se inclina siguiendo el cursor (efecto tilt 3D,
  // tipo carta coleccionable). Al sacar el mouse, vuelve a su lugar.
  const [activa, setActiva] = useState(false);
  const [tilt, setTilt] = useState({ rotX: 0, rotY: 0 });

  function manejarMovimiento(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    setTilt({ rotY: (px - 0.5) * 12, rotX: -(py - 0.5) * 12 });
  }

  return (
    <div
      id={`producto-${idProducto}`}
      className={`shop-card ${agotado ? 'shop-card--agotado' : ''} ${resaltada ? 'shop-card--resaltada' : ''} ${activa ? 'shop-card--activa' : ''}`}
      style={
        activa
          ? { transform: `perspective(700px) scale(1.05) rotateX(${tilt.rotX}deg) rotateY(${tilt.rotY}deg)` }
          : undefined
      }
      onMouseEnter={() => setActiva(true)}
      onMouseMove={manejarMovimiento}
      onMouseLeave={() => {
        setActiva(false);
        setTilt({ rotX: 0, rotY: 0 });
      }}
    >
      <div className="shop-card__image" style={{ background: `${color}10` }}>
        <ImagenProducto producto={producto} />
        {agotado && <span className="shop-card__badge">Agotado</span>}
        {pocas && <span className="shop-card__badge shop-card__badge--pocas">Últimas unidades</span>}
      </div>
      <p className="shop-card__nombre" title={nombre}>
        {nombre}
      </p>
      <div className="shop-card__pie">
        <span className="shop-card__precio">{formatearPrecio(precioVenta)}</span>
        {calidad && <span className="shop-card__calidad">{calidad}</span>}
      </div>
      {/* Botón siempre visible: agregar sin tener que buscarlo con el mouse */}
      <button
        type="button"
        className="shop-card__agregar"
        onClick={() => onAgregar(producto)}
        disabled={agotado}
      >
        <IconPlus size={14} />
        {agotado ? 'Sin stock' : 'Agregar'}
      </button>
    </div>
  );
}

function SeccionProductos({ titulo, productos, total, onAgregar, idResaltado, onVerTodo }) {
  return (
    <section className="shop-section" style={{ '--cat-color': estiloCategoria(titulo).color }}>
      <div className="shop-section__header">
        <h2>{titulo}</h2>
        {onVerTodo && total > productos.length && (
          <button type="button" className="shop-section__ver-todo" onClick={onVerTodo}>
            Ver todo ({total}) <IconChevronRight size={14} />
          </button>
        )}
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
  const [mostrarSugerencias, setMostrarSugerencias] = useState(false);
  const [cantidadCarrito, setCantidadCarrito] = useState(() => contarItems(leerCarrito()));
  const temporizadorResaltado = useRef(null);

  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  function cargarProductos() {
    setError(null);
    return obtenerProductos()
      .then(setProductos)
      .catch(() => setError('No se pudo cargar el catálogo. Revisa que el servidor esté encendido.'))
      .finally(() => setCargando(false));
  }

  useEffect(() => {
    obtenerProductos()
      .then(setProductos)
      .catch(() => setError('No se pudo cargar el catálogo. Revisa que el servidor esté encendido.'))
      .finally(() => setCargando(false));
    const actualizar = () => setCantidadCarrito(contarItems(leerCarrito()));
    window.addEventListener('carrito-actualizado', actualizar);
    return () => window.removeEventListener('carrito-actualizado', actualizar);
  }, []);

  // Categorías que realmente tienen productos visibles, en orden alfabético
  const categorias = useMemo(() => {
    const nombres = new Set(productos.filter((p) => p.estado !== 'Deshabilitado').map((p) => p.categoria));
    return [...nombres]
      .sort((a, b) => a.localeCompare(b, 'es'))
      .map((nombre) => ({ nombre, ...estiloCategoria(nombre) }));
  }, [productos]);

  const destacados = productos.filter((p) => p.estado === 'Disponible' && p.stock > 0).slice(0, 3);

  // Filtro en tiempo real por texto y/o categoría. Ambos se combinan.
  const productosFiltrados = useMemo(
    () =>
      productos.filter((producto) => {
        if (producto.estado === 'Deshabilitado') return false;
        if (categoriaActiva && producto.categoria !== categoriaActiva) return false;
        // Sin tildes, por palabras en cualquier orden y aceptando plurales
        return coincideBusqueda(producto.nombre, busqueda);
      }),
    [productos, busqueda, categoriaActiva]
  );

  const hayFiltroActivo = busqueda.trim() !== '' || categoriaActiva !== null;
  const secciones = agruparPorCategoria(productos, categorias);
  const sugerencias = busqueda.trim() ? productosFiltrados.slice(0, MAX_SUGERENCIAS) : [];

  // Al cambiar de categoría la página cambia de alto (con filtro se ocultan
  // la franja y los bloques), así que se sube al inicio recién después de
  // redibujar: con una categoría queda su cabecera arriba; con "Todo", el
  // comienzo de la tienda.
  function subirAlInicio() {
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  function elegirCategoria(nombre) {
    setCategoriaActiva(nombre);
    setMostrarSugerencias(false);
    subirAlInicio();
  }

  function limpiarFiltros() {
    setBusqueda('');
    setCategoriaActiva(null);
    subirAlInicio();
  }

  // Va directo a la tarjeta de un producto: scroll hasta ella y un
  // resaltado momentáneo.
  function irAlProducto(idProducto) {
    setMostrarSugerencias(false);
    // Espera un cuadro para que la cuadrícula filtrada ya esté pintada
    requestAnimationFrame(() => {
      document.getElementById(`producto-${idProducto}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    setIdResaltado(idProducto);
    window.clearTimeout(temporizadorResaltado.current);
    temporizadorResaltado.current = window.setTimeout(() => setIdResaltado(null), 1600);
  }

  // Enter en el buscador = ver todos los resultados en la cuadrícula
  function manejarBuscar(event) {
    event.preventDefault();
    setMostrarSugerencias(false);
    subirAlInicio();
  }

  const linkWhatsApp = `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent('Hola, quiero más información')}`;

  return (
    <div className="shop">
      <ShopRail />

      <div className="shop__cuerpo">
        {/* ---------------- Barra superior fija ---------------- */}
        <header className="shop-top">
          <div className="shop-top__barra">
            <button type="button" className="shop-top__logo" onClick={limpiarFiltros} title="Ver todo el catálogo">
              MS Cristian<span>.</span>
            </button>

            <form className="shop-top__buscar" onSubmit={manejarBuscar} role="search">
              <select
                value={categoriaActiva ?? ''}
                onChange={(e) => elegirCategoria(e.target.value || null)}
                aria-label="Categoría"
              >
                <option value="">Todas</option>
                {categorias.map(({ nombre }) => (
                  <option key={nombre} value={nombre}>
                    {nombre}
                  </option>
                ))}
              </select>
              <div className="shop-top__campo">
                <IconSearch size={16} />
                <input
                  id="shop-buscador"
                  type="text"
                  placeholder="¿Qué estás buscando hoy?"
                  value={busqueda}
                  autoComplete="off"
                  onChange={(e) => {
                    setBusqueda(e.target.value);
                    setMostrarSugerencias(true);
                  }}
                  onFocus={() => setMostrarSugerencias(true)}
                  onBlur={() => setTimeout(() => setMostrarSugerencias(false), 150)}
                  onKeyDown={(e) => e.key === 'Escape' && setMostrarSugerencias(false)}
                />
              </div>
              <button type="submit" aria-label="Buscar">
                <IconArrowRight size={18} />
              </button>

              {/* Sugerencias con foto y precio mientras se escribe */}
              {mostrarSugerencias && sugerencias.length > 0 && (
                <ul className="shop-top__sugerencias">
                  {sugerencias.map((p) => (
                    <li key={p.idProducto}>
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => irAlProducto(p.idProducto)}>
                        <span className="shop-top__sug-img">
                          <ImagenProducto producto={p} tamano={20} />
                        </span>
                        <span className="shop-top__sug-nombre">{p.nombre}</span>
                        <span className="shop-top__sug-precio">{formatearPrecio(p.precioVenta)}</span>
                      </button>
                    </li>
                  ))}
                  {productosFiltrados.length > MAX_SUGERENCIAS && (
                    <li className="shop-top__sug-todos">
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={manejarBuscar}>
                        Ver los {productosFiltrados.length} resultados
                      </button>
                    </li>
                  )}
                </ul>
              )}
            </form>

            <Link to={RUTAS.carrito} className="shop-top__carrito" title="Ver carrito">
              <IconCart size={22} />
              <span>Carrito</span>
              {cantidadCarrito > 0 && <span className="shop-top__badge">{cantidadCarrito}</span>}
            </Link>
          </div>

          <nav className="shop-top__categorias" aria-label="Categorías">
            <button
              type="button"
              className={`shop-top__cat ${categoriaActiva === null ? 'shop-top__cat--activa' : ''}`}
              onClick={() => elegirCategoria(null)}
            >
              Todo
            </button>
            {categorias.map(({ nombre, icono: Icono, color }) => (
              <button
                type="button"
                key={nombre}
                className={`shop-top__cat ${categoriaActiva === nombre ? 'shop-top__cat--activa' : ''}`}
                onClick={() => elegirCategoria(categoriaActiva === nombre ? null : nombre)}
                aria-pressed={categoriaActiva === nombre}
              >
                <Icono size={14} style={{ color: categoriaActiva === nombre ? '#fff' : color }} />
                {nombre}
              </button>
            ))}
          </nav>
        </header>

        <main className="shop__main">
          {!hayFiltroActivo && (
            <>
              {/* ---------------- Franja de bienvenida + destacados ---------------- */}
              <section className="shop-franja">
                <span className="shop-franja__mancha shop-franja__mancha--a" aria-hidden="true" />
                <span className="shop-franja__mancha shop-franja__mancha--b" aria-hidden="true" />
                <div className="shop-franja__texto">
                  <h1>
                    Tecnología y accesorios <span>en Huaraz</span>
                  </h1>
                  <p>Parlantes, cargadores, cables y más. Haz tu pedido por WhatsApp.</p>
                  <a className="shop-franja__cta" href={linkWhatsApp} target="_blank" rel="noopener noreferrer">
                    Escríbenos por WhatsApp
                  </a>
                </div>
                <div className="shop__hero-cards">
                  {destacados.map((producto, indice) => (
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
                      <div
                        className="shop-card__image"
                        style={{ background: `${estiloCategoria(producto.categoria).color}14` }}
                      >
                        <ImagenProducto producto={producto} tamano={36} />
                      </div>
                      <p className="shop-card__nombre">{producto.nombre}</p>
                      <p className="shop-card__precio">{formatearPrecio(producto.precioVenta)}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* ---------------- Bloques por categoría (acceso rápido) ---------------- */}
              {secciones.length > 0 && (
                <section className="shop-bloques">
                  {secciones.map(({ categoria, productos: lista }) => {
                    const { icono: Icono, color } = estiloCategoria(categoria);
                    return (
                      <button
                        type="button"
                        key={categoria}
                        className="shop-bloque"
                        style={{ '--cat-color': color }}
                        onClick={() => elegirCategoria(categoria)}
                      >
                        <span className="shop-bloque__titulo">
                          <span className="shop-bloque__icono" style={{ background: color }}>
                            <Icono size={14} />
                          </span>
                          {categoria}
                        </span>
                        <span className="shop-bloque__mini">
                          {lista.slice(0, 4).map((p) => (
                            <span key={p.idProducto} style={{ background: `${color}10` }}>
                              <ImagenProducto producto={p} tamano={22} />
                            </span>
                          ))}
                        </span>
                        <span className="shop-bloque__ver">
                          Ver {lista.length} productos <IconChevronRight size={12} />
                        </span>
                      </button>
                    );
                  })}
                </section>
              )}
            </>
          )}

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

            {hayFiltroActivo ? (
              <>
                <div className="shop__filtro-info">
                  <span>
                    {productosFiltrados.length === 0
                      ? 'No encontramos productos con ese filtro.'
                      : `${productosFiltrados.length} producto${productosFiltrados.length === 1 ? '' : 's'}`}
                    {categoriaActiva && (
                      <>
                        {' '}
                        en <strong>{categoriaActiva}</strong>
                      </>
                    )}
                    {busqueda.trim() && (
                      <>
                        {' '}
                        para "<strong>{busqueda.trim()}</strong>"
                      </>
                    )}
                  </span>
                  <button type="button" className="shop__filtro-limpiar" onClick={limpiarFiltros}>
                    Ver todo el catálogo
                  </button>
                </div>
                {productosFiltrados.length > 0 ? (
                  <div className="shop-grid shop-grid--resultados">
                    {productosFiltrados.map((producto) => (
                      <TarjetaProducto
                        key={producto.idProducto}
                        producto={producto}
                        onAgregar={agregarAlCarrito}
                        resaltada={producto.idProducto === idResaltado}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="shop__vacio">
                    <IconBox size={32} />
                    <p>No hay productos que coincidan con tu búsqueda.</p>
                  </div>
                )}
              </>
            ) : (
              secciones.map(({ categoria, productos: lista }) => (
                <SeccionProductos
                  key={categoria}
                  titulo={categoria}
                  productos={lista.slice(0, POR_SECCION)}
                  total={lista.length}
                  onAgregar={agregarAlCarrito}
                  idResaltado={idResaltado}
                  onVerTodo={() => elegirCategoria(categoria)}
                />
              ))
            )}
          </div>
        </main>
      </div>

      <a
        href={linkWhatsApp}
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
