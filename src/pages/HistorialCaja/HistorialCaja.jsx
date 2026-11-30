import { useEffect, useRef, useState } from 'react';
import { PageHeader, StatCard } from '../../components/CrudPage/CrudPage.jsx';
import CuadreTurno from '../../components/CuadreTurno/CuadreTurno.jsx';
import { IconAlertTriangle, IconCart, IconCash, IconCheck } from '../../components/icons/icons.jsx';
import { listarHistorialCaja, obtenerResumenTurno } from '../../api/caja.js';
import { mensajeDeError } from '../../api/errores.js';
import { obtenerNegocio } from '../../api/negocio.js';
import { htmlCierreCaja, imprimirHtml } from '../../utils/ticket.js';
import { obtenerSesion } from '../../auth/sesion.js';
import { DUENO } from '../../auth/permisos.js';
import './HistorialCaja.css';

const ZONA = 'America/Lima';

function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

// Fecha 'AAAA-MM-DD' en hora de Perú (para los filtros y el backend)
function fechaIso(fecha) {
  return fecha.toLocaleDateString('en-CA', { timeZone: ZONA });
}

function formatearFecha(fecha) {
  return new Date(fecha).toLocaleDateString('es-PE', { timeZone: ZONA, dateStyle: 'short' });
}

function formatearHora(fecha) {
  return new Date(fecha).toLocaleTimeString('es-PE', { timeZone: ZONA, hour: '2-digit', minute: '2-digit' });
}

function cuadro(diferencia) {
  return Math.abs(diferencia) < 0.005;
}

// Diferencia del arqueo: verde si cuadró; si no, roja (faltó) o ámbar (sobró)
function BadgeDiferencia({ diferencia }) {
  if (cuadro(diferencia)) return <span className="crud__badge crud__badge--verde">Cuadró</span>;
  const clase = diferencia < 0 ? 'crud__badge--rojo' : 'crud__badge--ambar';
  return (
    <span className={`crud__badge ${clase}`}>
      {diferencia > 0 ? '+' : '−'}
      {formatearSoles(Math.abs(diferencia))}
    </span>
  );
}

// Historial de cierres de caja (GET /api/turnos-caja/historial): por defecto
// el último mes. El dueño ve los cierres de todos; cada cajero o vendedor, solo
// los suyos (lo filtra el backend). Al elegir un cierre se muestra su cuadre
// completo, igual que en Control de Turno, y se puede volver a imprimir.
function HistorialCaja() {
  const esDueno = obtenerSesion()?.codigoRol === DUENO;
  const hoy = new Date();
  const [desde, setDesde] = useState(() => fechaIso(new Date(hoy.getTime() - 30 * 24 * 3600 * 1000)));
  const [hasta, setHasta] = useState(() => fechaIso(hoy));
  const [idCaja, setIdCaja] = useState('');
  const [idResponsable, setIdResponsable] = useState('');

  const [cierres, setCierres] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [elegido, setElegido] = useState(null);
  const [resumen, setResumen] = useState(null);
  const [errorDetalle, setErrorDetalle] = useState('');
  const detalleRef = useRef(null);

  function cargar(nuevoDesde, nuevoHasta) {
    setCargando(true);
    setError('');
    setElegido(null);
    listarHistorialCaja({ desde: nuevoDesde, hasta: nuevoHasta })
      .then(setCierres)
      .catch((e) => {
        setCierres([]);
        setError(mensajeDeError(e, 'No se pudo cargar el historial.'));
      })
      .finally(() => setCargando(false));
  }

  useEffect(() => {
    listarHistorialCaja({ desde, hasta })
      .then(setCierres)
      .catch((e) => setError(mensajeDeError(e, 'No se pudo cargar el historial.')))
      .finally(() => setCargando(false));
    // Solo la primera carga: luego se recarga al cambiar las fechas
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function cambiarFechas(nuevoDesde, nuevoHasta) {
    setDesde(nuevoDesde);
    setHasta(nuevoHasta);
    if (nuevoDesde && nuevoHasta) cargar(nuevoDesde, nuevoHasta);
  }

  async function verDetalle(cierre) {
    setElegido(cierre);
    setResumen(null);
    setErrorDetalle('');
    requestAnimationFrame(() => detalleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    try {
      setResumen(await obtenerResumenTurno(cierre.idTurnoCaja));
    } catch (e) {
      setErrorDetalle(mensajeDeError(e, 'No se pudo cargar el cuadre de este cierre.'));
    }
  }

  async function reimprimir() {
    const negocio = await obtenerNegocio().catch(() => null);
    imprimirHtml(
      htmlCierreCaja({
        turno: elegido,
        resumen,
        negocio,
        responsable: elegido.responsable,
        contado: elegido.montoContado,
      })
    );
  }

  // Opciones de los filtros a partir de los cierres cargados
  const cajas = [...new Map(cierres.map((c) => [c.idCaja, c.nombreCaja])).entries()];
  const responsables = [...new Map(cierres.map((c) => [String(c.idColaborador), c.responsable])).entries()];

  const visibles = cierres.filter(
    (c) => (!idCaja || c.idCaja === idCaja) && (!idResponsable || String(c.idColaborador) === idResponsable)
  );
  const totalVendido = visibles.reduce((s, c) => s + c.totalVendido, 0);
  const conDiferencia = visibles.filter((c) => !cuadro(c.diferencia));
  const sumaDiferencias = visibles.reduce((s, c) => s + c.diferencia, 0);
  const columnas = esDueno ? 9 : 8;

  return (
    <div className="crud">
      <PageHeader icon={IconCash} color="#0ea5e9" title="Historial de Caja" subtitle="Cierres de turno y sus cuadres" />

      <div className="crud__main">
        <div className="crud__seccion">
          <div className="crud__campos">
            <label className="crud__campo">
              Desde
              <input type="date" value={desde} max={hasta} onChange={(e) => cambiarFechas(e.target.value, hasta)} />
            </label>
            <label className="crud__campo">
              Hasta
              <input type="date" value={hasta} min={desde} onChange={(e) => cambiarFechas(desde, e.target.value)} />
            </label>
            <label className="crud__campo">
              Caja
              <select value={idCaja} onChange={(e) => setIdCaja(e.target.value)}>
                <option value="">Todas</option>
                {cajas.map(([id, nombre]) => (
                  <option key={id} value={id}>
                    {nombre}
                  </option>
                ))}
              </select>
            </label>
            {esDueno && (
              <label className="crud__campo">
                Responsable
                <select value={idResponsable} onChange={(e) => setIdResponsable(e.target.value)}>
                  <option value="">Todos</option>
                  {responsables.map(([id, nombre]) => (
                    <option key={id} value={id}>
                      {nombre}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {error && <p className="crud__error">{error}</p>}
        </div>
      </div>

      <div className="crud__tarjetas">
        <StatCard icon={IconCheck} color="#2563eb" value={visibles.length} label="Cierres" />
        <StatCard icon={IconCart} color="#15803d" value={formatearSoles(totalVendido)} label="Total vendido" />
        <StatCard icon={IconAlertTriangle} color="#b45309" value={conDiferencia.length} label="Cierres con diferencia" />
        <StatCard
          icon={IconCash}
          color={sumaDiferencias < -0.005 ? '#b91c1c' : '#0ea5e9'}
          value={formatearSoles(sumaDiferencias)}
          label="Suma de diferencias"
        />
      </div>

      <div className="crud__main">
        <div className="crud__tabla-wrap">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Caja</th>
                {esDueno && <th>Responsable</th>}
                <th>Horario</th>
                <th>Inicial</th>
                <th>Vendido</th>
                <th>Efectivo esperado</th>
                <th>Contado</th>
                <th>Diferencia</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr className="crud__fila-vacia">
                  <td colSpan={columnas}>Cargando…</td>
                </tr>
              ) : visibles.length === 0 ? (
                <tr className="crud__fila-vacia">
                  <td colSpan={columnas}>No hay cierres de caja en estas fechas.</td>
                </tr>
              ) : (
                visibles.map((c) => (
                  <tr
                    key={c.idTurnoCaja}
                    className={`historial-caja__fila${elegido?.idTurnoCaja === c.idTurnoCaja ? ' historial-caja__fila--elegida' : ''}`}
                    onClick={() => verDetalle(c)}
                    title={c.justificacion ? `Justificación: ${c.justificacion}` : 'Ver el cuadre de este cierre'}
                  >
                    <td>{formatearFecha(c.apertura)}</td>
                    <td>{c.nombreCaja}</td>
                    {esDueno && <td>{c.responsable}</td>}
                    <td>
                      {formatearHora(c.apertura)} – {formatearHora(c.cierre)}
                    </td>
                    <td>{formatearSoles(c.montoInicial)}</td>
                    <td>
                      {formatearSoles(c.totalVendido)}
                      <small className="historial-caja__detalle">
                        {c.cantidadVentas} venta{c.cantidadVentas === 1 ? '' : 's'}
                      </small>
                    </td>
                    <td>{formatearSoles(c.esperadoEnCaja)}</td>
                    <td>{formatearSoles(c.montoContado)}</td>
                    <td>
                      <BadgeDiferencia diferencia={c.diferencia} />
                      {c.anuladasDespuesDelCierre > 0 && (
                        <small className="historial-caja__anulada-despues" title="Venta anulada después de cerrar el turno">
                          {c.anuladasDespuesDelCierre} anulada(s) después
                        </small>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {elegido && (
        <div className="crud__main historial-caja__panel" ref={detalleRef}>
          <div className="crud__seccion">
            <h2 className="crud__titulo-form">
              Cuadre del cierre — {elegido.nombreCaja}, {formatearFecha(elegido.apertura)}
            </h2>
            <div className="historial-caja__arqueo">
              <span>
                <strong>Responsable:</strong> {elegido.responsable}
              </span>
              <span>
                <strong>Horario:</strong> {formatearHora(elegido.apertura)} – {formatearHora(elegido.cierre)}
              </span>
              <span>
                <strong>Efectivo esperado:</strong> {formatearSoles(elegido.esperadoEnCaja)}
              </span>
              <span>
                <strong>Contado:</strong> {formatearSoles(elegido.montoContado)}
              </span>
              <span>
                <strong>Diferencia:</strong> <BadgeDiferencia diferencia={elegido.diferencia} />
              </span>
            </div>
            {elegido.anuladasDespuesDelCierre > 0 && (
              <p className="historial-caja__aviso">
                <strong>Aviso:</strong> después de cerrar este turno se anularon {elegido.anuladasDespuesDelCierre}{' '}
                venta(s) por {formatearSoles(elegido.montoAnuladoDespuesDelCierre)}. El cierre guardado (esperado, contado
                y diferencia) no cambia; el cuadre de abajo ya no cuenta esas ventas.
              </p>
            )}
            {elegido.justificacion && (
              <p className="historial-caja__justificacion">
                <strong>Justificación:</strong> {elegido.justificacion}
              </p>
            )}
            {errorDetalle ? (
              <p className="crud__error">{errorDetalle}</p>
            ) : resumen ? (
              <CuadreTurno resumen={resumen} />
            ) : (
              <p>Cargando cuadre…</p>
            )}
          </div>
          <div className="crud__seccion crud__botones">
            <button type="button" className="crud__btn crud__btn--guardar" onClick={reimprimir} disabled={!resumen}>
              Reimprimir cuadre
            </button>
            <button type="button" className="crud__btn crud__btn--cancelar" onClick={() => setElegido(null)}>
              Cerrar detalle
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default HistorialCaja;
