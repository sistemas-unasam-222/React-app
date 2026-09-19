import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconUserGroup, IconCheck, IconUser } from '../../components/icons/icons.jsx';

// Réplica de colaborador.html: personal de la empresa. El cargo se elige
// del mismo catálogo que se gestiona en Cargos.jsx.
function Colaboradores() {
  return (
    <CrudPage
      icon={IconUserGroup}
      colorIcono="#ec4899"
      titulo="Gestión de Colaboradores"
      subtitulo="Personal de Multiservicios Cristian"
      prefijoId="COL"
      campos={[
        { name: 'dni', label: 'DNI', placeholder: 'Ej: 71234567', required: true },
        { name: 'apellidoPaterno', label: 'Apellido Paterno', required: true },
        { name: 'apellidoMaterno', label: 'Apellido Materno', required: true },
        { name: 'nombres', label: 'Nombres', required: true },
        { name: 'celular', label: 'Celular', placeholder: 'Ej: 987654321', required: true },
        { name: 'fechaIngreso', label: 'Fecha de Ingreso', type: 'date' },
        { name: 'direccion', label: 'Dirección' },
        { name: 'cargo', label: 'Cargo Laboral', type: 'select', options: ['Cajero', 'Vendedor', 'Administrador'], required: true },
        { name: 'estado', label: 'Estado', type: 'select', options: ['Activo', 'Inactivo', 'Suspendido'], required: true },
      ]}
      valoresVacios={{
        dni: '',
        apellidoPaterno: '',
        apellidoMaterno: '',
        nombres: '',
        celular: '',
        fechaIngreso: '',
        direccion: '',
        cargo: '',
        estado: '',
      }}
      columnas={[
        { key: 'dni', label: 'DNI' },
        {
          key: 'nombres',
          label: 'Colaborador',
          render: (fila) => `${fila.nombres} ${fila.apellidoPaterno} ${fila.apellidoMaterno}`.trim(),
        },
        { key: 'celular', label: 'Celular' },
        { key: 'cargo', label: 'Cargo' },
        { key: 'estado', label: 'Estado' },
      ]}
      datosIniciales={[
        {
          id: 'COL-001',
          dni: '71234567',
          apellidoPaterno: 'Quispe',
          apellidoMaterno: 'Rosales',
          nombres: 'Cristian',
          celular: '987001122',
          fechaIngreso: '2023-03-01',
          direccion: 'Jr. Comercio 100, Huaraz',
          cargo: 'Administrador',
          estado: 'Activo',
        },
        {
          id: 'COL-002',
          dni: '76543210',
          apellidoPaterno: 'Torres',
          apellidoMaterno: 'Lino',
          nombres: 'María',
          celular: '987002233',
          fechaIngreso: '2024-01-15',
          direccion: 'Av. Raimondi 220, Huaraz',
          cargo: 'Cajero',
          estado: 'Activo',
        },
      ]}
      calcularEstadisticas={(datos) => [
        { icon: IconCheck, color: '#2563eb', value: datos.length, label: 'Total colaboradores' },
        {
          icon: IconUser,
          color: '#15803d',
          value: datos.filter((d) => d.estado === 'Activo').length,
          label: 'Activos',
        },
      ]}
    />
  );
}

export default Colaboradores;
