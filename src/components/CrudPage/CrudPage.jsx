import { useState } from 'react';
import { IconSearch } from '../icons/icons.jsx';
import './CrudPage.css';

// Encabezado de página (ícono + título + subtítulo), igual al de las
// páginas viejas de gestión (Thymeleaf + calidad.css). Se exporta aparte
// para reusarlo en páginas que no siguen el patrón CRUD genérico (Compras,
// Ventas, Control de Caja, Reportes...).
export function PageHeader({ icon: Icon, color = '#2563eb', title, subtitle }) {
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
// formulario "DATOS DEL REGISTRO", buscador y tabla. Reproduce el patrón
// que comparten Estado de Producto, Categorías, Calidad, Cargos,
// Proveedores, Clientes, Colaboradores, Productos y Movimientos de Caja en
// la versión Thymeleaf (todas usan la misma hoja de estilos, calidad.css).
//
// Todo es local (useState) por ahora, sin backend — cuando se conecte la
// API real, `datosIniciales` se reemplaza por la respuesta del endpoint y
// `onGuardar`/`onEliminar` pasan a hacer la llamada correspondiente en vez
// de mutar el estado local.
function CrudPage({
  icon,
  colorIcono = '#2563eb',
  titulo,
  subtitulo,
  calcularEstadisticas,
  campos,
  columnas,
  datosIniciales = [],
  valoresVacios,
  prefijoId = 'REG',
  validar,
}) {
  const [datos, setDatos] = useState(datosIniciales);
  const [formulario, setFormulario] = useState(valoresVacios);
  const [editandoId, setEditandoId] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [errorFormulario, setErrorFormulario] = useState('');

  const estadisticas = calcularEstadisticas ? calcularEstadisticas(datos) : [];

  function manejarCambio(nombre, valor) {
    setFormulario((actual) => ({ ...actual, [nombre]: valor }));
  }

  function manejarNuevo() {
    setFormulario(valoresVacios);
    setEditandoId(null);
    setErrorFormulario('');
  }

  function manejarCancelar() {
    setFormulario(valoresVacios);
    setEditandoId(null);
    setErrorFormulario('');
  }

  function manejarGuardar(evento) {
    evento.preventDefault();
    if (validar) {
      const mensaje = validar(formulario, editandoId != null);
      if (mensaje) {
        setErrorFormulario(mensaje);
        return;
      }
    }
    setErrorFormulario('');
    if (editandoId != null) {
      setDatos((actual) =>
        actual.map((fila) => (fila.id === editandoId ? { ...fila, ...formulario } : fila))
      );
    } else {
      const nuevoId = `${prefijoId}-${String(datos.length + 1).padStart(3, '0')}`;
      setDatos((actual) => [...actual, { id: nuevoId, ...formulario }]);
    }
    setFormulario(valoresVacios);
    setEditandoId(null);
  }

  function manejarEditar(fila) {
    const { id, ...resto } = fila;
    setFormulario({ ...valoresVacios, ...resto });
    setEditandoId(id);
  }

  function manejarEliminar(id) {
    if (!window.confirm('¿Eliminar este registro?')) return;
    setDatos((actual) => actual.filter((fila) => fila.id !== id));
    if (editandoId === id) manejarCancelar();
  }

  const filaCoincide = (fila) =>
    Object.values(fila).join(' ').toLowerCase().includes(busqueda.toLowerCase());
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
        <form className="crud__seccion" onSubmit={manejarGuardar}>
          <h2 className="crud__titulo-form">Datos del registro</h2>
          <div className="crud__campos">
            {campos.map((campo) => (
              <label className="crud__campo" key={campo.name}>
                {campo.label}
                {campo.type === 'select' ? (
                  <select
                    value={formulario[campo.name] ?? ''}
                    onChange={(e) => manejarCambio(campo.name, e.target.value)}
                    required={campo.required}
                  >
                    <option value="" disabled>
                      Seleccione…
                    </option>
                    {campo.options.map((opcion) => (
                      <option key={opcion} value={opcion}>
                        {opcion}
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
                    disabled={campo.disabled}
                  />
                )}
              </label>
            ))}
          </div>
          {errorFormulario && <p className="crud__error">{errorFormulario}</p>}
        </form>

        <div className="crud__seccion crud__botones">
          <button type="button" className="crud__btn crud__btn--nuevo" onClick={manejarNuevo}>
            Nuevo
          </button>
          <button type="submit" className="crud__btn crud__btn--guardar" onClick={manejarGuardar}>
            {editandoId != null ? 'Actualizar' : 'Guardar'}
          </button>
          <button type="button" className="crud__btn crud__btn--cancelar" onClick={manejarCancelar}>
            Cancelar
          </button>
        </div>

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
        </div>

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
              {datosFiltrados.length === 0 ? (
                <tr className="crud__fila-vacia">
                  <td colSpan={columnas.length + 1}>Sin registros que mostrar.</td>
                </tr>
              ) : (
                datosFiltrados.map((fila) => (
                  <tr key={fila.id}>
                    {columnas.map((col) => (
                      <td key={col.key}>{col.render ? col.render(fila) : fila[col.key]}</td>
                    ))}
                    <td className="crud__acciones">
                      <button type="button" onClick={() => manejarEditar(fila)}>
                        Editar
                      </button>
                      <button type="button" className="crud__accion-eliminar" onClick={() => manejarEliminar(fila.id)}>
                        Eliminar
                      </button>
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
