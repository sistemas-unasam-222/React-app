import { useEffect, useRef, useState } from 'react';
import { subirImagenProducto } from '../../api/productos.js';
import { mensajeDeError } from '../../api/errores.js';
import { imagenOptimizada, TIPOS_IMAGEN, validarArchivoImagen } from '../../utils/imagenes.js';
import { IconBox } from '../../components/icons/icons.jsx';
import './FotoProducto.css';

// Celda "Foto" de la tabla de Productos: miniatura + botón para subir o
// cambiar la foto. Mientras sube se ve la vista previa del archivo elegido;
// al terminar, la foto ya guardada en Cloudinary.
function FotoProducto({ idProducto, nombre, imagen }) {
  // Foto recién subida en esta pantalla (mientras la tabla no se recargue)
  const [subida, setSubida] = useState(null);
  const [vistaPrevia, setVistaPrevia] = useState(null);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  // Libera la vista previa local cuando ya no se usa
  useEffect(() => () => vistaPrevia && URL.revokeObjectURL(vistaPrevia), [vistaPrevia]);

  async function manejarArchivo(event) {
    const archivo = event.target.files?.[0];
    event.target.value = ''; // permite volver a elegir el mismo archivo
    if (!archivo) return;

    const problema = validarArchivoImagen(archivo);
    if (problema) {
      setError(problema);
      return;
    }
    setError('');
    setVistaPrevia(URL.createObjectURL(archivo));
    setSubiendo(true);
    try {
      const producto = await subirImagenProducto(idProducto, archivo);
      setSubida(producto.imagen);
      setVistaPrevia(null);
    } catch (err) {
      setVistaPrevia(null);
      setError(mensajeDeError(err, 'No se pudo subir la imagen.'));
    } finally {
      setSubiendo(false);
    }
  }

  const url = subida ?? imagen;
  const mostrar = vistaPrevia || imagenOptimizada(url, 96);

  return (
    <div className="foto-producto">
      <div className={`foto-producto__marco ${subiendo ? 'foto-producto__marco--subiendo' : ''}`}>
        {mostrar ? <img src={mostrar} alt={nombre} loading="lazy" /> : <IconBox size={20} />}
      </div>
      <button
        type="button"
        className="foto-producto__boton"
        onClick={() => inputRef.current?.click()}
        disabled={subiendo}
      >
        {subiendo ? 'Subiendo…' : url ? 'Cambiar' : 'Subir foto'}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={TIPOS_IMAGEN.join(',')}
        hidden
        onChange={manejarArchivo}
      />
      {error && (
        <span className="foto-producto__error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

export default FotoProducto;
