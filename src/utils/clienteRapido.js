// Valores para el registro rápido de clientes desde Ventas
// (DNI/RUC → nombre desde RENIEC/SUNAT → un clic y listo).
// El celular, el correo y la dirección son opcionales: si no se dan, se
// guardan vacíos (NULL) y en Clientes se muestra "Sin celular".
// 999999999 era el celular genérico que se usaba antes de que fuera opcional.
export const CELULAR_GENERICO = '999999999';
export const DIRECCION_PREDETERMINADA = 'Huaraz';

export function esCelularGenerico(celular) {
  return !celular || celular === CELULAR_GENERICO;
}
