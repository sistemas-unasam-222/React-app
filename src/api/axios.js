import axios from 'axios';

// Instancia central de axios: todos los componentes que necesiten hablar
// con el backend importan esto en vez de escribir la URL completa cada vez.
// Cuando el backend cambie de puerto/dominio (por ejemplo al desplegarlo),
// solo hay que actualizar `baseURL` aquí.
const api = axios.create({
  baseURL: 'http://localhost:8080/api',
});

export default api;
