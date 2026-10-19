import api from './axios.js';

// Consulta de DNI (RENIEC) y RUC (SUNAT) a través del backend
// (GET /api/consultas/dni/{dni} y /api/consultas/ruc/{ruc}). El backend usa
// Decolecta con su token guardado en el servidor: aquí nunca hay token.

// → { dni, nombres, apellidoPa, apellidoMa, nombreCompleto }
export async function consultarDni(dni) {
  const { data } = await api.get(`/consultas/dni/${dni}`);
  return data;
}

// → { ruc, razonSocial, direccion, estado, condicion }
export async function consultarRuc(ruc) {
  const { data } = await api.get(`/consultas/ruc/${ruc}`);
  return data;
}
