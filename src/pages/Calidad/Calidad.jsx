import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconStar, IconCheck, IconBox } from '../../components/icons/icons.jsx';
import { claseBadgeCalidad } from '../../utils/badges.js';

// Réplica de calidad.html: niveles de calidad/gama de los productos.
function Calidad() {
  return (
    <CrudPage
      icon={IconStar}
      colorIcono="#b45309"
      titulo="Calidad de Producto"
      subtitulo="Gestión de niveles de calidad de los productos"
      prefijoId="CAL"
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
      datosIniciales={[
        { id: 'CAL-001', descripcion: 'Gama Baja', productos: 5 },
        { id: 'CAL-002', descripcion: 'Gama Media', productos: 4 },
        { id: 'CAL-003', descripcion: 'Gama Alta', productos: 6 },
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
