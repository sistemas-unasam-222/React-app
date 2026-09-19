import { useState } from 'react';
import { PageHeader, StatCard } from '../../components/CrudPage/CrudPage.jsx';
import { IconBarChart, IconCash, IconBox, IconAlertTriangle } from '../../components/icons/icons.jsx';
import { claseBadgeEstado } from '../../utils/badges.js';
import './Reportes.css';

function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

const VENTAS_POR_CATEGORIA = [
  { categoria: 'Audio', ventas: 1850 },
  { categoria: 'Carga eléctrica', ventas: 1120 },
  { categoria: 'Conectividad', ventas: 640 },
  { categoria: 'Accesorios', ventas: 430 },
  { categoria: 'Imagen y video', ventas: 210 },
];

const PRODUCTOS_REPORTE = [
  { nombre: 'Parlante JBL GO4', categoria: 'Audio', ventas: 699.9, stock: 25, estado: 'Disponible' },
  { nombre: 'Cargador Samsung 45W TC', categoria: 'Carga eléctrica', ventas: 499.8, stock: 3, estado: 'Disponible' },
  { nombre: 'Parlante JBL Charge5', categoria: 'Audio', ventas: 0, stock: 0, estado: 'Agotado' },
  { nombre: 'USB Kingston 32 GB', categoria: 'Conectividad', ventas: 319.8, stock: 80, estado: 'Disponible' },
];

// Réplica simplificada de reportes.html: filtro de periodo, tarjetas KPI,
// ventas por categoría (barras) y estado del inventario (donut hecho con
// conic-gradient puro CSS, igual que el original), más la tabla de
// productos. Los gráficos JS del original (SVG dibujado a mano) se
// reemplazan por CSS simple — el dato que representan es el mismo.
function Reportes() {
  const [periodo, setPeriodo] = useState('mensual');

  const ventasTotal = VENTAS_POR_CATEGORIA.reduce((s, v) => s + v.ventas, 0);
  const unidades = 214;
  const activos = PRODUCTOS_REPORTE.filter((p) => p.estado !== 'Deshabilitado').length;
  const alertas = PRODUCTOS_REPORTE.filter((p) => p.stock <= 5 && p.estado !== 'Deshabilitado').length;

  const maxVenta = Math.max(...VENTAS_POR_CATEGORIA.map((v) => v.ventas));

  const normales = PRODUCTOS_REPORTE.filter((p) => p.estado === 'Disponible').length;
  const bajos = PRODUCTOS_REPORTE.filter((p) => p.estado === 'Disponible' && p.stock <= 5).length;
  const agotados = PRODUCTOS_REPORTE.filter((p) => p.estado === 'Agotado').length;
  const totalProductos = PRODUCTOS_REPORTE.length || 1;
  const pNormal = ((normales - bajos) / totalProductos) * 100;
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
        </div>
      </div>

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
              {VENTAS_POR_CATEGORIA.map((item) => (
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
              {PRODUCTOS_REPORTE.map((p) => (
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
