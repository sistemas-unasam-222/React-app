import api from './axios.js';
import { guardarSesion } from '../auth/sesion.js';

// Login del personal: el backend valida usuario y contraseña (BCrypt) y
// devuelve un token JWT con el rol. Se guarda para las siguientes peticiones.
export async function iniciarSesion(usuario, passwd) {
  const { data } = await api.post('/auth/login', { usuario: usuario.trim(), passwd });
  guardarSesion(data);
  return data;
}

// Comprueba con el backend que el token guardado siga sirviendo. Si no (401),
// el interceptor de axios cierra la sesión y lleva al login.
export async function verificarSesion() {
  await api.get('/auth/sesion');
}
