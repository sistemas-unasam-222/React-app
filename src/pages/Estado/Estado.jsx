import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconClipboard, IconCheck, IconBox } from '../../components/icons/icons.jsx';
import { listarEstadosAdmin } from '../../api/clasificaciones.js';
import { claseBadgeEstado } from '../../utils/badges.js';

// Estados de producto conectados al backend (GET /api/estado-producto). El
// backend solo permite consultarlos: no se pueden crear, editar ni eliminar.
function Estado() {
  return (
    <CrudPage
      icon={IconClipboard}
      colorIcono="#15803d"
      titulo="Estado de Producto"
      subtitulo="Gestión de estados disponibles para los productos"
      cargar={listarEstadosAdmin}
      campos={[{ name: 'estado', label: 'Estado', placeholder: 'Ej: Disponible', required: true }]}
      valoresVacios={{ estado: '' }}
      columnas={[
        {
          key: 'estado',
          label: 'Estado',
          render: (fila) => <span className={`crud__badge ${claseBadgeEstado(fila.estado)}`}>{fila.estado}</span>,
        },
        { key: 'productos', label: 'Productos' },
      ]}
      calcularEstadisticas={(datos) => [
        { icon: IconCheck, color: '#2563eb', value: datos.length, label: 'Total estados' },
        {
          icon: IconBox,
          color: '#15803d',
          value: datos.filter((d) => Number(d.productos) > 0).length,
          label: 'Con productos',
        },
      ]}
    />
  );
}

export default Estado;
