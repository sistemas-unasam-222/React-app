import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconTruck, IconCheck, IconClipboard } from '../../components/icons/icons.jsx';
import { actualizarProveedor, crearProveedor, listarProveedores } from '../../api/proveedores.js';

const VALORES_VACIOS = { ruc: '', razonSocial: '', celular: '', direccion: '', correo: '', paginaWeb: '' };

function validarProveedor(f, editando) {
  if (!editando && !/^\d{11}$/.test(f.ruc.trim())) return 'El RUC debe tener 11 dígitos.';
  if (!f.razonSocial.trim()) return 'La razón social es obligatoria.';
  if (!f.correo.trim()) return 'El correo es obligatorio.';
  if (!/^\d{9}$/.test(f.celular.trim())) return 'El celular debe tener 9 dígitos.';
  if (!f.direccion.trim()) return 'La dirección es obligatoria.';
  if (!/^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/.*)?$/.test(f.paginaWeb.trim())) {
    return 'Ingresa una página web válida (ej: www.proveedor.com).';
  }
  return null;
}

// Proveedores conectados al backend (GET/POST/PATCH /api/proveedores + datos
// del tercero en /api/terceros). Se registran con RUC; el backend no permite
// eliminar proveedores.
function Proveedores() {
  return (
    <CrudPage
      icon={IconTruck}
      colorIcono="#334155"
      titulo="Proveedores"
      subtitulo="Gestión de proveedores registrados"
      cargar={listarProveedores}
      crear={crearProveedor}
      actualizar={actualizarProveedor}
      validar={validarProveedor}
      campos={[
        { name: 'ruc', label: 'RUC', placeholder: 'Ej: 20456789123', required: true, maxLength: 11, bloqueadoAlEditar: true },
        { name: 'razonSocial', label: 'Razón social', placeholder: 'Ej: Distribuidora Lima SAC', required: true, maxLength: 85 },
        { name: 'celular', label: 'Celular', placeholder: 'Ej: 987654321', required: true, maxLength: 9 },
        { name: 'direccion', label: 'Dirección', placeholder: 'Ej: Av. Los Próceres 123', required: true, maxLength: 200 },
        { name: 'correo', label: 'Correo', type: 'email', placeholder: 'contacto@proveedor.com', required: true },
        { name: 'paginaWeb', label: 'Página web', placeholder: 'Ej: www.proveedor.com', required: true, maxLength: 80 },
      ]}
      valoresVacios={VALORES_VACIOS}
      columnas={[
        { key: 'ruc', label: 'RUC' },
        { key: 'razonSocial', label: 'Razón social' },
        { key: 'celular', label: 'Celular' },
        { key: 'correo', label: 'Correo' },
        { key: 'paginaWeb', label: 'Página web' },
        { key: 'cantidadCompras', label: 'Compras' },
      ]}
      calcularEstadisticas={(datos) => [
        { icon: IconCheck, color: '#2563eb', value: datos.length, label: 'Total proveedores' },
        {
          icon: IconClipboard,
          color: '#15803d',
          value: datos.filter((d) => d.ruc).length,
          label: 'Con RUC',
        },
      ]}
    />
  );
}

export default Proveedores;
