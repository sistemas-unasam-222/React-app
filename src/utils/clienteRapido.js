// Valores para el registro rápido de clientes desde Ventas
// (DNI/RUC → nombre desde RENIEC/SUNAT → un clic y listo).
// El celular y el correo son opcionales: si no se dan, se guardan vacíos
// (NULL) y en pantalla se muestra "No registrado" (nunca un espacio en blanco).
// La dirección viene llena con la ciudad del negocio y se puede reemplazar.
// 999999999 era el celular genérico que se usaba antes de que fuera opcional.
export const CELULAR_GENERICO = '999999999';
export const DIRECCION_PREDETERMINADA = 'Huaraz - Huaraz';
export const SIN_DATO = 'No registrado';

export function esCelularGenerico(celular) {
  return !celular || celular === CELULAR_GENERICO;
}
