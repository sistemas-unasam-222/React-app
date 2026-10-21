import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  IconHome,
  IconTag,
  IconUsers,
  IconRepeat,
  IconUserGroup,
  IconBox,
  IconUserCircle,
  IconBarChart,
  IconCart,
  IconChevronDown,
  IconLogOut,
} from '../icons/icons.jsx';
import { CAJA, NOMBRE_ROL, SOLO_DUENO, TODOS } from '../../auth/permisos.js';
import './Sidebar.css';

// Base del menú lateral, calcada de la estructura real de
// plantillaDueno.html (sales-app): los ítems con `children` son los que
// ahí tienen submenú (has-submenu / submenu-toggle); los que solo tienen
// `to` van directo a su página. `roles` indica quién ve cada ítem (también
// en los submenús); debe coincidir con las rutas de App.jsx y el backend.
const NAV_ITEMS = [
  { label: 'Inicio', to: '/dashboard', icon: IconHome, color: '#8b5cf6', roles: TODOS },
  {
    label: 'Detalle producto',
    icon: IconTag,
    color: '#f59e0b',
    roles: SOLO_DUENO,
    children: [
      { label: 'Estado', to: '/dashboard/detalle-producto/estado' },
      { label: 'Categorías', to: '/dashboard/detalle-producto/categorias' },
      { label: 'Calidad', to: '/dashboard/detalle-producto/calidad' },
      { label: 'Compras', to: '/dashboard/detalle-producto/compras' },
    ],
  },
  {
    label: 'Contactos',
    icon: IconUsers,
    color: '#22c55e',
    roles: SOLO_DUENO,
    children: [
      { label: 'Clientes', to: '/dashboard/contactos/clientes' },
      { label: 'Proveedores', to: '/dashboard/contactos/proveedores' },
    ],
  },
  {
    label: 'Transacciones',
    icon: IconRepeat,
    color: '#ef4444',
    roles: TODOS,
    children: [
      { label: 'Ventas', to: '/dashboard/transacciones/ventas' },
      { label: 'Movimiento de Caja', to: '/dashboard/transacciones/movimientos', roles: CAJA },
      { label: 'Control de Turno', to: '/dashboard/transacciones/control-caja', roles: CAJA },
    ],
  },
  {
    label: 'Colaboradores',
    icon: IconUserGroup,
    color: '#ec4899',
    roles: SOLO_DUENO,
    children: [
      { label: 'Colaboradores', to: '/dashboard/colaboradores/colaboradores' },
      { label: 'Cargos', to: '/dashboard/colaboradores/cargos' },
      { label: 'Usuarios', to: '/dashboard/colaboradores/usuarios' },
    ],
  },
  { label: 'Productos', to: '/dashboard/productos', icon: IconBox, color: '#eab308', roles: SOLO_DUENO },
  { label: 'Clientes', to: '/dashboard/clientes', icon: IconUserCircle, color: '#3b82f6', roles: TODOS },
  { label: 'Reportes', to: '/dashboard/reportes', icon: IconBarChart, color: '#f43f5e', roles: SOLO_DUENO },
  // Lleva al catálogo público (la tienda en "/") para ver los productos
  // tal como los ven los clientes.
  { label: 'Catálogo', to: '/', icon: IconCart, color: '#5433eb', roles: TODOS },
];

function Sidebar({ role, collapsed = false, onLogout }) {
  const items = NAV_ITEMS.filter((item) => item.roles.includes(role)).map((item) =>
    item.children
      ? { ...item, children: item.children.filter((hijo) => !hijo.roles || hijo.roles.includes(role)) }
      : item
  );
  const { pathname } = useLocation();

  // Solo un grupo abierto a la vez, igual que el acordeón del sidebar
  // viejo. Empieza abierto el grupo que contiene la ruta actual.
  const [abierto, setAbierto] = useState(
    () => items.find((item) => item.children?.some((hijo) => pathname.startsWith(hijo.to)))?.label ?? null
  );

  return (
    <aside className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''}`}>
      <div className="sidebar__brand">
        <div className="sidebar__logo">MC</div>
        {!collapsed && (
          <div className="sidebar__brand-text">
            <span className="sidebar__brand-name">MS Cristian</span>
            <span className="sidebar__brand-role">{NOMBRE_ROL[role] ?? role}</span>
          </div>
        )}
      </div>

      <nav className="sidebar__nav">
        <ul>
          {items.map(({ label, to, icon: ItemIcon, color, children }) => {
            const grupoActivo = children?.some((hijo) => pathname.startsWith(hijo.to));
            const grupoAbierto = abierto === label;

            if (children) {
              return (
                <li key={label}>
                  <button
                    type="button"
                    className={`sidebar__item ${grupoActivo ? 'sidebar__item--active' : ''}`}
                    onClick={() => setAbierto(grupoAbierto ? null : label)}
                  >
                    <span className="sidebar__item-icon" style={{ background: color }}>
                      <ItemIcon size={16} />
                    </span>
                    {!collapsed && <span className="sidebar__item-label">{label}</span>}
                    {!collapsed && (
                      <IconChevronDown
                        className={`sidebar__item-chevron ${grupoAbierto ? 'sidebar__item-chevron--abierto' : ''}`}
                        size={14}
                      />
                    )}
                  </button>
                  {!collapsed && grupoAbierto && (
                    <ul className="sidebar__submenu">
                      {children.map((hijo) => (
                        <li key={hijo.to}>
                          <NavLink
                            to={hijo.to}
                            className={({ isActive }) =>
                              `sidebar__subitem ${isActive ? 'sidebar__subitem--active' : ''}`
                            }
                          >
                            {hijo.label}
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            }

            return (
              <li key={label}>
                <NavLink
                  to={to}
                  end={to === '/dashboard' || to === '/'}
                  className={({ isActive }) => `sidebar__item ${isActive ? 'sidebar__item--active' : ''}`}
                >
                  <span className="sidebar__item-icon" style={{ background: color }}>
                    <ItemIcon size={16} />
                  </span>
                  {!collapsed && <span className="sidebar__item-label">{label}</span>}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <button type="button" className="sidebar__logout" onClick={onLogout}>
        <span className="sidebar__item-icon sidebar__item-icon--logout">
          <IconLogOut size={16} />
        </span>
        {!collapsed && <span>Cerrar Sesión</span>}
      </button>
    </aside>
  );
}

export default Sidebar;
