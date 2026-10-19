import api from './axios.js';

// Cargos laborales (GET/POST/PATCH /api/cargos). El backend solo guarda el
// nombre del cargo (idcargo + cargo): no tiene sueldo base ni DELETE.
function adaptarCargo(dto) {
  return {
    id: dto.idcargo,
    nombre: dto.cargo,
  };
}

export async function listarCargos() {
  const { data } = await api.get('/cargos');
  return data.map(adaptarCargo);
}

export async function crearCargo(formulario) {
  await api.post('/cargos', { cargo: formulario.nombre.trim() });
}

export async function actualizarCargo(id, formulario) {
  await api.patch(`/cargos/${id}`, { cargo: formulario.nombre.trim() });
}
