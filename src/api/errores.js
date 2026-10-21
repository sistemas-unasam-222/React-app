// Saca un mensaje legible de un error de axios. El backend responde los
// errores con { message, validaciones } (ApiErrorResponse); si no hay
// respuesta, es que el servidor está apagado o no se pudo conectar.
export function mensajeDeError(error, porDefecto = 'Ocurrió un error inesperado.') {
  if (!error?.response) {
    // Error lanzado por nuestro propio código (no por axios): su mensaje ya es legible
    if (error instanceof Error && !error.isAxiosError) return error.message;
    return 'No se pudo conectar con el servidor. Revisa que el backend esté encendido.';
  }
  const datos = error.response.data;
  // Spring Security responde 401/403 sin cuerpo
  if (error.response.status === 403) return 'No tienes permiso para realizar esta acción.';
  if (error.response.status === 401 && !datos?.message) return 'Tu sesión expiró. Vuelve a iniciar sesión.';
  if (datos?.validaciones) {
    return Object.values(datos.validaciones).join(' · ');
  }
  return datos?.message || porDefecto;
}
