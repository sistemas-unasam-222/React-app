import { useEffect, useState } from 'react';
import { PageHeader, StatCard } from '../../components/CrudPage/CrudPage.jsx';
import { IconBox, IconCheck, IconAlertTriangle, IconSearch } from '../../components/icons/icons.jsx';
import { listarProductosParaVenta } from '../../api/productos.js';
import { mensajeDeError } from '../../api/errores.js';
import { coincideBusqueda } from '../../utils/busqueda.js';
import { claseBadgeEstado } from '../../utils/badges.js';
import { imagenOptimizada } from '../../utils/imagenes.js';

function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

// Consulta de productos para cajero y vendedor (solo lectura): precio de
// venta, stock, categoría y calidad, para responder a los clientes. Usa el
// catálogo de venta (sin precio de compra ni stock mínimo).
function ConsultaProductos() {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    listarProductosParaVenta()
      .then(setProductos)
      .catch((e) => setError(mensajeDeError(e)))
      .finally(() => setCargando(false));
  }, []);

  const filtrados = productos.filter((p) =>
    coincideBusqueda(`${p.idproducto} ${p.nombre} ${p.categoria} ${p.calidad}`, busqueda)
  );
  const disponibles = productos.filter((p) => p.stock > 0).length;
  const agotados = productos.length - disponibles;

  return (
    <div className="crud">
      <PageHeader icon={IconBox} color="#f97316" title="Productos" subtitle="Consulta de precios y stock" />

      <div className="crud__tarjetas">
        <StatCard icon={IconCheck} color="#2563eb" value={productos.length} label="Productos" />
        <StatCard icon={IconBox} color="#15803d" value={disponibles} label="Con stock" />
        <StatCard icon={IconAlertTriangle} color="#b91c1c" value={agotados} label="Agotados" />
      </div>

      <div className="crud__main">
        <div className="crud__seccion crud__busqueda">
          <div className="crud__busqueda-wrap">
            <IconSearch size={16} />
            <input
              type="text"
              placeholder="Buscar por nombre, código, categoría o calidad…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              autoFocus
            />
          </div>
          <span className="crud__contador">{filtrados.length} producto(s)</span>
        </div>

        <div className="crud__tabla-wrap">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Nombre</th>
                <th>Categoría</th>
                <th>Calidad</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr className="crud__fila-vacia">
                  <td colSpan={7}>Cargando…</td>
                </tr>
              ) : error ? (
                <tr className="crud__fila-vacia">
                  <td colSpan={7}>
                    <span className="crud__error">{error}</span>
                  </td>
                </tr>
              ) : filtrados.length === 0 ? (
                <tr className="crud__fila-vacia">
                  <td colSpan={7}>{busqueda ? `No hay resultados para "${busqueda}".` : 'Sin productos.'}</td>
                </tr>
              ) : (
                filtrados.map((p) => (
                  <tr key={p.idproducto}>
                    <td>{p.idproducto}</td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {p.imagen && (
                          <img
                            src={imagenOptimizada(p.imagen, 80)}
                            alt=""
                            loading="lazy"
                            style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }}
                          />
                        )}
                        {p.nombre}
                      </span>
                    </td>
                    <td>{p.categoria}</td>
                    <td>{p.calidad}</td>
                    <td>{formatearSoles(p.precioVenta)}</td>
                    <td
                      style={p.stock <= 0 || p.necesitaReposicion ? { color: '#b91c1c', fontWeight: 700 } : undefined}
                      title={p.necesitaReposicion && p.stock > 0 ? 'Stock bajo: avisar al dueño para reponer' : undefined}
                    >
                      {p.stock}
                    </td>
                    <td>
                      <span className={`crud__badge ${claseBadgeEstado(p.estado)}`}>{p.estado}</span>
                    </td>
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

export default ConsultaProductos;
