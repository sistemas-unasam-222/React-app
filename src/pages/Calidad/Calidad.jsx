import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconStar, IconCheck, IconBox } from '../../components/icons/icons.jsx';
import { listarCalidadesAdmin } from '../../api/clasificaciones.js';
import { claseBadgeCalidad } from '../../utils/badges.js';

// Calidades de producto conectadas al backend (GET /api/calidad-producto). El
// backend solo permite consultarlas: no se pueden crear, editar ni eliminar.
function Calidad() {
  return (
    <CrudPage
      icon={IconStar}
      colorIcono="#b45309"
      titulo="Calidad de Producto"
      subtitulo="Gestión de niveles de calidad de los productos"
      cargar={listarCalidadesAdmin}
      campos={[{ name: 'descripcion', label: 'Descripción', placeholder: 'Ej: Gama Alta', required: true }]}
      valoresVacios={{ descripcion: '' }}
      columnas={[
        {
          key: 'descripcion',
          label: 'Descripción',
          render: (fila) => (
            <span className={`crud__badge ${claseBadgeCalidad(fila.descripcion)}`}>{fila.descripcion}</span>
          ),
        },
        { key: 'productos', label: 'Productos' },
      ]}
      calcularEstadisticas={(datos) => [
        { icon: IconCheck, color: '#2563eb', value: datos.length, label: 'Total niveles' },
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

export default Calidad;
