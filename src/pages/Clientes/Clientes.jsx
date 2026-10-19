import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconUserCircle, IconUser, IconBriefcase } from '../../components/icons/icons.jsx';
import { actualizarCliente, crearCliente, listarClientes } from '../../api/clientes.js';

const VALORES_VACIOS = {
  numeroDoc: '',
  nombres: '',
  apellidoPa: '',
  apellidoMa: '',
  correo: '',
  celular: '',
  direccion: '',
};

// El documento define el tipo: DNI de 8 dígitos = persona natural, RUC de
// 11 = empresa (en ese caso "Nombres" es la razón social y no hay apellidos).
function validarCliente(f, editando) {
  const doc = f.numeroDoc.trim();
  if (!editando && !/^(\d{8}|\d{11})$/.test(doc)) return 'Ingresa un DNI de 8 dígitos o un RUC de 11 dígitos.';
  if (!f.nombres.trim()) return 'El nombre o razón social es obligatorio.';
  if (doc.length === 8 && (!f.apellidoPa.trim() || !f.apellidoMa.trim())) {
    return 'Los apellidos paterno y materno son obligatorios para una persona.';
  }
  if (!f.correo.trim()) return 'El correo es obligatorio.';
  if (!/^\d{9}$/.test(f.celular.trim())) return 'El celular debe tener 9 dígitos.';
  if (!f.direccion.trim()) return 'La dirección es obligatoria.';
  return null;
}

// Gestión de clientes conectada al backend (GET/POST /api/clientes + datos
// del tercero en /api/terceros). El backend no permite eliminar clientes.
function Clientes() {
  return (
    <CrudPage
      icon={IconUserCircle}
      colorIcono="#3b82f6"
      titulo="Gestión de Clientes"
      subtitulo="Clientes registrados en el sistema"
      cargar={listarClientes}
      crear={crearCliente}
      actualizar={actualizarCliente}
      validar={validarCliente}
      campos={[
        { name: 'numeroDoc', label: 'DNI / RUC', placeholder: 'Ej: 74582136', required: true, maxLength: 11, bloqueadoAlEditar: true },
        { name: 'nombres', label: 'Nombres / Razón Social', placeholder: 'Ej: Juan Carlos', required: true, maxLength: 85 },
        { name: 'apellidoPa', label: 'Apellido paterno', placeholder: 'Ej: Ramírez', maxLength: 45 },
        { name: 'apellidoMa', label: 'Apellido materno', placeholder: 'Ej: Soto', maxLength: 45 },
        { name: 'correo', label: 'Correo', type: 'email', placeholder: 'cliente@correo.com', required: true },
        { name: 'celular', label: 'Celular', placeholder: 'Ej: 987654321', required: true, maxLength: 9 },
        { name: 'direccion', label: 'Dirección', placeholder: 'Ej: Jr. Huaraz 200', required: true, maxLength: 200 },
      ]}
      valoresVacios={VALORES_VACIOS}
      columnas={[
        { key: 'numeroDoc', label: 'DNI/RUC' },
        {
          key: 'nombres',
          label: 'Cliente',
          render: (fila) => [fila.nombres, fila.apellidoPa, fila.apellidoMa].filter(Boolean).join(' '),
        },
        { key: 'celular', label: 'Celular' },
        { key: 'direccion', label: 'Dirección' },
        { key: 'categoria', label: 'Categoría' },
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
