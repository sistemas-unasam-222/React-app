import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  IconHome,
  IconTag,
  IconUserGroup,
  IconBox,
  IconBriefcase,
  IconLayers,
  IconBarChart,
  IconCart,
  IconCash,
  IconTruck,
  IconChevronDown,
  IconLogOut,
} from '../icons/icons.jsx';
import { NOMBRE_ROL, SOLO_DUENO, TODOS } from '../../auth/permisos.js';
import { RUTAS } from '../../rutas.js';
import './Sidebar.css';

// Menú lateral agrupado por área de trabajo: Caja, Ventas, Compras,
// Inventario y Personal. Los ítems con `children` tienen submenú; los que
// solo tienen `to` van directo a su página. `roles` indica quién ve cada
// ítem (también en los submenús); debe coincidir con las rutas de App.jsx y
// el backend. Las URLs vienen de rutas.js.
const NAV_ITEMS = [
  { label: 'Inicio', to: RUTAS.inicio, icon: IconHome, color: '#8b5cf6', roles: TODOS },
  {
    label: 'Caja',
    icon: IconCash,
    color: '#0ea5e9',
    roles: TODOS,
    children: [
      { label: 'Control de Turno', to: RUTAS.turno },
      { label: 'Movimientos de Caja', to: RUTAS.movimientos },
      { label: 'Historial de Caja', to: RUTAS.historialCaja },
      { label: 'Cajas', to: RUTAS.cajas, roles: SOLO_DUENO },
    ],
  },
  {
    label: 'Ventas',
    icon: IconCart,
    color: '#ef4444',
    roles: TODOS,
    children: [
      { label: 'Punto de Venta', to: RUTAS.puntoDeVenta },
      { label: 'Clientes', to: RUTAS.clientes },
    ],
  },
  {
    label: 'Compras',
    icon: IconTruck,
    color: '#22c55e',
    roles: SOLO_DUENO,
    children: [
      { label: 'Compras', to: RUTAS.compras },
      { label: 'Proveedores', to: RUTAS.proveedores },
    ],
  },
  { label: 'Productos', to: RUTAS.productos, icon: IconBox, color: '#f97316', roles: TODOS },
  {
    label: 'Inventario',
    icon: IconLayers,
    color: '#eab308',
    roles: SOLO_DUENO,
    children: [
      { label: 'Categorías', to: RUTAS.categorias },
      { label: 'Estado', to: RUTAS.estados },
      { label: 'Calidad', to: RUTAS.calidades },
      { label: 'Kardex', to: RUTAS.kardex },
    ],
  },
  {
    label: 'Personal',
    icon: IconUserGroup,
    color: '#ec4899',
    roles: SOLO_DUENO,
    children: [
      { label: 'Colaboradores', to: RUTAS.colaboradores },
      { label: 'Cargos', to: RUTAS.cargos },
      { label: 'Usuarios', to: RUTAS.usuarios },
    ],
  },
  { label: 'Reportes', to: RUTAS.reportes, icon: IconBarChart, color: '#f43f5e', roles: SOLO_DUENO },
  {
    label: 'Configuración',
    icon: IconBriefcase,
    color: '#475569',
    roles: SOLO_DUENO,
    children: [{ label: 'Datos del negocio', to: RUTAS.negocio }],
  },
  // Lleva al catálogo público (la tienda) para ver los productos tal como
  // los ven los clientes. Se abre en otra pestaña para no salir del panel.
  { label: 'Catálogo', to: RUTAS.catalogo, icon: IconTag, color: '#5433eb', roles: TODOS, nuevaPestana: true },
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
          {items.map(({ label, to, icon: ItemIcon, color, children, nuevaPestana }) => {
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
                  end={to === RUTAS.inicio || to === RUTAS.catalogo}
                  target={nuevaPestana ? '_blank' : undefined}
                  rel={nuevaPestana ? 'noopener noreferrer' : undefined}
                  title={nuevaPestana ? `${label} (se abre en otra pestaña)` : undefined}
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
