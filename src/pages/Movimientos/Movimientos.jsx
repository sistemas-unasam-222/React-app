import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconCash, IconArrowRight } from '../../components/icons/icons.jsx';

function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

// Réplica de movimientos.html: ingresos/egresos manuales de caja durante
// el turno actual.
function Movimientos() {
  return (
    <CrudPage
      icon={IconCash}
      colorIcono="#0ea5e9"
      titulo="Movimientos de Caja"
      subtitulo="Historial de movimientos del turno actual"
      prefijoId="MOV"
      campos={[
        { name: 'tipo', label: 'Tipo de Movimiento', type: 'select', options: ['Ingreso', 'Egreso'], required: true },
        { name: 'monto', label: 'Monto S/.', type: 'number', placeholder: '0.00', required: true },
        { name: 'descripcion', label: 'Motivo / Descripción', type: 'textarea', placeholder: 'Ej: Vuelto insuficiente, se agregó efectivo', required: true },
      ]}
      valoresVacios={{ tipo: '', monto: '', descripcion: '', hora: '' }}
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
      datosIniciales={[
        { id: 'MOV-001', hora: '09:15', tipo: 'Ingreso', monto: 100, descripcion: 'Apertura de caja' },
        { id: 'MOV-002', hora: '11:40', tipo: 'Egreso', monto: 25, descripcion: 'Compra de útiles de limpieza' },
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
