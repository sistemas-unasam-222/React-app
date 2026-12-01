import { useEffect, useRef, useState } from 'react';
import { IconSearch } from '../icons/icons.jsx';
import { mensajeDeError as mensajeError } from '../../api/errores.js';
import { coincideBusqueda } from '../../utils/busqueda.js';
import { useTituloPagina } from '../../layouts/TituloPagina.jsx';
import './CrudPage.css';

// Encabezado de página (ícono + título + subtítulo), igual al de las
// páginas viejas de gestión (Thymeleaf + calidad.css). Se exporta aparte
// para reusarlo en páginas que no siguen el patrón CRUD genérico (Compras,
// Ventas, Control de Caja, Reportes...).
export function PageHeader({ icon: Icon, color = '#2563eb', title, subtitle }) {
  const contexto = useTituloPagina();
  const setTitulo = contexto?.setTitulo;

  // Dentro del dashboard el título se muestra en la barra superior (Topbar)
  // y aquí no se dibuja nada, para aprovechar el espacio.
  useEffect(() => {
    if (!setTitulo) return undefined;
    setTitulo({ icon: Icon, color, title, subtitle });
    return () => setTitulo(null);
  }, [setTitulo, Icon, color, title, subtitle]);

  if (contexto) return null;

  return (
    <header className="crud__cabecera">
      <div className="crud__icono" style={{ background: `linear-gradient(135deg, ${color}, ${color}cc)` }}>
        <Icon size={26} />
      </div>
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
    </header>
  );
}

// Tarjeta de estadística con borde de color a la izquierda — misma idea que
// .tarjetaUno/.tarjetaDos/etc. de calidad.css, pero con color configurable
// por tarjeta en vez de 4 clases fijas.
export function StatCard({ icon: Icon, color = '#2563eb', bg, value, label }) {
  return (
    <div className="crud__tarjeta" style={{ borderLeftColor: color }}>
      <div className="crud__tarjeta-icono" style={{ background: bg || `${color}1a`, color }}>
        <Icon size={20} />
      </div>
      <div className="crud__tarjeta-cuerpo">
        <span className="crud__tarjeta-valor">{value}</span>
        <span className="crud__tarjeta-label">{label}</span>
      </div>
    </div>
  );
}

// Página de gestión genérica: ícono + título, tarjetas de estadísticas,
// buscador y tabla siempre a la vista; el formulario se abre solo al pulsar
// "Nuevo" o "Editar" (y se cierra al guardar o cancelar). Reproduce el patrón
// que comparten Estado de Producto, Categorías, Calidad, Cargos,
// Proveedores, Clientes, Colaboradores, Productos y Movimientos de Caja en
// la versión Thymeleaf (todas usan la misma hoja de estilos, calidad.css).
//
// Los datos vienen de la API (`cargar`); `crear` y `actualizar` llaman al
// endpoint y luego recargan la tabla. Los errores del backend se muestran en
// el formulario. No hay "Eliminar": regla de negocio, la base no borra datos
// (los registros se desactivan cambiando su estado).
//
// Opciones de los <select>: pueden ser textos ('Audio') o { value, label }.
// Campo con `bloqueadoAlEditar: true`: solo se puede llenar al crear.
function opcionesNormalizadas(opciones = []) {
  return opciones.map((opcion) =>
    typeof opcion === 'object' ? opcion : { value: opcion, label: opcion }
  );
}

function CrudPage({
  icon,
  colorIcono = '#2563eb',
  titulo,
  subtitulo,
  calcularEstadisticas,
  campos,
  columnas,
  valoresVacios,
  validar,
  cargar,
  crear,
  actualizar,
  // Botones propios de una página junto a "Nuevo". Recibe { datos, recargar }.
  accionesExtra,
  // Botones propios de cada fila junto a "Editar". Recibe (fila, recargar).
  accionesFila,
  // (fila) => true para mostrar la fila apagada (ej: usuario deshabilitado)
  esFilaInactiva,
  // (fila) => false para ocultar "Editar" en esa fila (ej: el cargo Dueño)
  filaEditable,
}) {
  // "Nuevo" y "Editar" solo aparecen si la API los ofrece
  const puedeEditar = typeof actualizar === 'function';
  const puedeCrear = typeof crear === 'function';
  const [datos, setDatos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [formulario, setFormulario] = useState(valoresVacios);
  const [editandoId, setEditandoId] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [errorFormulario, setErrorFormulario] = useState('');
  // El formulario solo se muestra al crear o editar; la lista queda arriba
  const [formAbierto, setFormAbierto] = useState(false);
  const formRef = useRef(null);

  async function recargar() {
    setCargando(true);
    setErrorCarga('');
    try {
      setDatos(await cargar());
    } catch (error) {
      setErrorCarga(mensajeError(error));
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    recargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const estadisticas = calcularEstadisticas ? calcularEstadisticas(datos) : [];

  // Un campo puede bloquearse siempre (disabled: true), solo al editar
  // (bloqueadoAlEditar) o según los datos del formulario (disabled: función)
  function campoBloqueado(campo) {
    const editando = editandoId != null;
    if (typeof campo.disabled === 'function') return campo.disabled(formulario, editando);
    return Boolean(campo.disabled) || (campo.bloqueadoAlEditar && editando);
  }

  // Un campo puede completar otros al cambiar: alCambiar(valor, formulario)
  // devuelve los demás valores (ej: al elegir el colaborador, su rol)
  function manejarCambio(nombre, valor) {
    const campo = campos.find((c) => c.name === nombre);
    setFormulario((actual) => {
      const nuevo = { ...actual, [nombre]: valor };
      return campo?.alCambiar ? { ...nuevo, ...campo.alCambiar(valor, nuevo) } : nuevo;
    });
  }

  // Desplaza lo justo para ver el formulario: si ya se ve completo no se
  // mueve; si no, deja el buscador justo debajo de la barra superior fija y
  // el formulario a continuación (sin que la barra tape el título).
  function llevarFormularioALaVista() {
    const form = formRef.current;
    if (!form) return;
    const altoBarra = document.querySelector('.topbar')?.getBoundingClientRect().height ?? 0;
    const margen = altoBarra + 12;
    const caja = form.getBoundingClientRect();
    if (caja.top >= margen && caja.bottom <= window.innerHeight) return;

    const tarjeta = form.closest('.crud__main') ?? form;
    const destino = window.scrollY + tarjeta.getBoundingClientRect().top - margen;
    window.scrollTo({ top: Math.max(0, destino), behavior: 'smooth' });
  }

  // Abre el formulario y lo lleva a la vista, con el foco en el primer campo
  function abrirFormulario() {
    setFormAbierto(true);
    setTimeout(() => {
      llevarFormularioALaVista();
      formRef.current
        ?.querySelector('input:not(:disabled), select:not(:disabled), textarea')
        ?.focus({ preventScroll: true });
    }, 0);
  }

  function manejarNuevo() {
    setFormulario(valoresVacios);
    setEditandoId(null);
    setErrorFormulario('');
    abrirFormulario();
  }

  function manejarCancelar() {
    setFormulario(valoresVacios);
    setEditandoId(null);
    setErrorFormulario('');
    setFormAbierto(false);
  }

  async function manejarGuardar(evento) {
    evento.preventDefault();
    if (validar) {
      const mensaje = validar(formulario, editandoId != null);
      if (mensaje) {
        setErrorFormulario(mensaje);
        return;
      }
    }
    setErrorFormulario('');

    setGuardando(true);
    try {
      if (editandoId != null) await actualizar(editandoId, formulario);
      else await crear(formulario);
      setFormulario(valoresVacios);
      setEditandoId(null);
      setFormAbierto(false);
      await recargar();
    } catch (error) {
      setErrorFormulario(mensajeError(error));
    } finally {
      setGuardando(false);
    }
  }

  function manejarEditar(fila) {
    const { id, ...resto } = fila;
    setFormulario({ ...valoresVacios, ...resto });
    setEditandoId(id);
    setErrorFormulario('');
    abrirFormulario();
  }

  // Búsqueda tolerante: sin tildes, por palabras y aceptando plurales
  const filaCoincide = (fila) => coincideBusqueda(Object.values(fila).join(' '), busqueda);
  const datosFiltrados = busqueda ? datos.filter(filaCoincide) : datos;

  return (
    <div className="crud">
      <PageHeader icon={icon} color={colorIcono} title={titulo} subtitle={subtitulo} />

      {estadisticas.length > 0 && (
        <div className="crud__tarjetas">
          {estadisticas.map((stat) => (
            <StatCard key={stat.label} {...stat} />
          ))}
        </div>
      )}

      <div className="crud__main">
        <div className="crud__seccion crud__busqueda">
          <div className="crud__busqueda-wrap">
            <IconSearch size={16} />
            <input
              type="text"
              placeholder="Buscar…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
          <span className="crud__contador">{datosFiltrados.length} registro(s)</span>
          {accionesExtra?.({ datos, recargar })}
          {puedeCrear && (
            <button type="button" className="crud__btn crud__btn--nuevo" onClick={manejarNuevo}>
              Nuevo
            </button>
          )}
        </div>

        {formAbierto && (
          <form className="crud__seccion crud__formulario" onSubmit={manejarGuardar} ref={formRef}>
            <h2 className="crud__titulo-form">{editandoId != null ? 'Editar registro' : 'Nuevo registro'}</h2>
            <div className="crud__campos">
              {campos.map((campo) => (
                <label className="crud__campo" key={campo.name}>
                  {campo.label}
                  {campo.type === 'select' ? (
                    <select
                      value={formulario[campo.name] ?? ''}
                      onChange={(e) => manejarCambio(campo.name, e.target.value)}
                      required={campo.required}
                      disabled={campoBloqueado(campo)}
                    >
                      <option value="" disabled>
                        Seleccione…
                      </option>
                      {opcionesNormalizadas(
                        typeof campo.options === 'function' ? campo.options(formulario) : campo.options
                      ).map((opcion) => (
                        <option key={opcion.value} value={opcion.value}>
                          {opcion.label}
                        </option>
                      ))}
                    </select>
                  ) : campo.type === 'textarea' ? (
                    <textarea
                      value={formulario[campo.name] ?? ''}
                      onChange={(e) => manejarCambio(campo.name, e.target.value)}
                      placeholder={campo.placeholder}
                      required={campo.required}
                    />
                  ) : (
                    <input
                      type={campo.type || 'text'}
                      value={formulario[campo.name] ?? ''}
                      onChange={(e) => manejarCambio(campo.name, e.target.value)}
                      placeholder={campo.placeholder}
                      required={campo.required}
                      step={campo.type === 'number' ? campo.step || '0.01' : undefined}
                      min={campo.min}
                      maxLength={campo.maxLength}
                      disabled={campoBloqueado(campo)}
                    />
                  )}
                </label>
              ))}
            </div>
            {errorFormulario && <p className="crud__error">{errorFormulario}</p>}
            <div className="crud__botones crud__botones--formulario">
              <button type="submit" className="crud__btn crud__btn--guardar" disabled={guardando}>
                {guardando ? 'Guardando…' : editandoId != null ? 'Actualizar' : 'Guardar'}
              </button>
              <button type="button" className="crud__btn crud__btn--cancelar" onClick={manejarCancelar}>
                Cancelar
              </button>
            </div>
          </form>
        )}

        <div className="crud__tabla-wrap">
          <table>
            <thead>
              <tr>
                {columnas.map((col) => (
                  <th key={col.key}>{col.label}</th>
                ))}
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr className="crud__fila-vacia">
                  <td colSpan={columnas.length + 1}>Cargando…</td>
                </tr>
              ) : errorCarga ? (
                <tr className="crud__fila-vacia">
                  <td colSpan={columnas.length + 1}>
                    <span className="crud__error">{errorCarga}</span>{' '}
                    <button type="button" className="crud__reintentar" onClick={recargar}>
                      Reintentar
                    </button>
                  </td>
                </tr>
              ) : datosFiltrados.length === 0 ? (
                <tr className="crud__fila-vacia">
                  <td colSpan={columnas.length + 1}>
                    {busqueda ? `No hay resultados para "${busqueda}".` : 'Sin registros que mostrar.'}
                  </td>
                </tr>
              ) : (
                datosFiltrados.map((fila) => (
                  <tr
                    key={fila.id}
                    className={
                      [
                        formAbierto && editandoId === fila.id && 'crud__fila--editando',
                        esFilaInactiva?.(fila) && 'crud__fila--inactiva',
                      ]
                        .filter(Boolean)
                        .join(' ') || undefined
                    }
                  >
                    {columnas.map((col) => (
                      <td key={col.key}>{col.render ? col.render(fila) : fila[col.key]}</td>
                    ))}
                    <td className="crud__acciones">
                      {puedeEditar && (filaEditable ? filaEditable(fila) : true) && (
                        <button type="button" onClick={() => manejarEditar(fila)}>
                          Editar
                        </button>
                      )}
                      {accionesFila?.(fila, recargar)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default CrudPage;
