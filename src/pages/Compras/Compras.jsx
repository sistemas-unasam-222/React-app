import { useEffect, useState } from 'react';
import { PageHeader, StatCard } from '../../components/CrudPage/CrudPage.jsx';
import { IconTruck, IconCheck, IconCash, IconTrash, IconPlus } from '../../components/icons/icons.jsx';
import { listarCompras, registrarCompra } from '../../api/compras.js';
import { listarProductosAdmin } from '../../api/productos.js';
import { listarProveedoresOpciones } from '../../api/catalogos.js';
import { mensajeDeError } from '../../api/errores.js';
import './Compras.css';

function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

// Compras a proveedores conectadas al backend (GET/POST /api/compras): una
// compra es una cabecera (proveedor + fecha) con varias líneas de detalle
// (producto, cantidad, precio unitario). Los precios ya incluyen IGV: el
// backend separa la base y el IGV (18%) del total y suma el stock comprado.
function Compras() {
  const [proveedores, setProveedores] = useState([]);
  const [productos, setProductos] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const [idProveedor, setIdProveedor] = useState('');
  const [fecha, setFecha] = useState('');
  const [idProductoSel, setIdProductoSel] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const [precioUnitario, setPrecioUnitario] = useState('');
  const [items, setItems] = useState([]);

  async function cargarHistorial() {
    try {
      setHistorial(await listarCompras());
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    listarProveedoresOpciones().then(setProveedores).catch(() => setProveedores([]));
    listarProductosAdmin().then(setProductos).catch(() => setProductos([]));
    listarCompras()
      .then(setHistorial)
      .catch((e) => setError(mensajeDeError(e)))
      .finally(() => setCargando(false));
  }, []);

  function elegirProducto(id) {
    setIdProductoSel(id);
    const producto = productos.find((p) => p.idproducto === id);
    setPrecioUnitario(producto ? String(producto.precioCompra) : '');
  }

  function agregarItem() {
    const producto = productos.find((p) => p.idproducto === idProductoSel);
    if (!producto || Number(cantidad) <= 0 || Number(precioUnitario) <= 0) return;
    setItems((actual) => [
      ...actual,
      {
        idProducto: producto.idproducto,
        producto: producto.nombre,
        cantidad: Number(cantidad),
        precioUnitario: Number(precioUnitario),
      },
    ]);
    setIdProductoSel('');
    setCantidad(1);
    setPrecioUnitario('');
  }

  function quitarItem(indice) {
    setItems((actual) => actual.filter((_, i) => i !== indice));
  }

  // Los precios ya incluyen IGV (igual que en ventas): el total es la suma de
  // las líneas y de ahí se separan la base y el IGV. Mismo cálculo que el backend.
  const total = items.reduce((s, i) => s + Math.round(i.cantidad * i.precioUnitario * 100) / 100, 0);
  const subtotal = Math.round((total / 1.18) * 100) / 100;
  const igv = total - subtotal;

  async function manejarRegistrar() {
    if (!idProveedor || !fecha) {
      setError('Selecciona la fecha y el proveedor.');
      return;
    }
    if (items.length === 0) {
      setError('Agrega al menos un producto a la compra.');
      return;
    }
    setError('');
    setGuardando(true);
    try {
      await registrarCompra({ fecha, idProveedor, items });
      setItems([]);
      setIdProveedor('');
      setFecha('');
      await cargarHistorial();
      // El stock cambió: refresca los precios/productos del selector
      listarProductosAdmin().then(setProductos).catch(() => {});
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setGuardando(false);
    }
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
              <select value={idProveedor} onChange={(e) => setIdProveedor(e.target.value)} required>
                <option value="" disabled>
                  Seleccione…
                </option>
                {proveedores.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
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
              <select value={idProductoSel} onChange={(e) => elegirProducto(e.target.value)}>
                <option value="" disabled>
                  Seleccione…
                </option>
                {productos.map((p) => (
                  <option key={p.idproducto} value={p.idproducto}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="crud__campo compras__campo-cantidad">
              Cantidad
              <input type="number" min="1" step="1" value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
            </label>
            <label className="crud__campo compras__campo-cantidad">
              P. Unitario
              <input
                type="number"
                min="0"
                step="0.01"
                value={precioUnitario}
                onChange={(e) => setPrecioUnitario(e.target.value)}
                placeholder="0.00"
              />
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
            <span>Op. gravada: {formatearSoles(subtotal)}</span>
            <span>IGV (18%, incluido): {formatearSoles(igv)}</span>
            <strong>Total: {formatearSoles(total)}</strong>
          </div>
          {error && <p className="crud__error">{error}</p>}
        </div>

        <div className="crud__seccion crud__botones">
          <button type="button" className="crud__btn crud__btn--guardar" onClick={manejarRegistrar} disabled={guardando}>
            {guardando ? 'Registrando…' : 'Registrar Compra'}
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
              {cargando ? (
                <tr className="crud__fila-vacia">
                  <td colSpan={6}>Cargando…</td>
                </tr>
              ) : historial.length === 0 ? (
                <tr className="crud__fila-vacia">
                  <td colSpan={6}>Todavía no se registró ninguna compra.</td>
                </tr>
              ) : (
                historial.map((compra) => (
                  <tr key={compra.codigo}>
                    <td>C-{String(compra.codigo).padStart(3, '0')}</td>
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
