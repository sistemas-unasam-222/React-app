import { useState } from 'react';
import { PageHeader, StatCard } from '../../components/CrudPage/CrudPage.jsx';
import { IconTruck, IconCheck, IconCash, IconTrash, IconPlus } from '../../components/icons/icons.jsx';
import './Compras.css';

const PROVEEDORES = ['Distribuidora Electro Lima SAC', 'Importaciones Tech Perú EIRL'];
const PRODUCTOS_CATALOGO = [
  { nombre: 'Parlante JBL GO4', precioCompra: 48 },
  { nombre: 'Cargador Samsung 45W TC', precioCompra: 16 },
  { nombre: 'USB Kingston 32 GB', precioCompra: 9 },
  { nombre: 'Audífono T11 Movisum', precioCompra: 14 },
];

function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

// Réplica simplificada de compras.html: una compra es una cabecera
// (proveedor + fecha) con varias líneas de detalle (producto, cantidad,
// precio unitario). El IGV es fijo en 18%, igual que en el original.
function Compras() {
  const [proveedor, setProveedor] = useState('');
  const [fecha, setFecha] = useState('');
  const [productoSeleccionado, setProductoSeleccionado] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const [items, setItems] = useState([]);
  const [historial, setHistorial] = useState([]);

  function agregarItem() {
    const producto = PRODUCTOS_CATALOGO.find((p) => p.nombre === productoSeleccionado);
    if (!producto || cantidad <= 0) return;
    setItems((actual) => [
      ...actual,
      { producto: producto.nombre, cantidad: Number(cantidad), precioUnitario: producto.precioCompra },
    ]);
    setProductoSeleccionado('');
    setCantidad(1);
  }

  function quitarItem(indice) {
    setItems((actual) => actual.filter((_, i) => i !== indice));
  }

  const subtotal = items.reduce((s, i) => s + i.cantidad * i.precioUnitario, 0);
  const igv = subtotal * 0.18;
  const total = subtotal + igv;

  function registrarCompra() {
    if (!proveedor || !fecha || items.length === 0) return;
    const codigo = `C-${String(historial.length + 1).padStart(3, '0')}`;
    setHistorial((actual) => [...actual, { codigo, fecha, proveedor, subtotal, igv, total }]);
    setItems([]);
    setProveedor('');
    setFecha('');
  }

  return (
    <div className="crud">
      <PageHeader icon={IconTruck} color="#334155" title="Compras" subtitle="Registro de compras a proveedores" />

      <div className="crud__tarjetas">
        <StatCard icon={IconCheck} color="#2563eb" value={historial.length} label="Total compras" />
        <StatCard
          icon={IconCash}
          color="#b45309"
          value={formatearSoles(historial.reduce((s, c) => s + c.total, 0))}
          label="Monto total"
        />
      </div>

      <div className="crud__main">
        <div className="crud__seccion">
          <h2 className="crud__titulo-form">Nueva compra</h2>
          <div className="crud__campos">
            <label className="crud__campo">
              Fecha
              <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} required />
            </label>
            <label className="crud__campo">
              Proveedor
              <select value={proveedor} onChange={(e) => setProveedor(e.target.value)} required>
                <option value="" disabled>
                  Seleccione…
                </option>
                {PROVEEDORES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="crud__seccion compras__detalle">
          <h2 className="crud__titulo-form">Agregar producto</h2>
          <div className="compras__fila-agregar">
            <label className="crud__campo">
              Producto
              <select value={productoSeleccionado} onChange={(e) => setProductoSeleccionado(e.target.value)}>
                <option value="" disabled>
                  Seleccione…
                </option>
                {PRODUCTOS_CATALOGO.map((p) => (
                  <option key={p.nombre} value={p.nombre}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="crud__campo compras__campo-cantidad">
              Cantidad
              <input type="number" min="1" value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
            </label>
            <button type="button" className="crud__btn crud__btn--nuevo" onClick={agregarItem}>
              <IconPlus size={16} />
              Agregar
            </button>
          </div>

          {items.length > 0 && (
            <table className="compras__tabla-detalle">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Cantidad</th>
                  <th>P. Unitario</th>
                  <th>Total</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, indice) => (
                  <tr key={indice}>
                    <td>{item.producto}</td>
                    <td>{item.cantidad}</td>
                    <td>{formatearSoles(item.precioUnitario)}</td>
                    <td>{formatearSoles(item.cantidad * item.precioUnitario)}</td>
                    <td>
                      <button type="button" className="compras__quitar" onClick={() => quitarItem(indice)}>
                        <IconTrash size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="compras__totales">
            <span>Subtotal: {formatearSoles(subtotal)}</span>
            <span>IGV (18%): {formatearSoles(igv)}</span>
            <strong>Total: {formatearSoles(total)}</strong>
          </div>
        </div>

        <div className="crud__seccion crud__botones">
          <button type="button" className="crud__btn crud__btn--guardar" onClick={registrarCompra}>
            Registrar Compra
          </button>
        </div>

        <div className="crud__tabla-wrap">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Fecha</th>
                <th>Proveedor</th>
                <th>Subtotal</th>
                <th>IGV</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {historial.length === 0 ? (
                <tr className="crud__fila-vacia">
                  <td colSpan={6}>Todavía no se registró ninguna compra.</td>
                </tr>
              ) : (
                historial.map((compra) => (
                  <tr key={compra.codigo}>
                    <td>{compra.codigo}</td>
                    <td>{compra.fecha}</td>
                    <td>{compra.proveedor}</td>
                    <td>{formatearSoles(compra.subtotal)}</td>
                    <td>{formatearSoles(compra.igv)}</td>
                    <td>{formatearSoles(compra.total)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Compras;
