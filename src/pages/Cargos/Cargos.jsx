import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconBriefcase, IconCheck } from '../../components/icons/icons.jsx';
import { actualizarCargo, crearCargo, listarCargos } from '../../api/cargos.js';
import { normalizar } from '../../utils/busqueda.js';

function validarCargo(f) {
  if (!f.nombre.trim()) return 'El nombre del cargo es obligatorio.';
  if (f.nombre.trim().length > 45) return 'El nombre no puede pasar de 45 caracteres.';
  return null;
}

// Cargos laborales conectados al backend (GET/POST/PATCH /api/cargos), usados
// luego en el selector "Cargo Laboral" del módulo Colaboradores. El backend no
// guarda sueldo base ni permite eliminar cargos.
function Cargos() {
  return (
    <CrudPage
      icon={IconBriefcase}
      colorIcono="#2563eb"
      titulo="Cargos"
      subtitulo="Gestión de cargos laborales"
      cargar={listarCargos}
      crear={crearCargo}
      actualizar={actualizarCargo}
      validar={validarCargo}
      campos={[
        { name: 'nombre', label: 'Nombre del Cargo', placeholder: 'Ej: Cajero', required: true, maxLength: 45 },
      ]}
      valoresVacios={{ nombre: '' }}
      // El cargo del dueño del negocio es fijo (el backend tampoco lo deja editar)
      filaEditable={(fila) => normalizar(fila.nombre) !== 'dueno'}
      columnas={[
        { key: 'id', label: 'Código' },
        { key: 'nombre', label: 'Cargo Laboral' },
      ]}
      calcularEstadisticas={(datos) => [
        { icon: IconCheck, color: '#2563eb', value: datos.length, label: 'Total cargos' },
      ]}
    />
  );
}

export default Cargos;
