import { useEffect, useState } from 'react';
import { PageHeader, StatCard } from '../../components/CrudPage/CrudPage.jsx';
import { IconCart, IconCheck, IconCash, IconTrash, IconPlus } from '../../components/icons/icons.jsx';
import { listarVentas, obtenerTurnoAbierto, registrarVenta } from '../../api/ventas.js';
import { listarProductosAdmin } from '../../api/productos.js';
import { listarClientes } from '../../api/clientes.js';
import { listarMetodosPago, listarTiposComprobante } from '../../api/catalogos.js';
import { mensajeDeError } from '../../api/errores.js';
import '../Compras/Compras.css';

function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

// Punto de venta conectado al backend (POST /api/ventas). El backend toma el
// precio de la base de datos, descuenta el stock y calcula el IGV: los precios
// de venta ya lo incluyen (subtotal = total / 1.18). Hace falta un turno de
// caja abierto para vender.
function Ventas() {
  const [productos, setProductos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [metodos, setMetodos] = useState([]);
  const [comprobantes, setComprobantes] = useState([]);
  const [turno, setTurno] = useState(null);
  const [turnoCargado, setTurnoCargado] = useState(false);
  const [historial, setHistorial] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [guardando, setGuardando] = useState(false);

  const [carrito, setCarrito] = useState([]);
  const [idProductoSel, setIdProductoSel] = useState('');
  const [idCliente, setIdCliente] = useState('');
  const [idComprobante, setIdComprobante] = useState('');
  const [idMetodo, setIdMetodo] = useState('');
  const [montoRecibido, setMontoRecibido] = useState('');

  async function cargarHistorial() {
    try {
      setHistorial(await listarVentas());
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setCargando(false);
    }
  }

  function cargarProductos() {
    listarProductosAdmin().then(setProductos).catch(() => setProductos([]));
  }

  useEffect(() => {
    cargarProductos();
    listarClientes()
      .then((lista) =>
        setClientes(
          lista.map((c) => ({
            value: String(c.id),
            label: `${c.numeroDoc} — ${[c.nombres, c.apellidoPa, c.apellidoMa].filter(Boolean).join(' ')}`,
          }))
        )
      )
      .catch(() => setClientes([]));
    listarMetodosPago().then(setMetodos).catch(() => setMetodos([]));
    listarTiposComprobante().then(setComprobantes).catch(() => setComprobantes([]));
    obtenerTurnoAbierto()
      .then(setTurno)
      .catch(() => setTurno(null))
      .finally(() => setTurnoCargado(true));
    listarVentas()
      .then(setHistorial)
      .catch((e) => setError(mensajeDeError(e)))
      .finally(() => setCargando(false));
  }, []);

  const vendibles = productos.filter((p) => p.estado === 'Disponible' && p.stock > 0);

  function agregarAlCarrito() {
    const producto = productos.find((p) => p.idproducto === idProductoSel);
    if (!producto) return;
    setCarrito((actual) => {
      const existente = actual.find((i) => i.idProducto === producto.idproducto);
      if (existente) {
        if (existente.cantidad >= producto.stock) return actual; // no pasar del stock
        return actual.map((i) => (i.idProducto === producto.idproducto ? { ...i, cantidad: i.cantidad + 1 } : i));
      }
      return [
        ...actual,
        { idProducto: producto.idproducto, nombre: producto.nombre, precio: producto.precioVenta, cantidad: 1 },
      ];
    });
    setIdProductoSel('');
  }

  function quitarDelCarrito(indice) {
    setCarrito((actual) => actual.filter((_, i) => i !== indice));
  }

  // Los precios ya incluyen IGV: el total es la suma y el subtotal se deduce
  const total = carrito.reduce((s, i) => s + i.precio * i.cantidad, 0);
  const subtotal = total / 1.18;
  const igv = total - subtotal;
  const vuelto = Number(montoRecibido) - total;

  async function cobrar() {
    setAviso('');
    if (!turno) {
      setError('No hay un turno de caja abierto. Abre la caja antes de vender.');
      return;
    }
    if (carrito.length === 0) {
      setError('El carrito está vacío.');
      return;
    }
    if (!idCliente || !idComprobante || !idMetodo) {
      setError('Selecciona cliente, comprobante y método de pago.');
      return;
    }
    if (Number(montoRecibido) < total) {
      setError('El monto recibido es menor al total a pagar.');
      return;
    }
    setError('');
    setGuardando(true);
    try {
      const resultado = await registrarVenta({
        idTurnoCaja: turno.idTurnoCaja,
        idCliente,
        idTipoComprobante: idComprobante,
        idMetodoPago: idMetodo,
        montoRecibido,
        carrito,
      });
      setAviso(`Venta registrada. Vuelto: ${formatearSoles(resultado.vuelto)}`);
      setCarrito([]);
      setMontoRecibido('');
      await cargarHistorial();
      cargarProductos(); // el stock bajó
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudo registrar la venta (revisa el stock y el turno de caja).'));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="crud">
      <PageHeader icon={IconCart} color="#ef4444" title="Ventas" subtitle="Punto de venta (POS)" />

      <div className="crud__tarjetas">
        <StatCard icon={IconCheck} color="#2563eb" value={historial.length} label="Ventas registradas" />
        <StatCard
          icon={IconCash}
          color="#15803d"
          value={formatearSoles(historial.reduce((s, v) => s + v.total, 0))}
          label="Total vendido"
        />
      </div>

      <div className="crud__main">
        {turnoCargado && !turno && (
          <p className="crud__error">No hay un turno de caja abierto: no se podrán registrar ventas hasta abrir la caja.</p>
        )}

        <div className="crud__seccion compras__detalle">
          <h2 className="crud__titulo-form">Agregar producto al carrito</h2>
          <div className="compras__fila-agregar">
            <label className="crud__campo">
              Producto
              <select value={idProductoSel} onChange={(e) => setIdProductoSel(e.target.value)}>
                <option value="" disabled>
                  Seleccione…
                </option>
                {vendibles.map((p) => (
                  <option key={p.idproducto} value={p.idproducto}>
                    {p.nombre} — {formatearSoles(p.precioVenta)} (stock {p.stock})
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
                  <tr key={item.idProducto}>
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
              Cliente
              <select value={idCliente} onChange={(e) => setIdCliente(e.target.value)}>
                <option value="" disabled>
                  Seleccione…
                </option>
                {clientes.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="crud__campo">
              Comprobante
              <select value={idComprobante} onChange={(e) => setIdComprobante(e.target.value)}>
                <option value="" disabled>
                  Seleccione…
                </option>
                {comprobantes.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="crud__campo">
              Método de Pago
              <select value={idMetodo} onChange={(e) => setIdMetodo(e.target.value)}>
                <option value="" disabled>
                  Seleccione…
                </option>
                {metodos.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="crud__campo">
              Monto Recibido
              <input
                type="number"
                step="0.10"
                min="0"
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
          {error && <p className="crud__error">{error}</p>}
          {aviso && <p>{aviso}</p>}
        </div>

        <div className="crud__seccion crud__botones">
          <button type="button" className="crud__btn crud__btn--guardar" onClick={cobrar} disabled={guardando}>
            {guardando ? 'Cobrando…' : 'Cobrar'}
          </button>
        </div>

        <div className="crud__tabla-wrap">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Cliente</th>
                <th>Comprobante</th>
                <th>Método</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr className="crud__fila-vacia">
                  <td colSpan={5}>Cargando…</td>
                </tr>
              ) : historial.length === 0 ? (
                <tr className="crud__fila-vacia">
                  <td colSpan={5}>Todavía no se registró ninguna venta.</td>
                </tr>
              ) : (
                historial.map((venta) => (
                  <tr key={venta.codigo}>
                    <td>V-{String(venta.codigo).padStart(3, '0')}</td>
                    <td>{venta.cliente}</td>
                    <td>{venta.comprobante}</td>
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
