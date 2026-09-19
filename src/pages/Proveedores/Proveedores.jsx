import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconTruck, IconCheck, IconClipboard } from '../../components/icons/icons.jsx';

// Réplica de proveedores.html.
function Proveedores() {
  return (
    <CrudPage
      icon={IconTruck}
      colorIcono="#334155"
      titulo="Proveedores"
      subtitulo="Gestión de proveedores registrados"
      prefijoId="PRV"
      campos={[
        { name: 'tipoDoc', label: 'Tipo de documento', type: 'select', options: ['RUC', 'DNI'], required: true },
        { name: 'numeroDoc', label: 'Número de documento', placeholder: 'Ej: 20456789123', required: true },
        { name: 'razonSocial', label: 'Razón social', placeholder: 'Ej: Distribuidora Lima SAC', required: true },
        { name: 'telefono', label: 'Teléfono', placeholder: 'Ej: 987654321' },
        { name: 'direccion', label: 'Dirección', placeholder: 'Ej: Av. Los Próceres 123' },
        { name: 'correo', label: 'Correo', type: 'email', placeholder: 'contacto@proveedor.com' },
      ]}
      valoresVacios={{ tipoDoc: '', numeroDoc: '', razonSocial: '', telefono: '', direccion: '', correo: '' }}
      columnas={[
        { key: 'tipoDoc', label: 'Tipo doc.' },
        { key: 'numeroDoc', label: 'N° documento' },
        { key: 'razonSocial', label: 'Razón social' },
        { key: 'telefono', label: 'Teléfono' },
        { key: 'correo', label: 'Correo' },
      ]}
      datosIniciales={[
        {
          id: 'PRV-001',
          tipoDoc: 'RUC',
          numeroDoc: '20456789123',
          razonSocial: 'Distribuidora Electro Lima SAC',
          telefono: '014567890',
          direccion: 'Av. Los Próceres 123, Lima',
          correo: 'ventas@electrolima.pe',
        },
        {
          id: 'PRV-002',
          tipoDoc: 'RUC',
          numeroDoc: '20678912345',
          razonSocial: 'Importaciones Tech Perú EIRL',
          telefono: '016789012',
          direccion: 'Jr. Las Malvinas 456, Lima',
          correo: 'contacto@techperu.pe',
        },
      ]}
      calcularEstadisticas={(datos) => [
        { icon: IconCheck, color: '#2563eb', value: datos.length, label: 'Total proveedores' },
        {
          icon: IconClipboard,
          color: '#15803d',
          value: datos.filter((d) => d.tipoDoc === 'RUC').length,
          label: 'Con RUC',
        },
      ]}
    />
  );
}

export default Proveedores;
