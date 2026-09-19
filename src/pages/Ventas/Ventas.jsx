import { useState } from 'react';
import { PageHeader, StatCard } from '../../components/CrudPage/CrudPage.jsx';
import { IconCart, IconCheck, IconCash, IconTrash, IconPlus } from '../../components/icons/icons.jsx';
import '../Compras/Compras.css';

const PRODUCTOS_CATALOGO = [
  { nombre: 'Parlante JBL GO4', precioVenta: 69.99 },
  { nombre: 'Cargador Samsung 45W TC', precioVenta: 24.99 },
  { nombre: 'USB Kingston 32 GB', precioVenta: 15.99 },
  { nombre: 'Audífono T11 Movisum', precioVenta: 24.99 },
];

function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

// Réplica simplificada de ventas.html (el POS). El original arma el
// carrito en JS, calcula IGV al 18% y muestra el vuelto — se conserva esa
// misma lógica, pero sin las funciones de "pausar venta" ni el buscador
// con autocompletado por ahora.
function Ventas() {
  const [carrito, setCarrito] = useState([]);
  const [productoSeleccionado, setProductoSeleccionado] = useState('');
  const [metodoPago, setMetodoPago] = useState('Efectivo');
  const [montoRecibido, setMontoRecibido] = useState('');
  const [historial, setHistorial] = useState([]);

  function agregarAlCarrito() {
    const producto = PRODUCTOS_CATALOGO.find((p) => p.nombre === productoSeleccionado);
    if (!producto) return;
    setCarrito((actual) => {
      const existente = actual.find((i) => i.nombre === producto.nombre);
      if (existente) {
        return actual.map((i) => (i.nombre === producto.nombre ? { ...i, cantidad: i.cantidad + 1 } : i));
      }
      return [...actual, { nombre: producto.nombre, precio: producto.precioVenta, cantidad: 1 }];
    });
    setProductoSeleccionado('');
  }

  function quitarDelCarrito(indice) {
    setCarrito((actual) => actual.filter((_, i) => i !== indice));
  }

  const subtotal = carrito.reduce((s, i) => s + i.precio * i.cantidad, 0);
  const igv = subtotal * 0.18;
  const total = subtotal + igv;
  const vuelto = Number(montoRecibido) - total;

  function cobrar() {
    if (carrito.length === 0 || Number(montoRecibido) < total) return;
    const codigo = `V-${String(historial.length + 1).padStart(3, '0')}`;
    setHistorial((actual) => [...actual, { codigo, items: carrito.length, metodoPago, total }]);
    setCarrito([]);
    setMontoRecibido('');
  }

  return (
    <div className="crud">
      <PageHeader icon={IconCart} color="#ef4444" title="Ventas" subtitle="Punto de venta (POS)" />

      <div className="crud__tarjetas">
        <StatCard icon={IconCheck} color="#2563eb" value={historial.length} label="Ventas del turno" />
        <StatCard
          icon={IconCash}
          color="#15803d"
          value={formatearSoles(historial.reduce((s, v) => s + v.total, 0))}
          label="Total vendido"
        />
      </div>

      <div className="crud__main">
        <div className="crud__seccion compras__detalle">
          <h2 className="crud__titulo-form">Agregar producto al carrito</h2>
          <div className="compras__fila-agregar">
            <label className="crud__campo">
              Producto
              <select value={productoSeleccionado} onChange={(e) => setProductoSeleccionado(e.target.value)}>
                <option value="" disabled>
                  Seleccione…
                </option>
                {PRODUCTOS_CATALOGO.map((p) => (
                  <option key={p.nombre} value={p.nombre}>
                    {p.nombre} — {formatearSoles(p.precioVenta)}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="crud__btn crud__btn--nuevo" onClick={agregarAlCarrito}>
              <IconPlus size={16} />
              Agregar
            </button>
          </div>

          {carrito.length > 0 && (
            <table className="compras__tabla-detalle">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Precio</th>
                  <th>Cantidad</th>
                  <th>Subtotal</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {carrito.map((item, indice) => (
                  <tr key={indice}>
                    <td>{item.nombre}</td>
                    <td>{formatearSoles(item.precio)}</td>
                    <td>{item.cantidad}</td>
                    <td>{formatearSoles(item.precio * item.cantidad)}</td>
                    <td>
                      <button type="button" className="compras__quitar" onClick={() => quitarDelCarrito(indice)}>
                        <IconTrash size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="compras__totales">
            <span>Sub Total: {formatearSoles(subtotal)}</span>
            <span>IGV (18%): {formatearSoles(igv)}</span>
            <strong>Total a Pagar: {formatearSoles(total)}</strong>
          </div>
        </div>

        <div className="crud__seccion">
          <h2 className="crud__titulo-form">Cobro</h2>
          <div className="crud__campos">
            <label className="crud__campo">
              Método de Pago
              <select value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)}>
                <option>Efectivo</option>
                <option>Yape / Plin</option>
                <option>Tarjeta</option>
              </select>
            </label>
            <label className="crud__campo">
              Monto Recibido
              <input
                type="number"
                step="0.10"
                value={montoRecibido}
                onChange={(e) => setMontoRecibido(e.target.value)}
                placeholder="0.00"
              />
            </label>
            <label className="crud__campo">
              Vuelto
              <input type="text" value={vuelto > 0 ? formatearSoles(vuelto) : 'S/ 0.00'} disabled />
            </label>
          </div>
        </div>

        <div className="crud__seccion crud__botones">
          <button type="button" className="crud__btn crud__btn--guardar" onClick={cobrar}>
            Cobrar
          </button>
        </div>

        <div className="crud__tabla-wrap">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Ítems</th>
                <th>Método</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {historial.length === 0 ? (
                <tr className="crud__fila-vacia">
                  <td colSpan={4}>Todavía no se registró ninguna venta en este turno.</td>
                </tr>
              ) : (
                historial.map((venta) => (
                  <tr key={venta.codigo}>
                    <td>{venta.codigo}</td>
                    <td>{venta.items}</td>
                    <td>{venta.metodoPago}</td>
                    <td>{formatearSoles(venta.total)}</td>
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

export default Ventas;
