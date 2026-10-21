// Roles del sistema, tal como los devuelve el backend en `codigoRol`
// (sin tildes). Deben coincidir con las reglas de SecurityConfig.java.
export const DUENO = 'DUENO';
export const CAJERO = 'CAJERO';
export const VENDEDOR = 'VENDEDOR';

export const TODOS = [DUENO, CAJERO, VENDEDOR];
export const CAJA = [DUENO, CAJERO]; // abrir/cerrar turno y movimientos
export const SOLO_DUENO = [DUENO];

// Nombre para mostrar (ej: en el menú lateral)
export const NOMBRE_ROL = { [DUENO]: 'DUEÑO', [CAJERO]: 'CAJERO', [VENDEDOR]: 'VENDEDOR' };

export function tieneRol(sesion, roles) {
  return Boolean(sesion) && roles.includes(sesion.codigoRol);
}
