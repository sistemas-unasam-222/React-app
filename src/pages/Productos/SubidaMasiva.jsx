import { useEffect, useRef, useState } from 'react';
import { subirImagenProducto } from '../../api/productos.js';
import { mensajeDeError } from '../../api/errores.js';
import { normalizar } from '../../utils/busqueda.js';
import { TIPOS_IMAGEN, validarArchivoImagen } from '../../utils/imagenes.js';
import './SubidaMasiva.css';

// Fotos que se suben a la vez (más rápido que de una en una, sin saturar
// al backend ni a Cloudinary)
const EN_PARALELO = 3;

// "ADAPTADOR-OTG-TCD0611-ROMAX.jpg" y "ADAPTADOR OTG TCD0611 ROMAX" quedan
// iguales: sin extensión, tildes, mayúsculas, espacios, guiones ni símbolos.
function clave(texto) {
  return normalizar(texto).replace(/[^a-z0-9]/g, '');
}

function sinExtension(nombreArchivo) {
  return nombreArchivo.replace(/\.[^.]+$/, '');
}

// Relaciona cada archivo con un producto por su código (P0085.jpg) o por su
// nombre (USB-KINGSTON-32-GB.jpg). Devuelve una fila por archivo con el
// producto encontrado o el motivo por el que se omite.
function emparejar(archivos, productos) {
  const porClave = new Map();
  for (const p of productos) {
    for (const k of new Set([clave(p.idproducto), clave(p.nombre)])) {
      if (!k) continue;
      const lista = porClave.get(k) ?? [];
      lista.push(p);
      porClave.set(k, lista);
    }
  }

  const usados = new Set();
  return archivos
    .map((archivo) => {
      const fila = { archivo, producto: null, problema: null, estado: 'pendiente', mensaje: '' };
      const invalido = validarArchivoImagen(archivo);
      if (invalido) return { ...fila, problema: invalido };

      const candidatos = porClave.get(clave(sinExtension(archivo.name))) ?? [];
      if (candidatos.length === 0) return { ...fila, problema: 'No coincide con ningún producto' };
      if (candidatos.length > 1) {
        return { ...fila, problema: `Coincide con ${candidatos.length} productos: renómbrala con el código` };
      }
      const producto = candidatos[0];
      if (usados.has(producto.idproducto)) {
        return { ...fila, problema: `Otra foto ya está asignada a ${producto.idproducto}` };
      }
      usados.add(producto.idproducto);
      return { ...fila, producto };
    })
    .sort((a, b) => Number(Boolean(a.problema)) - Number(Boolean(b.problema)));
}

// Botón "Subir varias fotos" de la página Productos: elige muchas fotos a
// la vez, muestra con qué producto se relaciona cada una y, al confirmar,
// las sube (cada una por POST /api/productos/{id}/imagen).
function SubidaMasiva({ productos, alTerminar }) {
  const inputRef = useRef(null);
  const [filas, setFilas] = useState(null); // null = ventana cerrada
  const [fase, setFase] = useState('revision'); // revision | subiendo | listo
  const [reemplazar, setReemplazar] = useState(true);

  const validas = filas?.filter((f) => f.producto && (reemplazar || !f.producto.imagen)) ?? [];
  const omitidas = filas?.filter((f) => f.problema) ?? [];
  const terminadas = filas?.filter((f) => f.estado === 'ok' || f.estado === 'error').length ?? 0;
  const conError = filas?.filter((f) => f.estado === 'error') ?? [];
  const subidas = filas?.filter((f) => f.estado === 'ok').length ?? 0;

  function manejarArchivos(event) {
    const archivos = [...(event.target.files ?? [])];
    event.target.value = '';
    if (archivos.length === 0) return;
    setFase('revision');
    setFilas(emparejar(archivos, productos));
  }

  function actualizarFila(archivo, cambios) {
    setFilas((actual) => actual.map((f) => (f.archivo === archivo ? { ...f, ...cambios } : f)));
  }

  async function subirTodas() {
    setFase('subiendo');
    const cola = [...validas];
    async function trabajador() {
      while (cola.length > 0) {
        const fila = cola.shift();
        actualizarFila(fila.archivo, { estado: 'subiendo' });
        try {
          await subirImagenProducto(fila.producto.idproducto, fila.archivo);
          actualizarFila(fila.archivo, { estado: 'ok' });
        } catch (error) {
          actualizarFila(fila.archivo, { estado: 'error', mensaje: mensajeDeError(error, 'No se pudo subir') });
        }
      }
    }
    await Promise.all(Array.from({ length: EN_PARALELO }, trabajador));
    setFase('listo');
  }

  function cerrar() {
    if (fase === 'subiendo') return;
    const huboCambios = fase === 'listo';
    setFilas(null);
    if (huboCambios) alTerminar?.();
  }

  // Esc cierra la ventana (salvo mientras sube)
  useEffect(() => {
    if (!filas) return undefined;
    const alPresionar = (e) => e.key === 'Escape' && cerrar();
    window.addEventListener('keydown', alPresionar);
    return () => window.removeEventListener('keydown', alPresionar);
  });

  function textoEstado(fila) {
    if (fila.problema) return fila.problema;
    if (fila.estado === 'ok') return 'Subida';
    if (fila.estado === 'error') return fila.mensaje;
    if (fila.estado === 'subiendo') return 'Subiendo…';
    if (!reemplazar && fila.producto.imagen) return 'Ya tiene foto: se omite';
    return fila.producto.imagen ? 'Reemplaza la foto actual' : 'Lista para subir';
  }

  function claseFila(fila) {
    if (fila.problema || fila.estado === 'error') return 'subida-masiva__fila--mal';
    if (fila.estado === 'ok') return 'subida-masiva__fila--ok';
    if (!reemplazar && fila.producto.imagen) return 'subida-masiva__fila--omitida';
    return '';
  }

  return (
    <>
      <button type="button" className="crud__btn subida-masiva__abrir" onClick={() => inputRef.current?.click()}>
        Subir varias fotos
      </button>
      <input ref={inputRef} type="file" accept={TIPOS_IMAGEN.join(',')} multiple hidden onChange={manejarArchivos} />

      {filas && (
        <div className="subida-masiva__fondo" onMouseDown={(e) => e.target === e.currentTarget && cerrar()}>
          <div className="subida-masiva" role="dialog" aria-modal="true" aria-labelledby="subida-masiva-titulo">
            <header className="subida-masiva__cabecera">
              <h2 id="subida-masiva-titulo">Subir varias fotos</h2>
              <p>
                {filas.length} archivo(s) · <strong>{validas.length}</strong> para subir
                {omitidas.length > 0 && <> · {omitidas.length} sin producto</>}
              </p>
            </header>

            {fase !== 'revision' && (
              <div className="subida-masiva__progreso" aria-live="polite">
                <div className="subida-masiva__barra">
                  <span style={{ width: `${validas.length ? (terminadas / validas.length) * 100 : 100}%` }} />
                </div>
                <span>
                  {fase === 'subiendo'
                    ? `Subiendo ${terminadas} de ${validas.length}…`
                    : `Listo: ${subidas} subida(s)${conError.length ? `, ${conError.length} con error` : ''}.`}
                </span>
              </div>
            )}

            <div className="subida-masiva__lista">
              <table>
                <thead>
                  <tr>
                    <th>Archivo</th>
                    <th>Producto</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {filas.map((fila) => (
                    <tr key={`${fila.archivo.name}-${fila.archivo.lastModified}-${fila.archivo.size}`} className={claseFila(fila)}>
                      <td className="subida-masiva__archivo">{fila.archivo.name}</td>
                      <td>{fila.producto ? `${fila.producto.idproducto} · ${fila.producto.nombre}` : '—'}</td>
                      <td>{textoEstado(fila)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <footer className="subida-masiva__pie">
              {fase === 'revision' && (
                <label className="subida-masiva__opcion">
                  <input type="checkbox" checked={reemplazar} onChange={(e) => setReemplazar(e.target.checked)} />
                  Reemplazar las fotos que ya existen
                </label>
              )}
              <div className="subida-masiva__botones">
                {fase === 'revision' && (
                  <button
                    type="button"
                    className="crud__btn crud__btn--guardar"
                    onClick={subirTodas}
                    disabled={validas.length === 0}
                  >
                    Subir {validas.length} foto(s)
                  </button>
                )}
                <button type="button" className="crud__btn crud__btn--cancelar" onClick={cerrar} disabled={fase === 'subiendo'}>
                  {fase === 'listo' ? 'Cerrar' : 'Cancelar'}
                </button>
              </div>
            </footer>
          </div>
        </div>
      )}
    </>
  );
}

export default SubidaMasiva;
