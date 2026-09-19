import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconLayers, IconCheck, IconBox } from '../../components/icons/icons.jsx';

// Réplica de categorias.html. Las categorías de ejemplo son las 5 reales
// de la base de datos (las mismas que usa la tienda pública en
// src/pages/Tienda/Tienda.jsx) para no divergir del catálogo real.
function Categorias() {
  return (
    <CrudPage
      icon={IconLayers}
      colorIcono="#9333ea"
      titulo="Categorías"
      subtitulo="Gestión de categorías de productos"
      prefijoId="CAT"
      campos={[{ name: 'nombre', label: 'Nombre', placeholder: 'Ej: Audio', required: true }]}
      valoresVacios={{ nombre: '' }}
      columnas={[
        { key: 'nombre', label: 'Nombre' },
        { key: 'productos', label: 'Productos' },
      ]}
      datosIniciales={[
        { id: 'CAT-001', nombre: 'Audio', productos: 4 },
        { id: 'CAT-002', nombre: 'Accesorios', productos: 4 },
        { id: 'CAT-003', nombre: 'Carga eléctrica', productos: 3 },
        { id: 'CAT-004', nombre: 'Conectividad', productos: 3 },
        { id: 'CAT-005', nombre: 'Imagen y video', productos: 1 },
      ]}
      calcularEstadisticas={(datos) => [
        { icon: IconCheck, color: '#2563eb', value: datos.length, label: 'Total categorías' },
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

export default Categorias;
