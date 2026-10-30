import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { obtenerSesion } from './sesion.js';
import { tieneRol } from './permisos.js';
import { verificarSesion } from '../api/auth.js';
import { RUTAS } from '../rutas.js';

// La sesión guardada se comprueba con el backend una vez por carga de página
let sesionVerificada = false;

// Protege las rutas del panel: sin sesión manda al login (y luego vuelve a la
// página pedida); con sesión pero sin el rol necesario, vuelve al inicio del
// panel. El backend valida lo mismo: esto solo evita mostrar pantallas que
// darían "sin permiso" al usarlas.
//
// Una sesión guardada puede ya no servir (token vencido o backend reiniciado
// con otra clave). Por eso, antes de mostrar el panel se pregunta al backend:
// si responde 401, el interceptor de axios lleva directo al login, sin que
// se alcance a ver el dashboard.
function RutaProtegida({ roles, children }) {
  const { pathname } = useLocation();
  const sesion = obtenerSesion();
  const [verificada, setVerificada] = useState(sesionVerificada);
  const token = sesion?.token;

  useEffect(() => {
    if (!token || verificada) return;
    verificarSesion()
      .catch((error) => {
        // 401: el interceptor ya está llevando al login. Otro error (backend
        // apagado, sin red): se muestra el panel y cada página avisa del error.
        if (error?.response?.status === 401) throw error;
      })
      .then(() => {
        sesionVerificada = true;
        setVerificada(true);
      })
      .catch(() => {});
  }, [token, verificada]);

  if (!sesion) {
    return <Navigate to={`${RUTAS.login}?volver=${encodeURIComponent(pathname)}`} replace />;
  }
  if (!verificada) {
    return <p style={{ padding: 24, color: '#52607a' }}>Verificando sesión…</p>;
  }
  if (roles && !tieneRol(sesion, roles)) {
    return <Navigate to={RUTAS.inicio} replace />;
  }
  return children;
}

export default RutaProtegida;
