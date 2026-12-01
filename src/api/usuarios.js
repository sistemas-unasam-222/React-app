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
    // Habilitado, Deshabilitado (a mano) o el estado de su contrato
    // (Finalizado, Despedido, Renunciado, Sin contrato)
    estado: u.estadoAcceso ?? (u.activo === false ? 'Deshabilitado' : 'Habilitado'),
    // El backend devuelve el nombre del rol: se busca su id para el selector
    idrol: roles.find((r) => r.label === u.rol)?.value ?? '',
  }));
}

export async function crearUsuario(formulario) {
  await api.post('/usuarios', {
    idtercero: Number(formulario.idtercero),
    usuario: formulario.usuario.trim(),
    passwd: formulario.contrasena,
    // El backend toma el rol del cargo del colaborador
  });
}

// Deshabilitar (ya no trabaja aquí) o volver a habilitar. No se borra nada.
export async function cambiarEstadoUsuario(id, activo) {
  await api.patch(`/usuarios/${id}/estado`, { activo });
}

// Solo se cambia la contraseña (el rol sale del cargo en Colaboradores)
export async function actualizarUsuario(id, formulario) {
  if (!formulario.contrasena) return;
  await api.patch(`/usuarios/${id}`, { passwd: formulario.contrasena });
}
