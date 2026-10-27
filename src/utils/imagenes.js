// Fotos de productos guardadas en Cloudinary. El backend guarda la foto a
// 1200 px como máximo; aquí se pide a Cloudinary una copia del ancho que se
// va a mostrar, en el formato más liviano que acepte el navegador
// (f_auto = WebP/AVIF) y con calidad automática (q_auto). Así la tienda
// descarga unos pocos KB por foto.
//
// Enlaces que no son de Cloudinary (por ejemplo /img/productos/...) se
// devuelven tal cual.
export function imagenOptimizada(url, ancho) {
  if (!url) return url;
  const marca = '/image/upload/';
  const i = url.indexOf(marca);
  if (!url.includes('res.cloudinary.com') || i === -1) return url;
  const corte = i + marca.length;
  return `${url.slice(0, corte)}f_auto,q_auto,c_limit,w_${ancho}/${url.slice(corte)}`;
}

export const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_MB_IMAGEN = 5;

// Validación en el navegador antes de subir (el backend vuelve a validar)
export function validarArchivoImagen(archivo) {
  if (!archivo) return 'Selecciona una imagen.';
  if (!TIPOS_IMAGEN.includes(archivo.type)) return 'La imagen debe ser JPG, PNG o WebP.';
  if (archivo.size > MAX_MB_IMAGEN * 1024 * 1024) return `La imagen no debe pesar más de ${MAX_MB_IMAGEN} MB.`;
  return null;
}
