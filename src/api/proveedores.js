import api from './axios.js';
import { actualizarEmpresa, asegurarTercero, listarTerceros } from './terceros.js';

// Proveedores (GET/POST/PATCH /api/proveedores). Igual que los clientes, los
// datos de contacto están en el tercero. Desde aquí solo se registran
// proveedores con RUC (empresas). El backend no permite eliminar proveedores.
export async function listarProveedores() {
  const [{ data: proveedores }, terceros] = await Promise.all([api.get('/proveedores'), listarTerceros()]);
  const porId = new Map(terceros.map((t) => [t.idTercero, t]));
  return proveedores.map((p) => ({
    id: p.idtercero,
    ruc: p.ruc ?? '',
    razonSocial: p.razonSocial,
    celular: p.celular ?? '',
    correo: p.correo ?? '',
    direccion: porId.get(p.idtercero)?.direccion ?? '',
    paginaWeb: p.paginaWeb ?? '',
    cantidadCompras: p.cantidadCompras ?? 0,
  }));
}

export async function crearProveedor(formulario) {
  const terceros = await listarTerceros();
  const ruc = formulario.ruc.trim();
  const existente = terceros.find((t) => t.ruc === ruc);
  if (existente?.esProveedor) throw new Error(`El RUC ${ruc} ya está registrado como proveedor.`);

  const idtercero = await asegurarTercero(ruc, formulario, terceros);
  await api.post('/proveedores', { idtercero, paginaWeb: formulario.paginaWeb.trim() });
}

export async function actualizarProveedor(id, formulario) {
  // Si no tiene RUC (proveedor persona) solo se puede cambiar la página web
  if (formulario.ruc) await actualizarEmpresa(id, formulario);
  await api.patch(`/proveedores/${id}`, { paginaWeb: formulario.paginaWeb.trim() });
}
