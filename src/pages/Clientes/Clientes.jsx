import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconUserCircle, IconUser, IconBriefcase } from '../../components/icons/icons.jsx';

// Réplica simplificada de clientes.html (gestión interna, no confundir con
// MiCuenta.jsx que es el panel del propio cliente). El original valida el
// documento en dos pasos (DNI de 8 dígitos = persona natural, RUC de 11 =
// empresa); aquí se simplifica a un solo formulario, pero se conserva esa
// misma regla para las estadísticas.
function Clientes() {
  return (
    <CrudPage
      icon={IconUserCircle}
      colorIcono="#3b82f6"
      titulo="Gestión de Clientes"
      subtitulo="Clientes registrados en el sistema"
      prefijoId="CLI"
      campos={[
        { name: 'numeroDoc', label: 'DNI / RUC', placeholder: 'Ej: 74582136', required: true },
        { name: 'nombres', label: 'Nombres / Razón Social', placeholder: 'Ej: Juan Carlos', required: true },
        { name: 'apellidos', label: 'Apellidos', placeholder: 'Ej: Ramírez Soto' },
        { name: 'celular', label: 'Celular', placeholder: 'Ej: 987654321' },
        { name: 'direccion', label: 'Dirección', placeholder: 'Ej: Jr. Huaraz 200' },
      ]}
      valoresVacios={{ numeroDoc: '', nombres: '', apellidos: '', celular: '', direccion: '' }}
      columnas={[
        { key: 'numeroDoc', label: 'DNI/RUC' },
        {
          key: 'nombres',
          label: 'Cliente',
          render: (fila) => [fila.nombres, fila.apellidos].filter(Boolean).join(' '),
        },
        { key: 'celular', label: 'Celular' },
        { key: 'direccion', label: 'Dirección' },
      ]}
      datosIniciales={[
        {
          id: 'CLI-001',
          numeroDoc: '74582136',
          nombres: 'Juan Carlos',
          apellidos: 'Ramírez Soto',
          celular: '987654321',
          direccion: 'Jr. Huaraz 200, Huaraz',
        },
        {
          id: 'CLI-002',
          numeroDoc: '20601234567',
          nombres: 'Comercial El Progreso SAC',
          apellidos: '',
          celular: '999888777',
          direccion: 'Av. Centenario 450, Huaraz',
        },
      ]}
      calcularEstadisticas={(datos) => [
        { icon: IconUser, color: '#2563eb', value: datos.length, label: 'Total clientes' },
        {
          icon: IconUser,
          color: '#15803d',
          value: datos.filter((d) => String(d.numeroDoc).length === 8).length,
          label: 'Personas naturales',
        },
        {
          icon: IconBriefcase,
          color: '#b45309',
          value: datos.filter((d) => String(d.numeroDoc).length === 11).length,
          label: 'Empresas',
        },
      ]}
    />
  );
}

export default Clientes;
