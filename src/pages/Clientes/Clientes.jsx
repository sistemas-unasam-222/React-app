import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconUserCircle, IconUser, IconBriefcase } from '../../components/icons/icons.jsx';
import { actualizarCliente, crearCliente, listarClientes } from '../../api/clientes.js';
import { DIRECCION_PREDETERMINADA, SIN_DATO, esCelularGenerico } from '../../utils/clienteRapido.js';

const VALORES_VACIOS = {
  numeroDoc: '',
  nombres: '',
  apellidoPa: '',
  apellidoMa: '',
  correo: '',
  celular: '',
  direccion: DIRECCION_PREDETERMINADA,
};

// Dato opcional que el cliente no dio: se muestra en gris, nunca en blanco
function SinDato({ titulo }) {
  return (
    <span style={{ color: '#94a3b8', fontStyle: 'italic' }} title={titulo}>
      {SIN_DATO}
    </span>
  );
}

// El documento define el tipo: DNI de 8 dígitos = persona natural, RUC de
// 11 = empresa (en ese caso "Nombres" es la razón social y no hay apellidos).
function validarCliente(f, editando) {
  const doc = f.numeroDoc.trim();
  if (!editando && !/^(\d{8}|\d{11})$/.test(doc)) return 'Ingresa un DNI de 8 dígitos o un RUC de 11 dígitos.';
  if (!f.nombres.trim()) return 'El nombre o razón social es obligatorio.';
  if (doc.length === 8 && (!f.apellidoPa.trim() || !f.apellidoMa.trim())) {
    return 'Los apellidos paterno y materno son obligatorios para una persona.';
  }
  // Celular, correo y dirección son opcionales (el backend los guarda como null si van vacíos)
  if (f.correo.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo.trim())) return 'El correo no es válido.';
  if (f.celular.trim() && !/^\d{9}$/.test(f.celular.trim())) return 'El celular debe tener 9 dígitos.';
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
        { name: 'correo', label: 'Correo (opcional)', type: 'email', placeholder: 'cliente@correo.com' },
        { name: 'celular', label: 'Celular (opcional)', placeholder: 'Ej: 987654321', maxLength: 9 },
        { name: 'direccion', label: 'Dirección (opcional)', placeholder: 'Ej: Jr. Huaraz 200', maxLength: 200 },
      ]}
      valoresVacios={VALORES_VACIOS}
      columnas={[
        { key: 'numeroDoc', label: 'DNI/RUC' },
        {
          key: 'nombres',
          label: 'Cliente',
          render: (fila) => [fila.nombres, fila.apellidoPa, fila.apellidoMa].filter(Boolean).join(' '),
        },
        {
          key: 'celular',
          label: 'Celular',
          // Sin celular: vacío, o el genérico 999999999 de registros antiguos
          render: (fila) =>
            esCelularGenerico(fila.celular) ? <SinDato titulo="Cliente registrado sin celular" /> : fila.celular,
        },
        {
          key: 'correo',
          label: 'Correo',
          render: (fila) => fila.correo || <SinDato titulo="Cliente registrado sin correo" />,
        },
        {
          key: 'direccion',
          label: 'Dirección',
          render: (fila) => fila.direccion || <SinDato titulo="Cliente registrado sin dirección" />,
        },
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
        {
          icon: IconUser,
          color: '#64748b',
          value: datos.filter((d) => esCelularGenerico(d.celular)).length,
          label: 'Sin celular',
        },
      ]}
    />
  );
}

export default Clientes;
