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
import HistorialCaja from './pages/HistorialCaja/HistorialCaja.jsx';
import Colaboradores from './pages/Colaboradores/Colaboradores.jsx';
import Cargos from './pages/Cargos/Cargos.jsx';
import Usuarios from './pages/Usuarios/Usuarios.jsx';
import Productos from './pages/Productos/Productos.jsx';
import Reportes from './pages/Reportes/Reportes.jsx';
import Kardex from './pages/Kardex/Kardex.jsx';
import ConsultaProductos from './pages/ConsultaProductos/ConsultaProductos.jsx';
import Cajas from './pages/Cajas/Cajas.jsx';
import DatosNegocio from './pages/DatosNegocio/DatosNegocio.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import RutaProtegida from './auth/RutaProtegida.jsx';
import { DUENO, SOLO_DUENO } from './auth/permisos.js';
import { obtenerSesion } from './auth/sesion.js';
import { RUTAS, RUTAS_ANTERIORES } from './rutas.js';

function ProductosSegunRol() {
  return obtenerSesion()?.codigoRol === DUENO ? <Productos /> : <ConsultaProductos />;
}

function App() {
  return (
    <Routes>
      {/* La raíz abre el panel (si no hay sesión, RutaProtegida lleva al login) */}
      <Route path="/" element={<Navigate to={RUTAS.inicio} replace />} />

      {/* Tienda en línea (pública) — clientes */}
      <Route path={RUTAS.catalogo} element={<Tienda />} />
      <Route path={RUTAS.carrito} element={<Carrito />} />
      {/* Dirección anterior del carrito */}
      <Route path="/carrito" element={<Navigate to={RUTAS.carrito} replace />} />

      {/* Login del personal (Dueño/Cajero/Vendedor) */}
      <Route path={RUTAS.login} element={<AdminLogin />} />

      {/* Panel interno: requiere sesión (login del personal). El rol y el
          nombre salen de la sesión, y cada ruta indica qué roles la ven
          (lo mismo que valida el backend en SecurityConfig.java). Sin
          "roles" = cualquier usuario. Las URLs están en rutas.js y siguen
          los grupos del menú: Caja, Ventas, Compras, Inventario y Personal. */}
      <Route
        path={RUTAS.inicio}
        element={
          <RutaProtegida>
            <DashboardLayout />
          </RutaProtegida>
        }
      >
        <Route index element={<Inicio />} />

        {/* Caja */}
        <Route path={RUTAS.turno} element={<ControlCaja />} />
        <Route path={RUTAS.movimientos} element={<Movimientos />} />
        <Route path={RUTAS.historialCaja} element={<HistorialCaja />} />
        <Route path={RUTAS.cajas} element={<RutaProtegida roles={SOLO_DUENO}><Cajas /></RutaProtegida>} />

        {/* Ventas */}
        <Route path={RUTAS.puntoDeVenta} element={<Ventas />} />
        <Route path={RUTAS.clientes} element={<Clientes />} />

        {/* Compras */}
        <Route path={RUTAS.compras} element={<RutaProtegida roles={SOLO_DUENO}><Compras /></RutaProtegida>} />
        <Route path={RUTAS.proveedores} element={<RutaProtegida roles={SOLO_DUENO}><Proveedores /></RutaProtegida>} />

        {/* Inventario */}
        {/* El dueño gestiona productos; cajero y vendedor solo los consultan (sin costo) */}
        <Route path={RUTAS.productos} element={<ProductosSegunRol />} />
        <Route path={RUTAS.categorias} element={<RutaProtegida roles={SOLO_DUENO}><Categorias /></RutaProtegida>} />
        <Route path={RUTAS.estados} element={<RutaProtegida roles={SOLO_DUENO}><Estado /></RutaProtegida>} />
        <Route path={RUTAS.calidades} element={<RutaProtegida roles={SOLO_DUENO}><Calidad /></RutaProtegida>} />
        <Route path={RUTAS.kardex} element={<RutaProtegida roles={SOLO_DUENO}><Kardex /></RutaProtegida>} />

        {/* Personal */}
        <Route path={RUTAS.colaboradores} element={<RutaProtegida roles={SOLO_DUENO}><Colaboradores /></RutaProtegida>} />
        <Route path={RUTAS.cargos} element={<RutaProtegida roles={SOLO_DUENO}><Cargos /></RutaProtegida>} />
        <Route path={RUTAS.usuarios} element={<RutaProtegida roles={SOLO_DUENO}><Usuarios /></RutaProtegida>} />

        <Route path={RUTAS.reportes} element={<RutaProtegida roles={SOLO_DUENO}><Reportes /></RutaProtegida>} />

        {/* Configuración */}
        <Route path={RUTAS.negocio} element={<RutaProtegida roles={SOLO_DUENO}><DatosNegocio /></RutaProtegida>} />

        {/* URLs anteriores: redirigen a las nuevas */}
        {Object.entries(RUTAS_ANTERIORES).map(([anterior, nueva]) => (
          <Route key={anterior} path={anterior} element={<Navigate to={nueva} replace />} />
        ))}
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
