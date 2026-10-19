import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar/Sidebar.jsx';
import Topbar from '../components/Topbar/Topbar.jsx';
import { TituloPaginaProvider } from './TituloPagina.jsx';
import './DashboardLayout.css';

// Layout base compartido por todo el panel (equivalente a las plantillas
// `plantillaCajero` / `plantillaDueno` de la versión Thymeleaf, pero como
// un único componente con el Sidebar filtrado según `role`).
// Cada módulo (Productos, Clientes, etc.) se agrega como Route hija de
// /dashboard y se renderiza dentro de <Outlet />. El título de cada página
// se muestra en la barra superior (ver TituloPagina.jsx).
function DashboardLayout({ role = 'DUEÑO', userName = 'Usuario' }) {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    // TODO: limpiar el token/sesión real cuando se conecte la autenticación
    navigate('/login');
  };

  return (
    <TituloPaginaProvider>
      <div className="dashboard-layout">
        <Sidebar role={role} collapsed={collapsed} onLogout={handleLogout} />
        <div className="dashboard-layout__main">
          <Topbar userName={userName} onToggleSidebar={() => setCollapsed((c) => !c)} />
          <main className="dashboard-layout__content">
            <Outlet />
          </main>
        </div>
      </div>
    </TituloPaginaProvider>
  );
}

export default DashboardLayout;
