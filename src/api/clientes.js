import api from './axios.js';
import { actualizarEmpresa, actualizarPersona, asegurarTercero, listarTerceros } from './terceros.js';

// Clientes (GET/POST /api/clientes). Los datos personales vienen del tercero:
// se cruzan por idtercero con GET /api/terceros. El backend no permite
// eliminar clientes.
export async function listarClientes() {
  const [{ data: clientes }, terceros] = await Promise.all([api.get('/clientes'), listarTerceros()]);
  const porId = new Map(terceros.map((t) => [t.idTercero, t]));
  return clientes.map((c) => {
    const t = porId.get(c.idtercero) ?? {};
    const esEmpresa = Boolean(t.ruc);
    return {
      id: c.idtercero,
      numeroDoc: t.dni || t.ruc || '',
      nombres: esEmpresa ? t.razonSocial : t.nombres,
      apellidoPa: t.apellidoPa ?? '',
      apellidoMa: t.apellidoMa ?? '',
      correo: c.correo ?? t.correo ?? '',
      celular: c.celular ?? t.celular ?? '',
      direccion: t.direccion ?? '',
      historial: c.historial ?? 0,
      categoria: c.categoriaCliente ?? '',
    };
  });
}

export async function crearCliente(formulario) {
  const terceros = await listarTerceros();
  const doc = formulario.numeroDoc.trim();
  const existente = terceros.find((t) => (t.dni || t.ruc) === doc);
  if (existente?.esCliente) throw new Error(`El documento ${doc} ya está registrado como cliente.`);

  const idtercero = await asegurarTercero(
    doc,
    { ...formulario, razonSocial: formulario.nombres },
    terceros
  );
  await api.post('/clientes', { idtercero });
}

export async function actualizarCliente(id, formulario) {
  if (formulario.numeroDoc.trim().length === 11) {
    await actualizarEmpresa(id, { ...formulario, razonSocial: formulario.nombres });
  } else {
    await actualizarPersona(id, formulario);
  }
}
