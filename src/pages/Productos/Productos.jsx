import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconBox, IconCheck, IconAlertTriangle, IconCash } from '../../components/icons/icons.jsx';
import { claseBadgeEstado } from '../../utils/badges.js';

function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

// Réplica de productos.html. Usa las mismas 5 categorías reales y los
// mismos 3 niveles de calidad/estado que el resto del proyecto (Tienda,
// Categorías, Calidad, Estado), para que todo calce cuando se conecte al
// backend real.
const CATEGORIAS = ['Audio', 'Accesorios', 'Carga eléctrica', 'Conectividad', 'Imagen y video'];
const CALIDADES = ['Gama Baja', 'Gama Media', 'Gama Alta'];
const ESTADOS = ['Disponible', 'Agotado', 'Deshabilitado'];

function Productos() {
  return (
    <CrudPage
      icon={IconBox}
      colorIcono="#eab308"
      titulo="Productos"
      subtitulo="Gestión del catálogo de productos"
      prefijoId="P"
      campos={[
        { name: 'nombre', label: 'Nombre', placeholder: 'Ej: Parlante JBL GO4', required: true },
        { name: 'precioCompra', label: 'Precio Compra S/', type: 'number', placeholder: '0.00', required: true },
        { name: 'precioVenta', label: 'Precio Venta S/', type: 'number', placeholder: '0.00', required: true },
        { name: 'stockMinimo', label: 'Stock Mínimo', type: 'number', step: '1', placeholder: '5' },
        { name: 'categoria', label: 'Categoría', type: 'select', options: CATEGORIAS, required: true },
        { name: 'calidad', label: 'Calidad', type: 'select', options: CALIDADES, required: true },
        { name: 'estado', label: 'Estado', type: 'select', options: ESTADOS, required: true },
      ]}
      valoresVacios={{
        nombre: '',
        precioCompra: '',
        precioVenta: '',
        stock: 0,
        stockMinimo: '',
        categoria: '',
        calidad: '',
        estado: '',
      }}
      columnas={[
        { key: 'nombre', label: 'Nombre' },
        { key: 'precioCompra', label: 'P. Compra', render: (fila) => formatearSoles(fila.precioCompra) },
        { key: 'precioVenta', label: 'P. Venta', render: (fila) => formatearSoles(fila.precioVenta) },
        {
          key: 'stock',
          label: 'Stock',
          render: (fila) => (
            <span style={Number(fila.stock) <= Number(fila.stockMinimo) ? { color: '#b91c1c', fontWeight: 700 } : undefined}>
              {fila.stock}
            </span>
          ),
        },
        { key: 'categoria', label: 'Categoría' },
        {
          key: 'estado',
          label: 'Estado',
          render: (fila) => <span className={`crud__badge ${claseBadgeEstado(fila.estado)}`}>{fila.estado}</span>,
        },
      ]}
      datosIniciales={[
        { id: 'P0008', nombre: 'Parlante JBL GO4', precioCompra: 48, precioVenta: 69.99, stock: 25, stockMinimo: 5, categoria: 'Audio', calidad: 'Gama Alta', estado: 'Disponible' },
        { id: 'P0031', nombre: 'Audífono T11 Movisum', precioCompra: 14, precioVenta: 24.99, stock: 50, stockMinimo: 10, categoria: 'Audio', calidad: 'Gama Baja', estado: 'Disponible' },
        { id: 'P0012', nombre: 'Parlante JBL Charge5', precioCompra: 70, precioVenta: 99.99, stock: 0, stockMinimo: 5, categoria: 'Audio', calidad: 'Gama Alta', estado: 'Agotado' },
        { id: 'P0079', nombre: 'Cargador Samsung 45W TC', precioCompra: 16, precioVenta: 24.99, stock: 3, stockMinimo: 10, categoria: 'Carga eléctrica', calidad: 'Gama Alta', estado: 'Disponible' },
        { id: 'P0089', nombre: 'USB Kingston 32 GB', precioCompra: 9, precioVenta: 15.99, stock: 80, stockMinimo: 15, categoria: 'Conectividad', calidad: 'Gama Media', estado: 'Disponible' },
      ]}
      calcularEstadisticas={(datos) => {
        const valorInventario = datos.reduce(
          (suma, d) => suma + (Number(d.precioCompra) || 0) * (Number(d.stock) || 0),
          0
        );
        return [
          { icon: IconCheck, color: '#2563eb', value: datos.length, label: 'Total productos' },
          {
            icon: IconBox,
            color: '#15803d',
            value: datos.filter((d) => d.estado === 'Disponible').length,
            label: 'Disponibles',
          },
          {
            icon: IconAlertTriangle,
            color: '#b91c1c',
            value: datos.filter((d) => Number(d.stock) <= Number(d.stockMinimo)).length,
            label: 'Stock bajo mínimo',
          },
          { icon: IconCash, color: '#b45309', value: formatearSoles(valorInventario), label: 'Valor inventario' },
        ];
      }}
    />
  );
}

export default Productos;
