import { Routes, Route, Navigate } from 'react-router-dom';
import Tienda from './pages/Tienda/Tienda.jsx';
import Carrito from './pages/Carrito/Carrito.jsx';
import Login from './pages/Login/Login.jsx';
import MiCuenta from './pages/MiCuenta/MiCuenta.jsx';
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

function App() {
  return (
    <Routes>
      {/* Tienda en línea (pública) — clientes */}
      <Route path="/" element={<Tienda />} />
      <Route path="/carrito" element={<Carrito />} />
      <Route path="/login" element={<Login />} />
      <Route path="/mi-cuenta" element={<MiCuenta />} />

      {/* Panel interno (Dueño/Cajero) — personal del negocio */}
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* Base del dashboard: rol y usuario están fijos como mock por ahora.
          Cuando se conecte la autenticación real, vendrán de un AuthContext.
          La estructura de rutas hijas calca los submenús reales del sidebar
          de sales-app (plantillaDueno.html): Detalle producto, Contactos,
          Transacciones y Colaboradores son grupos con varias páginas. */}
      <Route path="/dashboard" element={<DashboardLayout role="DUEÑO" userName="Macho" />}>
        <Route index element={<Inicio />} />

        <Route path="detalle-producto/estado" element={<Estado />} />
        <Route path="detalle-producto/categorias" element={<Categorias />} />
        <Route path="detalle-producto/calidad" element={<Calidad />} />
        <Route path="detalle-producto/compras" element={<Compras />} />

        <Route path="contactos/clientes" element={<Clientes />} />
        <Route path="contactos/proveedores" element={<Proveedores />} />

        <Route path="transacciones/ventas" element={<Ventas />} />
        <Route path="transacciones/movimientos" element={<Movimientos />} />
        <Route path="transacciones/control-caja" element={<ControlCaja />} />

        <Route path="colaboradores/colaboradores" element={<Colaboradores />} />
        <Route path="colaboradores/cargos" element={<Cargos />} />
        <Route path="colaboradores/usuarios" element={<Usuarios />} />

        <Route path="productos" element={<Productos />} />
        <Route path="clientes" element={<Clientes />} />
        <Route path="reportes" element={<Reportes />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
