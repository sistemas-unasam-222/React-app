import api from './axios.js';
import { cerrarSesion, guardarSesion } from '../auth/sesion.js';

// Login del personal: el backend valida usuario y contraseña (BCrypt) y
// devuelve un token JWT con el rol. Se guarda para las siguientes peticiones.
export async function iniciarSesion(usuario, passwd) {
  const { data } = await api.post('/auth/login', { usuario: usuario.trim(), passwd });
  guardarSesion(data);
  return data;
}

export function salir() {
  cerrarSesion();
}
