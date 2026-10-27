import { useEffect, useState } from 'react';
import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconBox, IconCheck, IconAlertTriangle, IconCash } from '../../components/icons/icons.jsx';
import { claseBadgeEstado } from '../../utils/badges.js';
import FotoProducto from './FotoProducto.jsx';
import SubidaMasiva from './SubidaMasiva.jsx';
import {
  actualizarProducto,
  crearProducto,
  listarProductosAdmin,
} from '../../api/productos.js';
import {
  listarCalidadesProducto,
  listarCategorias,
  listarEstadosProducto,
} from '../../api/catalogos.js';

function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

const VALORES_VACIOS = {
  idproducto: '',
  nombre: '',
  precioCompra: '',
  precioVenta: '',
  stock: '',
  stockMinimo: '',
  idCategoria: '',
  idCalidad: '',
  idEstado: '',
};

// Validación en el navegador antes de enviar (el backend vuelve a validar).
function validarProducto(f, editando) {
  if (!editando && !/^[A-Za-z0-9]{1,8}$/.test(f.idproducto.trim())) {
    return 'El código debe tener de 1 a 8 letras o números (ej: P0000003).';
  }
  if (!f.nombre.trim()) return 'El nombre es obligatorio.';
  if (f.precioCompra === '' || Number(f.precioCompra) < 0) return 'Ingresa un precio de compra válido.';
  if (f.precioVenta === '' || Number(f.precioVenta) <= 0) return 'El precio de venta debe ser mayor a 0.';
  if (f.stockMinimo !== '' && Number(f.stockMinimo) < 0) return 'El stock mínimo no puede ser negativo.';
  if (!editando && f.stock !== '' && Number(f.stock) < 0) return 'El stock inicial no puede ser negativo.';
  if (!f.idCategoria || !f.idCalidad || !f.idEstado) return 'Selecciona categoría, calidad y estado.';
  return null;
}

// Gestión de productos conectada al backend (GET/POST/PATCH /api/productos).
// No se eliminan productos: la base guarda el historial (ventas, compras,
// kardex). Para retirar uno, se cambia su estado.
function Productos() {
  const [categorias, setCategorias] = useState([]);
  const [estados, setEstados] = useState([]);
  const [calidades, setCalidades] = useState([]);

  // Opciones de los selectores, desde el backend
  useEffect(() => {
    listarCategorias().then(setCategorias).catch(() => setCategorias([]));
    listarEstadosProducto().then(setEstados).catch(() => setEstados([]));
    listarCalidadesProducto().then(setCalidades).catch(() => setCalidades([]));
  }, []);

  return (
    <CrudPage
      icon={IconBox}
      colorIcono="#eab308"
      titulo="Productos"
      subtitulo="Gestión del catálogo de productos"
      cargar={listarProductosAdmin}
      crear={crearProducto}
      actualizar={actualizarProducto}
      validar={validarProducto}
      accionesExtra={({ datos, recargar }) => <SubidaMasiva productos={datos} alTerminar={recargar} />}
      campos={[
        { name: 'idproducto', label: 'Código', placeholder: 'Ej: P0000003', required: true, maxLength: 8, bloqueadoAlEditar: true },
        { name: 'nombre', label: 'Nombre', placeholder: 'Ej: Parlante JBL GO4', required: true, maxLength: 100 },
        { name: 'precioCompra', label: 'Precio Compra S/', type: 'number', placeholder: '0.00', min: 0, required: true },
        { name: 'precioVenta', label: 'Precio Venta S/', type: 'number', placeholder: '0.00', min: 0, required: true },
        { name: 'stock', label: 'Stock inicial', type: 'number', step: '1', min: 0, placeholder: '0', bloqueadoAlEditar: true },
        { name: 'stockMinimo', label: 'Stock Mínimo', type: 'number', step: '1', min: 0, placeholder: '5' },
        { name: 'idCategoria', label: 'Categoría', type: 'select', options: categorias, required: true },
        { name: 'idCalidad', label: 'Calidad', type: 'select', options: calidades, required: true },
        { name: 'idEstado', label: 'Estado', type: 'select', options: estados, required: true },
      ]}
      valoresVacios={VALORES_VACIOS}
      columnas={[
        {
          key: 'imagen',
          label: 'Foto',
          render: (fila) => <FotoProducto idProducto={fila.idproducto} nombre={fila.nombre} imagen={fila.imagen} />,
        },
        { key: 'idproducto', label: 'Código' },
        { key: 'nombre', label: 'Nombre' },
        { key: 'precioCompra', label: 'P. Compra', render: (fila) => formatearSoles(fila.precioCompra) },
        { key: 'precioVenta', label: 'P. Venta', render: (fila) => formatearSoles(fila.precioVenta) },
        {
          key: 'stock',
          label: 'Stock',
          render: (fila) => (
            <span style={fila.necesitaReposicion ? { color: '#b91c1c', fontWeight: 700 } : undefined}>
              {fila.stock}
            </span>
          ),
        },
        { key: 'categoria', label: 'Categoría' },
        { key: 'calidad', label: 'Calidad' },
        {
          key: 'estado',
          label: 'Estado',
          render: (fila) => <span className={`crud__badge ${claseBadgeEstado(fila.estado)}`}>{fila.estado}</span>,
        },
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
            value: datos.filter((d) => d.necesitaReposicion).length,
            label: 'Stock bajo mínimo',
          },
          { icon: IconCash, color: '#b45309', value: formatearSoles(valorInventario), label: 'Valor inventario' },
        ];
      }}
    />
  );
}

export default Productos;
