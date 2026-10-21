import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconBarChart, IconCart, IconCash, IconRepeat } from '../../components/icons/icons.jsx';
import { listarColaboradoresOpciones, obtenerTurnoAbierto } from '../../api/caja.js';
import { listarVentas } from '../../api/ventas.js';
import { CAJA, SOLO_DUENO, TODOS, tieneRol } from '../../auth/permisos.js';
import { obtenerSesion } from '../../auth/sesion.js';
import { RUTAS } from '../../rutas.js';
import './Inicio.css';

function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

function formatearHora(fecha) {
  return new Date(fecha).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
}

function saludo() {
  const hora = new Date().getHours();
  if (hora < 12) return 'Buenos días';
  if (hora < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

// Accesos directos a lo que más se usa en el día a día.
// `requiereTurno`: solo se habilita con un turno de caja abierto.
// `roles`: quién ve cada acceso (los mismos permisos que su página).
const ACCIONES = [
  {
    titulo: 'Abrir Punto de Venta',
    descripcion: 'Registrar una venta',
    icono: IconCart,
    ruta: RUTAS.puntoDeVenta,
    roles: TODOS,
    color: '#6366f1',
    principal: true,
    requiereTurno: true,
  },
  {
    titulo: 'Control de Caja',
    descripcion: 'Apertura, cierre y arqueo',
    icono: IconCash,
    ruta: RUTAS.turno,
    roles: CAJA,
    color: '#0ea5e9',
  },
  {
    titulo: 'Registrar Flujos',
    descripcion: 'Ingresos y egresos de caja',
    icono: IconRepeat,
    ruta: RUTAS.movimientos,
    roles: CAJA,
    color: '#f59e0b',
    requiereTurno: true,
  },
  {
    titulo: 'Reportes',
    descripcion: 'Ventas y rendimiento',
    icono: IconBarChart,
    ruta: RUTAS.reportes,
    roles: SOLO_DUENO,
    color: '#f43f5e',
  },
];

// Inicio del dashboard: accesos rápidos + monitoreo del turno de caja actual
// (estado, cajero, apertura, fondo inicial y sus últimas ventas).
function Inicio() {
  const navigate = useNavigate();
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const [turno, setTurno] = useState(null);
  const [cajero, setCajero] = useState('');
  const [ventasTurno, setVentasTurno] = useState([]);

  useEffect(() => {
    async function cargar() {
      try {
        const t = await obtenerTurnoAbierto();
        setTurno(t);
        if (t) {
          const [colaboradores, ventas] = await Promise.all([
            listarColaboradoresOpciones().catch(() => []),
            listarVentas().catch(() => []),
          ]);
          setCajero(colaboradores.find((c) => c.value === String(t.idColaborador))?.label ?? '—');
          // Ventas del turno: por idTurnoCaja (backend nuevo) o, si no viene,
          // las registradas desde la hora de apertura.
          const desde = new Date(t.apertura).getTime();
          setVentasTurno(
            ventas.filter((v) =>
              v.idTurnoCaja != null ? v.idTurnoCaja === t.idTurnoCaja : new Date(v.fecha).getTime() >= desde
            )
          );
        }
      } catch {
        setError(true);
      } finally {
        setCargando(false);
      }
    }
    cargar();
  }, []);

  // Las ventas anuladas no suman al total del turno
  const totalTurno = ventasTurno.filter((v) => !v.anulada).reduce((s, v) => s + v.total, 0);
  const fecha = new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
  const hoy = fecha.charAt(0).toUpperCase() + fecha.slice(1);

  return (
    <div className="inicio">
      <header className="inicio__cabecera">
        <div>
          <h1>{saludo()}</h1>
          <p>
            Multiservicios Cristian · <span className="inicio__fecha">{hoy}</span>
          </p>
        </div>
        {!cargando && !error && (
          <span className={`inicio__estado-chip ${turno ? 'inicio__estado-chip--abierta' : ''}`}>
            <span className="inicio__punto" />
            {turno ? 'Caja abierta' : 'Caja cerrada'}
          </span>
        )}
      </header>

      <h2 className="inicio__seccion">Acciones rápidas</h2>
      <div className="inicio__acciones">
        {ACCIONES.filter((accion) => tieneRol(obtenerSesion(), accion.roles)).map(({ titulo, descripcion, icono: Icono, ruta, color, principal, requiereTurno }) => {
          const bloqueada = requiereTurno && !cargando && !turno;
          return (
            <button
              key={ruta}
              type="button"
              className={`inicio__accion ${principal ? 'inicio__accion--principal' : ''}`}
              style={{ '--accion-color': color }}
              onClick={() => navigate(ruta)}
              disabled={bloqueada}
              title={bloqueada ? 'Primero apertura un turno de caja' : ''}
            >
              <span className="inicio__accion-icono">
                <Icono size={20} />
              </span>
              <span className="inicio__accion-texto">
                <strong>{titulo}</strong>
                <small>{bloqueada ? 'Requiere caja abierta' : descripcion}</small>
              </span>
            </button>
          );
        })}
      </div>

      <h2 className="inicio__seccion">Monitoreo en tiempo real</h2>
      <div className="inicio__monitoreo">
        <section className="inicio__card inicio__card--turno">
          <h3 className="inicio__card-titulo">
            <span className="inicio__titulo-icono" style={{ '--icono-color': '#10b981' }}>
              <IconCash size={16} />
            </span>
            Estado del turno actual
          </h3>
          {cargando ? (
            <p className="inicio__vacio">Cargando…</p>
          ) : error ? (
            <p className="inicio__vacio inicio__vacio--error">No se pudo conectar con el servidor.</p>
          ) : (
            <dl className="inicio__datos">
              <div>
                <dt>Estado de caja</dt>
                <dd>
                  <span className={`inicio__badge ${turno ? 'inicio__badge--abierta' : 'inicio__badge--cerrada'}`}>
                    {turno ? 'Abierta' : 'Cerrada'}
                  </span>
                </dd>
              </div>
              {turno ? (
                <>
                  <div>
                    <dt>Caja</dt>
                    <dd>{turno.nombreCaja ?? turno.idCaja}</dd>
                  </div>
                  <div>
                    <dt>Cajero en turno</dt>
                    <dd>{cajero}</dd>
                  </div>
                  <div>
                    <dt>Hora de apertura</dt>
                    <dd>{formatearHora(turno.apertura)}</dd>
                  </div>
                  <div>
                    <dt>Fondo inicial</dt>
                    <dd>{formatearSoles(turno.montoInicial)}</dd>
                  </div>
                  <div>
                    <dt>Vendido en el turno</dt>
                    <dd className="inicio__destacado">{formatearSoles(totalTurno)}</dd>
                  </div>
                </>
              ) : (
                <div className="inicio__sin-turno">
                  <p>No hay un turno de caja abierto.</p>
                  <button
                    type="button"
                    className="inicio__boton"
                    onClick={() => navigate(RUTAS.turno)}
                  >
                    Aperturar caja
                  </button>
                </div>
              )}
            </dl>
          )}
        </section>

        <section className="inicio__card inicio__card--ventas">
          <h3 className="inicio__card-titulo">
            <span className="inicio__titulo-icono" style={{ '--icono-color': '#f43f5e' }}>
              <IconCart size={16} />
            </span>
            Últimas 5 ventas del turno
            {ventasTurno.length > 0 && <span className="inicio__pill">{ventasTurno.length} en el turno</span>}
          </h3>
          <div className="inicio__tabla-scroll">
            <table className="inicio__tabla">
              <thead>
                <tr>
                  <th>N° Recibo</th>
                  <th>Hora</th>
                  <th>Cliente</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {ventasTurno.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="inicio__vacio">
                      {cargando
                        ? 'Cargando…'
                        : turno
                          ? 'No hay ventas registradas en el turno actual.'
                          : 'Abre un turno de caja para empezar a vender.'}
                    </td>
                  </tr>
                ) : (
                  ventasTurno.slice(0, 5).map((v) => (
                    <tr key={v.codigo}>
                      <td>V-{String(v.codigo).padStart(4, '0')}</td>
                      <td>{formatearHora(v.fecha)}</td>
                      <td className="inicio__cliente">{v.cliente}</td>
                      <td className="inicio__total">{formatearSoles(v.total)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Inicio;
