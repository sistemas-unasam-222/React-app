import api from './axios.js';
import { actualizarEmpresa, actualizarPersona } from './terceros.js';

// Clientes (/api/clientes). El backend ya devuelve el documento, nombres y
// dirección de cada cliente, así que no hace falta pedir /api/terceros aparte.
// El backend no permite eliminar clientes.
function adaptarCliente(c) {
  return {
    id: c.idtercero,
    numeroDoc: c.numeroDocumento ?? '',
    nombres: c.nombres ?? c.nombreCompleto ?? '',
    apellidoPa: c.apellidoPa ?? '',
    apellidoMa: c.apellidoMa ?? '',
    correo: c.correo ?? '',
    celular: c.celular ?? '',
    direccion: c.direccion ?? '',
    historial: c.historial ?? 0,
    categoria: c.categoriaCliente ?? '',
  };
}

export async function listarClientes() {
  const { data } = await api.get('/clientes');
  return data.map(adaptarCliente);
}

// Busca un cliente por DNI/RUC directamente en el backend (una sola consulta).
// Devuelve null si ese documento no es cliente.
export async function buscarClientePorDocumento(documento) {
  try {
    const { data } = await api.get(`/clientes/documento/${encodeURIComponent(documento.trim())}`);
    return adaptarCliente(data);
  } catch (error) {
    if (error?.response?.status === 404) return null;
    throw error;
  }
}

// Cliente genérico para ventas sin DNI. El backend lo crea si todavía no existe.
export async function obtenerClienteVarios() {
  const { data } = await api.get('/clientes/varios');
  return adaptarCliente(data);
}

// Registra el cliente en una sola llamada: el backend crea la persona/empresa
// si no existe y la hace cliente. Si ya era cliente, devuelve el existente.
export async function crearCliente(formulario) {
  const { data } = await api.post('/clientes/registro-rapido', {
    documento: formulario.numeroDoc.trim(),
    nombres: formulario.nombres.trim(),
    apellidoPa: formulario.apellidoPa?.trim() ?? '',
    apellidoMa: formulario.apellidoMa?.trim() ?? '',
    celular: formulario.celular.trim(),
    correo: formulario.correo?.trim() ?? '',
    direccion: formulario.direccion?.trim() ?? '',
  });
  return adaptarCliente(data);
}

export async function actualizarCliente(id, formulario) {
  if (formulario.numeroDoc.trim().length === 11) {
    await actualizarEmpresa(id, { ...formulario, razonSocial: formulario.nombres });
  } else {
    await actualizarPersona(id, formulario);
  }
}
