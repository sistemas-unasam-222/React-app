import api from './axios.js';

// Datos del negocio (encabezado y pie de los tickets). Se guardan en memoria
// después de la primera lectura: no cambian entre una venta y otra.
let enMemoria = null;

export async function obtenerNegocio() {
  if (enMemoria) return enMemoria;
  const { data } = await api.get('/negocio');
  enMemoria = data;
  return data;
}

// Solo el dueño
export async function guardarNegocio(datos) {
  const { data } = await api.put('/negocio', {
    razonSocial: datos.razonSocial.trim(),
    nombreComercial: datos.nombreComercial?.trim() ?? '',
    ruc: datos.ruc?.trim() ?? '',
    direccion: datos.direccion?.trim() ?? '',
    telefono: datos.telefono?.trim() ?? '',
    mensajeTicket: datos.mensajeTicket?.trim() ?? '',
  });
  enMemoria = data;
  return data;
}
