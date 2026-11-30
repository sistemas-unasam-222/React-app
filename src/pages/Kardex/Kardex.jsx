import { useEffect, useState } from 'react';
import { PageHeader, StatCard } from '../../components/CrudPage/CrudPage.jsx';
import { IconClipboard, IconBox, IconArrowRight, IconAlertTriangle, IconSearch } from '../../components/icons/icons.jsx';
import { listarProductosAdmin } from '../../api/productos.js';
import { kardexDeProducto, registrarAjuste } from '../../api/inventario.js';
import { mensajeDeError } from '../../api/errores.js';
import { coincideBusqueda } from '../../utils/busqueda.js';
import './Kardex.css';

const MAX_SUGERENCIAS = 8;

// Nombre y color de cada tipo de movimiento del kardex
const TIPOS = {
  INICIAL: { nombre: 'Stock inicial', badge: 'crud__badge--azul' },
  VENTA: { nombre: 'Venta', badge: 'crud__badge--rojo' },
  COMPRA: { nombre: 'Compra', badge: 'crud__badge--verde' },
  ANULACION_VENTA: { nombre: 'Venta anulada', badge: 'crud__badge--ambar' },
  AJUSTE: { nombre: 'Ajuste', badge: 'crud__badge--azul' },
  MERMA: { nombre: 'Merma', badge: 'crud__badge--rojo' },
};

const AJUSTE_VACIO = { tipo: 'AJUSTE', cantidad: '', motivo: '' };

function formatearFecha(fecha) {
  return new Date(fecha).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' });
}

// Kardex: historial de entradas y salidas de stock de un producto (ventas,
// compras, anulaciones, stock inicial, ajustes y mermas), y registro de
// ajustes manuales. Solo el dueño (backend: /api/inventario).
function Kardex() {
  const [productos, setProductos] = useState([]);
  const [idProducto, setIdProducto] = useState('');
  const [movimientos, setMovimientos] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [ajuste, setAjuste] = useState(AJUSTE_VACIO);
  const [errorAjuste, setErrorAjuste] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    listarProductosAdmin()
      .then(setProductos)
      .catch((e) => setError(mensajeDeError(e)));
  }, []);

  const producto = productos.find((p) => p.idproducto === idProducto);

  // Buscador por palabras (como en las demás páginas): código, nombre o
  // categoría, sin importar tildes ni el orden de las palabras
  const [busqueda, setBusqueda] = useState('');
  const [resaltado, setResaltado] = useState(0);
  const [listaAbierta, setListaAbierta] = useState(false);
  const sugerencias = busqueda.trim()
    ? productos
        .filter((p) => coincideBusqueda(`${p.idproducto} ${p.nombre} ${p.categoria ?? ''}`, busqueda))
        .slice(0, MAX_SUGERENCIAS)
    : [];

  function elegirSugerencia(p) {
    setBusqueda('');
    setListaAbierta(false);
    elegirProducto(p.idproducto);
  }

  function teclaBuscador(evento) {
    if (evento.key === 'ArrowDown') {
      evento.preventDefault();
      setResaltado((i) => Math.min(i + 1, sugerencias.length - 1));
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault();
      setResaltado((i) => Math.max(i - 1, 0));
    } else if (evento.key === 'Enter' && sugerencias[resaltado]) {
      evento.preventDefault();
      elegirSugerencia(sugerencias[resaltado]);
    } else if (evento.key === 'Escape') {
      setListaAbierta(false);
    }
  }

  async function cargarKardex(id) {
    setCargando(true);
    setError('');
    try {
      setMovimientos(await kardexDeProducto(id));
    } catch (e) {
      setError(mensajeDeError(e));
      setMovimientos([]);
    } finally {
      setCargando(false);
    }
  }

  function elegirProducto(id) {
    setIdProducto(id);
    setAjuste(AJUSTE_VACIO);
    setErrorAjuste('');
    if (id) cargarKardex(id);
    else setMovimientos([]);
  }

  async function guardarAjuste(evento) {
    evento.preventDefault();
    const cantidad = Number(ajuste.cantidad);
    if (!Number.isInteger(cantidad) || cantidad === 0) {
      setErrorAjuste('Escribe una cantidad entera distinta de 0 (negativa para restar en un ajuste).');
      return;
    }
    if (!ajuste.motivo.trim()) {
      setErrorAjuste('El motivo es obligatorio.');
      return;
    }
    setErrorAjuste('');
    setGuardando(true);
    try {
      await registrarAjuste({ idProducto, ...ajuste });
      setAjuste(AJUSTE_VACIO);
      // Refresca el stock del producto y su kardex
      listarProductosAdmin().then(setProductos).catch(() => {});
      await cargarKardex(idProducto);
    } catch (e) {
      setErrorAjuste(mensajeDeError(e, 'No se pudo registrar el ajuste.'));
    } finally {
      setGuardando(false);
    }
  }

  const entradas = movimientos.filter((m) => m.cantidad > 0).reduce((s, m) => s + m.cantidad, 0);
  const salidas = movimientos.filter((m) => m.cantidad < 0).reduce((s, m) => s - m.cantidad, 0);

  return (
    <div className="crud">
      <PageHeader icon={IconClipboard} color="#0f766e" title="Kardex" subtitle="Historial de entradas y salidas de stock" />

      <div className="crud__main kardex__panel">
        <div className="crud__seccion">
          <div className="kardex__buscador">
            <label className="crud__campo">
              Buscar producto
              <div className="crud__busqueda-wrap">
                <IconSearch size={16} />
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => {
                    setBusqueda(e.target.value);
                    setResaltado(0);
                    setListaAbierta(true);
                  }}
                  onFocus={() => setListaAbierta(true)}
                  onBlur={() => setTimeout(() => setListaAbierta(false), 150)}
                  onKeyDown={teclaBuscador}
                  placeholder="Escribe el código o el nombre (ej: parlante jbl)"
                  autoComplete="off"
                />
              </div>
            </label>
            {listaAbierta && busqueda.trim() && (
              <ul className="kardex__sugerencias">
                {sugerencias.length === 0 ? (
                  <li className="kardex__sin-resultados">No hay productos que coincidan.</li>
                ) : (
                  sugerencias.map((p, i) => (
                    <li
                      key={p.idproducto}
                      className={i === resaltado ? 'kardex__sugerencia--activa' : undefined}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => elegirSugerencia(p)}
                      onMouseEnter={() => setResaltado(i)}
                    >
                      <span className="kardex__codigo">{p.idproducto}</span>
                      <span className="kardex__nombre">{p.nombre}</span>
                      <span className="kardex__stock">Stock {p.stock}</span>
                    </li>
                  ))
                )}
              </ul>
            )}
          </div>
          {producto && (
            <div className="kardex__elegido">
              <span>
                <strong>{producto.idproducto}</strong> — {producto.nombre}
                {producto.categoria && <small> · {producto.categoria}</small>}
              </span>
              <button type="button" className="crud__btn crud__btn--cancelar" onClick={() => elegirProducto('')}>
                Quitar
              </button>
            </div>
          )}
          {error && <p className="crud__error">{error}</p>}
        </div>
      </div>

      {producto && (
        <>
          <div className="crud__tarjetas">
            <StatCard icon={IconBox} color="#2563eb" value={producto.stock} label="Stock actual" />
            <StatCard icon={IconArrowRight} color="#15803d" value={`+${entradas}`} label="Entradas registradas" />
            <StatCard icon={IconArrowRight} color="#b91c1c" value={`-${salidas}`} label="Salidas registradas" />
            {producto.necesitaReposicion && (
              <StatCard icon={IconAlertTriangle} color="#b45309" value={producto.stockMinimo} label="Stock mínimo (reponer)" />
            )}
          </div>

          <form className="crud__main" onSubmit={guardarAjuste}>
            <div className="crud__seccion">
              <h2 className="crud__titulo-form">Registrar ajuste de inventario</h2>
              <div className="crud__campos">
                <label className="crud__campo">
                  Tipo
                  <select value={ajuste.tipo} onChange={(e) => setAjuste((a) => ({ ...a, tipo: e.target.value }))}>
                    <option value="AJUSTE">Ajuste por conteo (+ o -)</option>
                    <option value="MERMA">Merma (dañado, vencido, perdido)</option>
                  </select>
                </label>
                <label className="crud__campo">
                  Cantidad
                  <input
                    type="number"
                    step="1"
                    value={ajuste.cantidad}
                    onChange={(e) => setAjuste((a) => ({ ...a, cantidad: e.target.value }))}
                    placeholder={ajuste.tipo === 'MERMA' ? 'Ej: 2 (se resta)' : 'Ej: 5 o -3'}
                  />
                </label>
                <label className="crud__campo">
                  Motivo
                  <input
                    value={ajuste.motivo}
                    onChange={(e) => setAjuste((a) => ({ ...a, motivo: e.target.value }))}
                    placeholder="Ej: conteo físico del 21/10"
                    maxLength={255}
                  />
                </label>
              </div>
              {errorAjuste && <p className="crud__error">{errorAjuste}</p>}
            </div>
            <div className="crud__seccion crud__botones">
              <button type="submit" className="crud__btn crud__btn--guardar" disabled={guardando}>
                {guardando ? 'Guardando…' : 'Registrar ajuste'}
              </button>
            </div>
          </form>

          <div className="crud__main">
            <div className="crud__tabla-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Movimiento</th>
                    <th>Cantidad</th>
                    <th>Stock</th>
                    <th>Referencia</th>
                    <th>Motivo</th>
                    <th>Usuario</th>
                  </tr>
                </thead>
                <tbody>
                  {cargando ? (
                    <tr className="crud__fila-vacia">
                      <td colSpan={7}>Cargando…</td>
                    </tr>
                  ) : movimientos.length === 0 ? (
                    <tr className="crud__fila-vacia">
                      <td colSpan={7}>Este producto todavía no tiene movimientos.</td>
                    </tr>
                  ) : (
                    movimientos.map((m) => (
                      <tr key={m.id}>
                        <td>{formatearFecha(m.fecha)}</td>
                        <td>
                          <span className={`crud__badge ${TIPOS[m.tipo]?.badge ?? ''}`}>{TIPOS[m.tipo]?.nombre ?? m.tipo}</span>
                        </td>
                        <td style={{ color: m.cantidad > 0 ? '#15803d' : '#b91c1c', fontWeight: 700 }}>
                          {m.cantidad > 0 ? `+${m.cantidad}` : m.cantidad}
                        </td>
                        <td>{m.stockResultante ?? '—'}</td>
                        <td>{m.referencia}</td>
                        <td>{m.motivo}</td>
                        <td>{m.usuario}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default Kardex;
