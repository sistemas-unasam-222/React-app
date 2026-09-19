import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { IconHome, IconSearch, IconCart, IconUserCircle } from '../icons/icons.jsx';
import { contarItems, leerCarrito } from '../../utils/carrito.js';
import './ShopRail.css';

// Barra lateral de navegación de la tienda pública. Es compartida entre
// Tienda.jsx y Carrito.jsx (y cualquier otra página del lado del cliente)
// para que se vea siempre igual y no "desaparezca" al cambiar de página.
function ShopRail() {
  const { pathname } = useLocation();

  // "Buscar" todavía no lleva a ningún lado (no hay resultados reales aún),
  // así que su resaltado es solo local — el resto se resalta según la ruta.
  const [buscarActivo, setBuscarActivo] = useState(false);

  const [cantidadCarrito, setCantidadCarrito] = useState(() => contarItems(leerCarrito()));

  useEffect(() => {
    const actualizar = () => setCantidadCarrito(contarItems(leerCarrito()));
    window.addEventListener('carrito-actualizado', actualizar);
    return () => window.removeEventListener('carrito-actualizado', actualizar);
  }, []);

  return (
    <aside className="shop__rail">
      <Link
        to="/"
        className={`shop__rail-icon ${pathname === '/' && !buscarActivo ? 'shop__rail-icon--active' : ''}`}
        onClick={() => setBuscarActivo(false)}
        title="Inicio"
      >
        <IconHome size={22} />
      </Link>

      <button
        type="button"
        className={`shop__rail-icon ${buscarActivo ? 'shop__rail-icon--active' : ''}`}
        onClick={() => setBuscarActivo(true)}
        title="Buscar"
      >
        <IconSearch size={22} />
      </button>

      <Link
        to="/carrito"
        className={`shop__rail-icon shop__rail-icon--carrito ${pathname === '/carrito' ? 'shop__rail-icon--active' : ''}`}
        onClick={() => setBuscarActivo(false)}
        title="Carrito"
      >
        <IconCart size={22} />
        {cantidadCarrito > 0 && <span className="shop__rail-badge">{cantidadCarrito}</span>}
      </Link>

      <Link to="/login" className="shop__rail-avatar" title="Iniciar sesión / Crear cuenta">
        <IconUserCircle size={22} />
      </Link>
    </aside>
  );
}

export default ShopRail;
