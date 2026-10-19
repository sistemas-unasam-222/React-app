import api from './axios.js';

// Terceros: en el backend, clientes y proveedores no guardan sus datos
// personales; apuntan a un "tercero" (persona con DNI o empresa con RUC).
// Para registrar un cliente/proveedor primero se asegura que exista su
// tercero y luego se crea el rol con su idtercero.

export async function listarTerceros() {
  const { data } = await api.get('/terceros');
  return data;
}

function documentoDe(tercero) {
  return tercero.dni || tercero.ruc || '';
}

// Devuelve el idTercero del documento (DNI de 8 o RUC de 11 dígitos). Si ya
// existe como tercero (por ejemplo, un proveedor que ahora también es
// cliente) lo reutiliza; si no, lo crea.
export async function asegurarTercero(documento, datos, terceros) {
  const doc = documento.trim();
  const existente = terceros.find((t) => documentoDe(t) === doc);
  if (existente) return existente.idTercero;

  if (doc.length === 11) {
    const { data } = await api.post('/terceros/empresas', {
      ruc: doc,
      razonSocial: datos.razonSocial.trim(),
      correo: datos.correo.trim(),
      celular: datos.celular.trim(),
      direccion: datos.direccion.trim(),
    });
    return data.idTercero;
  }
  const { data } = await api.post('/terceros/personas', {
    dni: doc,
    nombres: datos.nombres.trim(),
    apellidoPa: datos.apellidoPa.trim(),
    apellidoMa: datos.apellidoMa.trim(),
    correo: datos.correo.trim(),
    celular: datos.celular.trim(),
    direccion: datos.direccion.trim(),
  });
  return data.idTercero;
}

export async function actualizarEmpresa(id, datos) {
  await api.patch(`/terceros/empresas/${id}`, {
    razonSocial: datos.razonSocial.trim(),
    correo: datos.correo.trim(),
    celular: datos.celular.trim(),
    direccion: datos.direccion.trim(),
  });
}

export async function actualizarPersona(id, datos) {
  await api.patch(`/terceros/personas/${id}`, {
    nombres: datos.nombres.trim(),
    apellidoPa: datos.apellidoPa.trim(),
    apellidoMa: datos.apellidoMa.trim(),
    correo: datos.correo.trim(),
    celular: datos.celular.trim(),
    direccion: datos.direccion.trim(),
  });
}
