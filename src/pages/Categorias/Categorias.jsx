import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconLayers, IconCheck, IconBox } from '../../components/icons/icons.jsx';
import { crearCategoria, listarCategoriasAdmin } from '../../api/categorias.js';

function validarCategoria(f) {
  if (!f.nombre.trim()) return 'El nombre de la categoría es obligatorio.';
  return null;
}

// Categorías conectadas al backend. Por ahora el backend solo permite listar
// y registrar (no editar ni eliminar), así que la tabla no muestra esas acciones.
function Categorias() {
  return (
    <CrudPage
      icon={IconLayers}
      colorIcono="#9333ea"
      titulo="Categorías"
      subtitulo="Gestión de categorías de productos"
      cargar={listarCategoriasAdmin}
      crear={crearCategoria}
      validar={validarCategoria}
      campos={[{ name: 'nombre', label: 'Nombre', placeholder: 'Ej: Audio', required: true }]}
      valoresVacios={{ nombre: '' }}
      columnas={[
        { key: 'nombre', label: 'Nombre' },
        { key: 'productos', label: 'Productos' },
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
