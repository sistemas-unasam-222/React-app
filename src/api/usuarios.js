import api from './axios.js';

// Usuarios del panel (/api/usuarios) y roles (/api/roles). Cada usuario
// pertenece a un colaborador (mismo idtercero). Las contraseñas se envían al
// backend, que las guarda cifradas con BCrypt. No se pueden eliminar.

export async function listarRoles() {
  const { data } = await api.get('/roles');
  return data.map((r) => ({ value: String(r.idRol), label: r.rol }));
}

export async function listarUsuarios(roles = []) {
  const { data } = await api.get('/usuarios');
  return data.map((u) => ({
    id: u.idtercero,
    idtercero: String(u.idtercero),
    usuario: u.usuario,
    nombreCompleto: u.nombreCompleto,
    rol: u.rol,
    // Usuarios creados antes del cambio no traen el dato: están habilitados
    activo: u.activo !== false,
    estado: u.activo === false ? 'Deshabilitado' : 'Habilitado',
    // El backend devuelve el nombre del rol: se busca su id para el selector
    idrol: roles.find((r) => r.label === u.rol)?.value ?? '',
  }));
}

export async function crearUsuario(formulario) {
  await api.post('/usuarios', {
    idtercero: Number(formulario.idtercero),
    usuario: formulario.usuario.trim(),
    passwd: formulario.contrasena,
    idrol: Number(formulario.idrol),
  });
}

// Deshabilitar (ya no trabaja aquí) o volver a habilitar. No se borra nada.
export async function cambiarEstadoUsuario(id, activo) {
  await api.patch(`/usuarios/${id}/estado`, { activo });
}

// Solo se cambian el rol y, si se escribe, la contraseña
export async function actualizarUsuario(id, formulario) {
  await api.patch(`/usuarios/${id}`, {
    idrol: Number(formulario.idrol),
    ...(formulario.contrasena ? { passwd: formulario.contrasena } : {}),
  });
}
