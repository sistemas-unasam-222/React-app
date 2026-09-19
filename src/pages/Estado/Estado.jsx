import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconClipboard, IconCheck, IconBox } from '../../components/icons/icons.jsx';
import { claseBadgeEstado } from '../../utils/badges.js';

// Réplica de EstadoProducto.html (sales-app): gestiona los estados
// disponibles para los productos (Disponible / Agotado / Deshabilitado).
// Mismo patrón visual que calidad.css — ver CrudPage.
function Estado() {
  return (
    <CrudPage
      icon={IconClipboard}
      colorIcono="#15803d"
      titulo="Estado de Producto"
      subtitulo="Gestión de estados disponibles para los productos"
      prefijoId="EST"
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
      datosIniciales={[
        { id: 'EST-001', estado: 'Disponible', productos: 89 },
        { id: 'EST-002', estado: 'Agotado', productos: 14 },
        { id: 'EST-003', estado: 'Deshabilitado', productos: 8 },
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
