import { Routes, Route, Navigate } from 'react-router-dom';
import Tienda from './pages/Tienda/Tienda.jsx';
import Carrito from './pages/Carrito/Carrito.jsx';
import AdminLogin from './pages/AdminLogin/AdminLogin.jsx';
import Inicio from './pages/Inicio/Inicio.jsx';
import Estado from './pages/Estado/Estado.jsx';
import Categorias from './pages/Categorias/Categorias.jsx';
import Calidad from './pages/Calidad/Calidad.jsx';
import Compras from './pages/Compras/Compras.jsx';
import Clientes from './pages/Clientes/Clientes.jsx';
import Proveedores from './pages/Proveedores/Proveedores.jsx';
import Ventas from './pages/Ventas/Ventas.jsx';
import Movimientos from './pages/Movimientos/Movimientos.jsx';
import ControlCaja from './pages/ControlCaja/ControlCaja.jsx';
import Colaboradores from './pages/Colaboradores/Colaboradores.jsx';
import Cargos from './pages/Cargos/Cargos.jsx';
import Usuarios from './pages/Usuarios/Usuarios.jsx';
import Productos from './pages/Productos/Productos.jsx';
import Reportes from './pages/Reportes/Reportes.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import RutaProtegida from './auth/RutaProtegida.jsx';
import { CAJA, SOLO_DUENO } from './auth/permisos.js';

function App() {
  return (
    <Routes>
      {/* Tienda en línea (pública) — clientes */}
      <Route path="/" element={<Tienda />} />
      <Route path="/carrito" element={<Carrito />} />

      {/* Panel interno (Dueño/Cajero) — personal del negocio */}
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* Panel interno: requiere sesión (login del personal). El rol y el
          nombre salen de la sesión, y cada ruta indica qué roles la ven
          (lo mismo que valida el backend en SecurityConfig.java).
          La estructura de rutas hijas calca los submenús del sidebar:
          Detalle producto, Contactos, Transacciones y Colaboradores son
          grupos con varias páginas. Sin "roles" = cualquier usuario. */}
      <Route
        path="/dashboard"
        element={
          <RutaProtegida>
            <DashboardLayout />
          </RutaProtegida>
        }
      >
        <Route index element={<Inicio />} />

        <Route path="detalle-producto/estado" element={<RutaProtegida roles={SOLO_DUENO}><Estado /></RutaProtegida>} />
        <Route path="detalle-producto/categorias" element={<RutaProtegida roles={SOLO_DUENO}><Categorias /></RutaProtegida>} />
        <Route path="detalle-producto/calidad" element={<RutaProtegida roles={SOLO_DUENO}><Calidad /></RutaProtegida>} />
        <Route path="detalle-producto/compras" element={<RutaProtegida roles={SOLO_DUENO}><Compras /></RutaProtegida>} />

        <Route path="contactos/clientes" element={<RutaProtegida roles={SOLO_DUENO}><Clientes /></RutaProtegida>} />
        <Route path="contactos/proveedores" element={<RutaProtegida roles={SOLO_DUENO}><Proveedores /></RutaProtegida>} />

        <Route path="transacciones/ventas" element={<Ventas />} />
        <Route path="transacciones/movimientos" element={<RutaProtegida roles={CAJA}><Movimientos /></RutaProtegida>} />
        <Route path="transacciones/control-caja" element={<RutaProtegida roles={CAJA}><ControlCaja /></RutaProtegida>} />

        <Route path="colaboradores/colaboradores" element={<RutaProtegida roles={SOLO_DUENO}><Colaboradores /></RutaProtegida>} />
        <Route path="colaboradores/cargos" element={<RutaProtegida roles={SOLO_DUENO}><Cargos /></RutaProtegida>} />
        <Route path="colaboradores/usuarios" element={<RutaProtegida roles={SOLO_DUENO}><Usuarios /></RutaProtegida>} />

        <Route path="productos" element={<RutaProtegida roles={SOLO_DUENO}><Productos /></RutaProtegida>} />
        <Route path="clientes" element={<Clientes />} />
        <Route path="reportes" element={<RutaProtegida roles={SOLO_DUENO}><Reportes /></RutaProtegida>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
