// Sesión del personal (Dueño/Cajero/Vendedor). Se guarda en localStorage lo
// que devuelve POST /api/auth/login: el token JWT y los datos del usuario.
// El token se envía en cada petición (ver api/axios.js).
const CLAVE = 'sesion';

export function guardarSesion(datos) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(datos));
  } catch {
    // Sin almacenamiento (modo privado estricto): la sesión dura hasta recargar
  }
}

// Devuelve la sesión guardada o null si no hay o ya venció.
export function obtenerSesion() {
  try {
    const sesion = JSON.parse(localStorage.getItem(CLAVE) ?? 'null');
    if (!sesion?.token) return null;
    if (sesion.expiraEn && new Date(sesion.expiraEn).getTime() <= Date.now()) {
      cerrarSesion();
      return null;
    }
    return sesion;
  } catch {
    return null;
  }
}

export function cerrarSesion() {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    // nada que limpiar
  }
}
