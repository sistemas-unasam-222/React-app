import axios from 'axios';
import { cerrarSesion, obtenerSesion } from '../auth/sesion.js';
import { RUTAS } from '../rutas.js';

// Instancia central de axios: todos los componentes que necesiten hablar
// con el backend importan esto en vez de escribir la URL completa cada vez.
// En desarrollo se usa '/api' y el proxy de Vite (vite.config.js) lo reenvía
// al backend en localhost:8080. Al desplegar, definir VITE_API_URL con la URL
// real del backend (ej: https://mi-backend.com/api).
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

// Cada petición lleva el token del usuario logueado
api.interceptors.request.use((config) => {
  const sesion = obtenerSesion();
  if (sesion?.token) config.headers.Authorization = `Bearer ${sesion.token}`;
  return config;
});

// 401 = sin sesión o token vencido: se cierra la sesión y se vuelve al login
// (salvo en el propio login, donde 401 significa contraseña incorrecta).
api.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    const esLogin = error?.config?.url?.includes('/auth/login');
    if (error?.response?.status === 401 && !esLogin && window.location.pathname.startsWith(RUTAS.inicio)) {
      cerrarSesion();
      const volverA = encodeURIComponent(window.location.pathname);
      window.location.assign(`${RUTAS.login}?volver=${volverA}`);
    }
    return Promise.reject(error);
  }
);

export default api;
