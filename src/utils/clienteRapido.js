// Valores predeterminados al registrar un cliente rápido desde Ventas
// (DNI/RUC → nombre desde RENIEC/SUNAT → un clic y listo).
// El celular es obligatorio en la base de datos, así que se usa uno
// genérico; en Clientes se muestra como "Sin celular" para completarlo luego.
// El correo NO lleva valor fijo: en la base de datos es único (UNIQUE).
export const CELULAR_GENERICO = '999999999';
export const DIRECCION_PREDETERMINADA = 'Huaraz';

export function esCelularGenerico(celular) {
  return !celular || celular === CELULAR_GENERICO;
}
