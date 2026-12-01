import { useEffect, useState } from 'react';
import { PageHeader, StatCard } from '../../components/CrudPage/CrudPage.jsx';
import { IconBarChart, IconCash, IconBox, IconAlertTriangle } from '../../components/icons/icons.jsx';
import { claseBadgeEstado } from '../../utils/badges.js';
import { obtenerDatosReporte } from '../../api/reportes.js';
import { mensajeDeError } from '../../api/errores.js';
import { listarContratosPorVencer } from '../../api/colaboradores.js';

// Aviso de contratos: los que vencen en los próximos días (máximo unos pocos)
const DIAS_AVISO_CONTRATO = 15;
const MAX_CONTRATOS_AVISO = 5;
import './Reportes.css';

function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

const DIA_MS = 24 * 60 * 60 * 1000;

// Rango de fechas [desde, hasta] según el periodo elegido
function rangoDelPeriodo(periodo, desdeManual, hastaManual) {
  const ahora = new Date();
  const inicioHoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  if (periodo === 'diario') return [inicioHoy, new Date(inicioHoy.getTime() + DIA_MS - 1)];
  if (periodo === 'semanal') return [new Date(inicioHoy.getTime() - 6 * DIA_MS), ahora];
  if (periodo === 'mensual') return [new Date(inicioHoy.getTime() - 29 * DIA_MS), ahora];
  const desde = desdeManual ? new Date(`${desdeManual}T00:00:00`) : new Date(0);
  const hasta = hastaManual ? new Date(`${hastaManual}T23:59:59`) : ahora;
  return [desde, hasta];
}

// Reportes conectados al backend: se calculan con las ventas (con su detalle)
// y los productos. Filtro de periodo, tarjetas KPI, ventas por categoría
// (barras), estado del inventario (donut con conic-gradient) y tabla de
// productos con sus ventas del periodo.
function Reportes() {
  const [periodo, setPeriodo] = useState('mensual');
  const [desdeManual, setDesdeManual] = useState('');
  const [hastaManual, setHastaManual] = useState('');
  const [datos, setDatos] = useState({ ventas: [], productos: [] });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [porVencer, setPorVencer] = useState([]);
  useEffect(() => {
    listarContratosPorVencer(DIAS_AVISO_CONTRATO)
      .then(setPorVencer)
      .catch(() => setPorVencer([]));
  }, []);

  useEffect(() => {
    obtenerDatosReporte()
      .then(setDatos)
      .catch((e) => setError(mensajeDeError(e)))
      .finally(() => setCargando(false));
  }, []);

  const [desde, hasta] = rangoDelPeriodo(periodo, desdeManual, hastaManual);
  const ventasPeriodo = datos.ventas.filter((v) => v.fecha >= desde && v.fecha <= hasta);

  // Ventas (S/) y unidades por producto en el periodo
  const ventasPorProducto = new Map();
  let unidades = 0;
  ventasPeriodo.forEach((v) =>
    v.detalles.forEach((d) => {
      ventasPorProducto.set(d.idProducto, (ventasPorProducto.get(d.idProducto) ?? 0) + d.total);
      unidades += d.cantidad;
    })
  );

  const productosReporte = datos.productos.map((p) => ({
    nombre: p.nombre,
    categoria: p.categoria,
    ventas: ventasPorProducto.get(p.idproducto) ?? 0,
    stock: p.stock,
    estado: p.stock <= 0 ? 'Agotado' : p.estado,
    bajo: p.necesitaReposicion && p.stock > 0,
  }));

  const ventasPorCategoria = [];
  productosReporte.forEach((p) => {
    const existente = ventasPorCategoria.find((c) => c.categoria === p.categoria);
    if (existente) existente.ventas += p.ventas;
    else ventasPorCategoria.push({ categoria: p.categoria, ventas: p.ventas });
  });
  ventasPorCategoria.sort((a, b) => b.ventas - a.ventas);

  const ventasTotal = ventasPeriodo.reduce((s, v) => s + v.total, 0);
  const activos = productosReporte.filter((p) => p.estado === 'Disponible').length;
  const alertas = datos.productos.filter((p) => p.necesitaReposicion).length;

  const maxVenta = Math.max(1, ...ventasPorCategoria.map((v) => v.ventas));

  const bajos = productosReporte.filter((p) => p.estado === 'Disponible' && p.bajo).length;
  const normales = productosReporte.filter((p) => p.estado === 'Disponible').length - bajos;
  const agotados = productosReporte.filter((p) => p.estado === 'Agotado').length;
  const totalProductos = productosReporte.length || 1;
  const pNormal = (normales / totalProductos) * 100;
  const pBajo = (bajos / totalProductos) * 100;
  const pAgotado = (agotados / totalProductos) * 100;

  return (
    <div className="crud">
      <PageHeader icon={IconBarChart} color="#f43f5e" title="Reportes" subtitle="Panel de análisis del negocio" />

      {alertas > 0 && (
        <div className="reportes__alerta">
          <IconAlertTriangle size={18} />
          {alertas} producto(s) con stock bajo necesitan reposición.
        </div>
      )}

      <div className="reportes__fila-filtro">
      <div className="crud__main reportes__filtro">
        <div className="crud__seccion">
          <label className="crud__campo reportes__campo-periodo">
            Periodo
            <select value={periodo} onChange={(e) => setPeriodo(e.target.value)}>
              <option value="diario">Diario</option>
              <option value="semanal">Semanal</option>
              <option value="mensual">Mensual</option>
              <option value="personalizado">Personalizado</option>
            </select>
          </label>
          {periodo === 'personalizado' && (
            <>
              <label className="crud__campo reportes__campo-periodo">
                Desde
                <input type="date" value={desdeManual} onChange={(e) => setDesdeManual(e.target.value)} />
              </label>
              <label className="crud__campo reportes__campo-periodo">
                Hasta
                <input type="date" value={hastaManual} onChange={(e) => setHastaManual(e.target.value)} />
              </label>
            </>
          )}
        </div>
      </div>

      {/* Próximos contratos a vencer: solo los de los próximos días, no todo el personal */}
      <div className="crud__main reportes__filtro reportes__contratos">
        <div className="crud__seccion">
          <h3 className="reportes__contratos-titulo">Próximos contratos a vencer</h3>
          {porVencer.length === 0 ? (
            <p className="reportes__contratos-vacio">Ningún contrato vence en los próximos {DIAS_AVISO_CONTRATO} días.</p>
          ) : (
            <ul className="reportes__contratos-lista">
              {porVencer.slice(0, MAX_CONTRATOS_AVISO).map((c) => (
                <li key={c.idcontrato}>
                  <span>
                    <strong>{c.nombreColaborador}</strong>
                    <small>{c.cargo}</small>
                  </span>
                  <span className={c.diasRestantes <= 3 ? 'reportes__contratos-dias reportes__contratos-dias--pronto' : 'reportes__contratos-dias'}>
                    {c.diasRestantes === 0 ? 'Vence hoy' : c.diasRestantes === 1 ? 'Vence mañana' : `En ${c.diasRestantes} días`}
                    <small>{new Date(`${c.fechaFin}T00:00:00`).toLocaleDateString('es-PE')}</small>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {porVencer.length > MAX_CONTRATOS_AVISO && (
            <p className="reportes__contratos-vacio">y {porVencer.length - MAX_CONTRATOS_AVISO} más en Colaboradores.</p>
          )}
        </div>
      </div>
      </div>

      {error && <p className="crud__error">{error}</p>}
      {cargando && <p>Cargando…</p>}

      <div className="crud__tarjetas">
        <StatCard icon={IconCash} color="#15803d" value={formatearSoles(ventasTotal)} label="Ventas" />
        <StatCard icon={IconBox} color="#2563eb" value={unidades} label="Unidades vendidas" />
        <StatCard icon={IconBox} color="#0ea5e9" value={activos} label="Productos activos" />
        <StatCard icon={IconAlertTriangle} color="#b91c1c" value={alertas} label="Alertas de stock" />
      </div>

      <div className="reportes__graficos">
        <div className="crud__main reportes__panel">
          <div className="crud__seccion">
            <h2 className="crud__titulo-form">Ventas por categoría</h2>
            <div className="reportes__barras">
              {ventasPorCategoria.map((item) => (
                <div className="reportes__barra-fila" key={item.categoria}>
                  <span className="reportes__barra-label">{item.categoria}</span>
                  <div className="reportes__barra-pista">
                    <div
                      className="reportes__barra-valor"
                      style={{ width: `${(item.ventas / maxVenta) * 100}%` }}
                    />
                  </div>
                  <span className="reportes__barra-cifra">{formatearSoles(item.ventas)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="crud__main reportes__panel">
          <div className="crud__seccion reportes__donut-seccion">
            <h2 className="crud__titulo-form">Estado del inventario</h2>
            <div
              className="reportes__donut"
              style={{
                background: `conic-gradient(#15803d 0 ${pNormal}%, #b45309 ${pNormal}% ${pNormal + pBajo}%, #b91c1c ${pNormal + pBajo}% ${pNormal + pBajo + pAgotado}%, #e9edf5 ${pNormal + pBajo + pAgotado}% 100%)`,
              }}
            >
              <div className="reportes__donut-centro">{activos}</div>
            </div>
            <ul className="reportes__leyenda">
              <li>
                <span className="reportes__punto" style={{ background: '#15803d' }} /> Normal
              </li>
              <li>
                <span className="reportes__punto" style={{ background: '#b45309' }} /> Bajo stock
              </li>
              <li>
                <span className="reportes__punto" style={{ background: '#b91c1c' }} /> Agotado
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="crud__main">
        <div className="crud__tabla-wrap">
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Categoría</th>
                <th>Ventas (S/)</th>
                <th>Stock</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {productosReporte.map((p) => (
                <tr key={p.nombre}>
                  <td>{p.nombre}</td>
                  <td>{p.categoria}</td>
                  <td>{formatearSoles(p.ventas)}</td>
                  <td>{p.stock}</td>
                  <td>
                    <span className={`crud__badge ${claseBadgeEstado(p.estado)}`}>{p.estado}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Reportes;
