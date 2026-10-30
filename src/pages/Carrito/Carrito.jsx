import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RUTAS } from '../../rutas.js';
import {
  IconArrowRight,
  IconBox,
  IconMinus,
  IconPlus,
  IconTrash,
} from '../../components/icons/icons.jsx';
import ShopRail from '../../components/ShopRail/ShopRail.jsx';
import {
  actualizarCantidad,
  calcularTotal,
  construirLinkWhatsApp,
  leerCarrito,
  quitarDelCarrito,
  vaciarCarrito,
} from '../../utils/carrito.js';
import './Carrito.css';

// Página del carrito. Todo es local (localStorage, ver src/utils/carrito.js)
// mientras no haya backend — cuando se conecte, esta pantalla pasará a leer
// el carrito desde la API en vez de localStorage, pero la UI no cambia.

function formatearPrecio(precio) {
  return `S/ ${precio.toFixed(2)}`;
}

function FilaProducto({ item, onCambiarCantidad, onQuitar }) {
  return (
    <div className="carrito-item">
      <div className="carrito-item__imagen">
        {item.imagen ? (
          <img src={item.imagen} alt={item.nombre} loading="lazy" />
        ) : (
          <IconBox size={28} />
        )}
      </div>

      <div className="carrito-item__info">
        <p className="carrito-item__nombre">{item.nombre}</p>
        <p className="carrito-item__categoria">{item.categoria}</p>
      </div>

      <div className="carrito-item__cantidad">
        <button
          type="button"
          onClick={() => onCambiarCantidad(item.idProducto, item.cantidad - 1)}
          aria-label="Quitar una unidad"
        >
          <IconMinus size={14} />
        </button>
        <span>{item.cantidad}</span>
        <button
          type="button"
          onClick={() => onCambiarCantidad(item.idProducto, item.cantidad + 1)}
          aria-label="Agregar una unidad"
        >
          <IconPlus size={14} />
        </button>
      </div>

      <p className="carrito-item__precio">{formatearPrecio(item.precioVenta * item.cantidad)}</p>

      <button
        type="button"
        className="carrito-item__quitar"
        onClick={() => onQuitar(item.idProducto)}
        aria-label="Quitar producto"
        title="Quitar producto"
      >
        <IconTrash size={16} />
      </button>
    </div>
  );
}

function Carrito() {
  const [items, setItems] = useState(() => leerCarrito());

  // Si el carrito se modifica desde otra pestaña o desde la tienda (mismo
  // origen), esta página se mantiene al día.
  useEffect(() => {
    const actualizar = () => setItems(leerCarrito());
    window.addEventListener('carrito-actualizado', actualizar);
    return () => window.removeEventListener('carrito-actualizado', actualizar);
  }, []);

  function manejarCambioCantidad(idProducto, cantidad) {
    setItems(actualizarCantidad(idProducto, cantidad));
  }

  function manejarQuitar(idProducto) {
    setItems(quitarDelCarrito(idProducto));
  }

  // No hay base de datos de pedidos: el pedido se cierra por WhatsApp. Al
  // abrir el chat con el pedido escrito, el carrito se vacía para la próxima
  // compra; se guarda el link por si WhatsApp no llegó a abrirse.
  const [linkEnviado, setLinkEnviado] = useState(null);

  function comprarPorWhatsApp(evento) {
    evento.preventDefault();
    const link = construirLinkWhatsApp(items);
    window.open(link, '_blank', 'noopener,noreferrer');
    vaciarCarrito();
    setItems([]);
    setLinkEnviado(link);
  }

  const total = calcularTotal(items);

  return (
    <div className="shop">
      <ShopRail />

      <main className="shop__main">
        <div className="carrito">
          <header className="carrito__header">
            <Link to={RUTAS.catalogo} className="carrito__volver">
              <IconArrowRight size={16} />
              Seguir comprando
            </Link>
            <h1>Tu carrito</h1>
          </header>

          {linkEnviado ? (
            <div className="carrito-enviado">
              <img className="carrito-enviado__icono" src="/img/whatsapp.webp" alt="" />
              <h2>¡Tu pedido está listo!</h2>
              <p>Te abrimos WhatsApp con tu pedido escrito. Solo dale «Enviar» y te atenderemos por el chat.</p>
              <Link to={RUTAS.catalogo} className="carrito-vacio__boton">
                Volver a la tienda
                <IconArrowRight size={16} />
              </Link>
              <a className="carrito-enviado__otra-vez" href={linkEnviado} target="_blank" rel="noopener noreferrer">
                ¿No se abrió WhatsApp? Ábrelo de nuevo
              </a>
            </div>
          ) : items.length === 0 ? (
            <div className="carrito-vacio">
              <div className="carrito-vacio__icono">
                <IconBox size={40} />
              </div>
              <p>Tu carrito está vacío</p>
              <Link to={RUTAS.catalogo} className="carrito-vacio__boton">
                Ir a la tienda
                <IconArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <div className="carrito__contenido">
              <div className="carrito-lista">
                {items.map((item) => (
                  <FilaProducto
                    key={item.idProducto}
                    item={item}
                    onCambiarCantidad={manejarCambioCantidad}
                    onQuitar={manejarQuitar}
                  />
                ))}
              </div>

              <aside className="carrito-resumen">
                <h2>Resumen</h2>
                <div className="carrito-resumen__fila">
                  <span>Subtotal</span>
                  <span>{formatearPrecio(total)}</span>
                </div>
                <div className="carrito-resumen__fila carrito-resumen__fila--total">
                  <span>Total</span>
                  <span>{formatearPrecio(total)}</span>
                </div>
                <a
                  href={construirLinkWhatsApp(items)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="carrito-resumen__boton"
                  onClick={comprarPorWhatsApp}
                >
                  <img src="/img/whatsapp.webp" alt="" />
                  Comprar por WhatsApp
                </a>
                <p className="carrito-resumen__nota">
                  Te redirige a WhatsApp con tu pedido ya escrito, listo para enviar. Luego el carrito se vacía.
                </p>
              </aside>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default Carrito;
