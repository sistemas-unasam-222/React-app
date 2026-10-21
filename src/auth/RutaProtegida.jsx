import { Navigate, useLocation } from 'react-router-dom';
import { obtenerSesion } from './sesion.js';
import { tieneRol } from './permisos.js';

// Protege las rutas del panel: sin sesión manda al login (y luego vuelve a la
// página pedida); con sesión pero sin el rol necesario, vuelve al inicio del
// panel. El backend valida lo mismo: esto solo evita mostrar pantallas que
// darían "sin permiso" al usarlas.
function RutaProtegida({ roles, children }) {
  const { pathname } = useLocation();
  const sesion = obtenerSesion();

  if (!sesion) {
    return <Navigate to={`/admin/login?volver=${encodeURIComponent(pathname)}`} replace />;
  }
  if (roles && !tieneRol(sesion, roles)) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

export default RutaProtegida;
