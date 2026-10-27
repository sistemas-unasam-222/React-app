import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { RUTAS } from '../../rutas.js';
import { IconHome, IconSearch, IconCart } from '../icons/icons.jsx';
import { contarItems, leerCarrito } from '../../utils/carrito.js';
import './ShopRail.css';

// Barra lateral de navegación de la tienda pública. Es compartida entre
// Tienda.jsx y Carrito.jsx (y cualquier otra página del lado del cliente)
// para que se vea siempre igual y no "desaparezca" al cambiar de página.
function ShopRail() {
  const { pathname } = useLocation();

  const navigate = useNavigate();
  // "Buscar" lleva el cursor al buscador de la barra superior de la tienda
  // (si se está en otra página, primero vuelve a la tienda).
  const [buscarActivo, setBuscarActivo] = useState(false);

  function irAlBuscador() {
    setBuscarActivo(true);
    const enfocar = () => document.getElementById('shop-buscador')?.focus();
    if (pathname === RUTAS.catalogo) enfocar();
    else {
      navigate(RUTAS.catalogo);
      setTimeout(enfocar, 150);
    }
  }

  const [cantidadCarrito, setCantidadCarrito] = useState(() => contarItems(leerCarrito()));

  useEffect(() => {
    const actualizar = () => setCantidadCarrito(contarItems(leerCarrito()));
    window.addEventListener('carrito-actualizado', actualizar);
    return () => window.removeEventListener('carrito-actualizado', actualizar);
  }, []);

  return (
    <aside className="shop__rail">
      <Link
        to={RUTAS.catalogo}
        className={`shop__rail-icon ${pathname === RUTAS.catalogo && !buscarActivo ? 'shop__rail-icon--active' : ''}`}
        onClick={() => setBuscarActivo(false)}
        title="Inicio"
      >
        <IconHome size={22} />
      </Link>

      <button
        type="button"
        className={`shop__rail-icon ${buscarActivo ? 'shop__rail-icon--active' : ''}`}
        onClick={irAlBuscador}
        title="Buscar"
      >
        <IconSearch size={22} />
      </button>

      <Link
        to={RUTAS.carrito}
        className={`shop__rail-icon shop__rail-icon--carrito ${pathname === RUTAS.carrito ? 'shop__rail-icon--active' : ''}`}
        onClick={() => setBuscarActivo(false)}
        title="Carrito"
      >
        <IconCart size={22} />
        {cantidadCarrito > 0 && <span className="shop__rail-badge">{cantidadCarrito}</span>}
      </Link>
    </aside>
  );
}

export default ShopRail;
