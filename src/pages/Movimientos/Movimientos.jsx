import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconCash, IconArrowRight } from '../../components/icons/icons.jsx';
import { actualizarMovimiento, crearMovimiento, listarMovimientosActuales } from '../../api/caja.js';

function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

function validarMovimiento(f, editando) {
  if (!editando && !f.tipo) return 'Selecciona el tipo de movimiento.';
  if (!editando && !(Number(f.monto) > 0)) return 'El monto debe ser mayor a 0.';
  if (!f.descripcion.trim()) return 'El motivo es obligatorio.';
  return null;
}

// Ingresos/egresos manuales del turno de caja abierto, conectados al backend
// (/api/movimientos-caja). Se guardan como monto positivo (ingreso) o negativo
// (egreso). Solo se puede corregir el motivo; el backend no elimina movimientos.
function Movimientos() {
  return (
    <CrudPage
      icon={IconCash}
      colorIcono="#0ea5e9"
      titulo="Movimientos de Caja"
      subtitulo="Historial de movimientos del turno actual"
      cargar={listarMovimientosActuales}
      crear={crearMovimiento}
      actualizar={actualizarMovimiento}
      validar={validarMovimiento}
      campos={[
        { name: 'tipo', label: 'Tipo de Movimiento', type: 'select', options: ['Ingreso', 'Egreso'], required: true, bloqueadoAlEditar: true },
        { name: 'monto', label: 'Monto S/.', type: 'number', placeholder: '0.00', min: 0, required: true, bloqueadoAlEditar: true },
        { name: 'descripcion', label: 'Motivo / Descripción', type: 'textarea', placeholder: 'Ej: Vuelto insuficiente, se agregó efectivo', required: true },
      ]}
      valoresVacios={{ tipo: '', monto: '', descripcion: '' }}
      columnas={[
        { key: 'hora', label: 'Hora' },
        {
          key: 'tipo',
          label: 'Tipo',
          render: (fila) => (
            <span className={`crud__badge ${fila.tipo === 'Ingreso' ? 'crud__badge--verde' : 'crud__badge--rojo'}`}>
              {fila.tipo}
            </span>
          ),
        },
        { key: 'monto', label: 'Monto', render: (fila) => formatearSoles(fila.monto) },
        { key: 'descripcion', label: 'Descripción' },
      ]}
      calcularEstadisticas={(datos) => [
        {
          icon: IconArrowRight,
          color: '#15803d',
          value: formatearSoles(datos.filter((d) => d.tipo === 'Ingreso').reduce((s, d) => s + Number(d.monto || 0), 0)),
          label: 'Total ingresos',
        },
        {
          icon: IconArrowRight,
          color: '#b91c1c',
          value: formatearSoles(datos.filter((d) => d.tipo === 'Egreso').reduce((s, d) => s + Number(d.monto || 0), 0)),
          label: 'Total egresos',
        },
      ]}
    />
  );
}

export default Movimientos;
