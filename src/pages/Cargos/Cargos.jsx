import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconBriefcase, IconCheck, IconCash } from '../../components/icons/icons.jsx';

function formatearSoles(valor) {
  const numero = Number(valor) || 0;
  return `S/ ${numero.toFixed(2)}`;
}

// Réplica de cargos.html: cargos laborales y su sueldo base, usados luego
// en el selector "Cargo Laboral" del módulo Colaboradores.
function Cargos() {
  return (
    <CrudPage
      icon={IconBriefcase}
      colorIcono="#2563eb"
      titulo="Cargos"
      subtitulo="Gestión de cargos laborales y sueldos base"
      prefijoId="CAR"
      campos={[
        { name: 'nombre', label: 'Nombre del Cargo', placeholder: 'Ej: Cajero', required: true },
        { name: 'sueldo', label: 'Sueldo Mensual S/.', type: 'number', placeholder: '0.00', required: true },
      ]}
      valoresVacios={{ nombre: '', sueldo: '' }}
      columnas={[
        { key: 'nombre', label: 'Cargo Laboral' },
        { key: 'sueldo', label: 'Sueldo Base', render: (fila) => formatearSoles(fila.sueldo) },
      ]}
      datosIniciales={[
        { id: 'CAR-001', nombre: 'Cajero', sueldo: 1200 },
        { id: 'CAR-002', nombre: 'Vendedor', sueldo: 1100 },
        { id: 'CAR-003', nombre: 'Administrador', sueldo: 2000 },
      ]}
      calcularEstadisticas={(datos) => {
        const promedio = datos.length
          ? datos.reduce((suma, d) => suma + (Number(d.sueldo) || 0), 0) / datos.length
          : 0;
        return [
          { icon: IconCheck, color: '#2563eb', value: datos.length, label: 'Total cargos' },
          { icon: IconCash, color: '#b45309', value: formatearSoles(promedio), label: 'Sueldo promedio' },
        ];
      }}
    />
  );
}

export default Cargos;
