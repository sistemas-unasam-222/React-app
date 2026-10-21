// Búsqueda tolerante, compartida por los buscadores del panel y la tienda:
// - sin importar tildes ni mayúsculas ("audifono" encuentra "Audífono");
// - por palabras sueltas en cualquier orden ("jbl parlante" encuentra
//   "PARLANTE JBL GO4");
// - acepta plurales ("parlantes" encuentra "PARLANTE", "cargadores" encuentra
//   "CARGADOR").

export function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

// Formas de una palabra a probar: tal cual y, si parece plural, en singular
function variantes(palabra) {
  const formas = [palabra];
  if (palabra.length > 4 && palabra.endsWith('es')) formas.push(palabra.slice(0, -2));
  if (palabra.length > 3 && palabra.endsWith('s')) formas.push(palabra.slice(0, -1));
  return formas;
}

// true si TODAS las palabras de la consulta aparecen en el texto
export function coincideBusqueda(texto, consulta) {
  const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return true;
  const contenido = normalizar(texto);
  return palabras.every((palabra) => variantes(palabra).some((forma) => contenido.includes(forma)));
}
