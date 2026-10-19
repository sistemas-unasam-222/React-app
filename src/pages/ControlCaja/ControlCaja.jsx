import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/CrudPage/CrudPage.jsx';
import { IconCart, IconCash } from '../../components/icons/icons.jsx';
import {
  abrirTurno,
  cerrarTurno,
  listarCajasOpciones,
  listarColaboradoresOpciones,
  listarMovimientosDeTurno,
  obtenerTurnoAbierto,
  totalVentasDesde,
} from '../../api/caja.js';
import { mensajeDeError } from '../../api/errores.js';
import './ControlCaja.css';

function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

function formatearHora(fechaIso) {
  return new Date(fechaIso).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
}

// Apertura y cierre de turno de caja (arqueo), conectado al backend
// (/api/turnos-caja). Lo esperado en caja es: monto inicial + ventas desde la
// apertura + movimientos manuales (ingresos suman, egresos restan). La
// diferencia de arqueo es lo encontrado físicamente menos lo esperado. El
// backend no guarda la justificación: solo se exige en pantalla.
// Acceso directo al punto de venta: solo se habilita con un turno abierto,
// porque sin turno no se pueden registrar ventas.
function BotonIrAVentas({ habilitado }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      className="crud__btn crud__btn--nuevo control-caja__ir-ventas"
      onClick={() => navigate('/dashboard/transacciones/ventas')}
      disabled={!habilitado}
      title={habilitado ? 'Ir al punto de venta' : 'Primero apertura un turno de caja'}
    >
      <IconCart size={16} />
      Ir a Ventas
    </button>
  );
}

function ControlCaja() {
  const [cargando, setCargando] = useState(true);
  const [turno, setTurno] = useState(null);
  const [ventasAcumuladas, setVentasAcumuladas] = useState(0);
  const [movimientosNeto, setMovimientosNeto] = useState(0);
  const [cajas, setCajas] = useState([]);
  const [colaboradores, setColaboradores] = useState([]);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const [idCaja, setIdCaja] = useState('');
  const [idColaborador, setIdColaborador] = useState('');
  const [montoInicial, setMontoInicial] = useState('100.00');

  const [montoFisicoReal, setMontoFisicoReal] = useState('');
  const [justificacion, setJustificacion] = useState('');

  async function cargarTotalesDelTurno(t) {
    const [ventas, movimientos] = await Promise.all([
      totalVentasDesde(t.apertura),
      listarMovimientosDeTurno(t.idTurnoCaja),
    ]);
    setVentasAcumuladas(ventas);
    setMovimientosNeto(movimientos.reduce((s, m) => s + Number(m.monto ?? 0), 0));
  }

  useEffect(() => {
    listarCajasOpciones().then(setCajas).catch(() => setCajas([]));
    listarColaboradoresOpciones().then(setColaboradores).catch(() => setColaboradores([]));
    obtenerTurnoAbierto()
      .then(async (t) => {
        setTurno(t);
        if (t) await cargarTotalesDelTurno(t);
      })
      .catch((e) => setError(mensajeDeError(e)))
      .finally(() => setCargando(false));
  }, []);

  async function aperturarTurno(evento) {
    evento.preventDefault();
    if (!idCaja || !idColaborador) {
      setError('Selecciona la caja y el colaborador responsable.');
      return;
    }
    setError('');
    setGuardando(true);
    try {
      const nuevo = await abrirTurno({ idCaja, idColaborador, montoInicial });
      setTurno(nuevo);
      setVentasAcumuladas(0);
      setMovimientosNeto(0);
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudo abrir el turno (puede que esa caja ya tenga un turno abierto).'));
    } finally {
      setGuardando(false);
    }
  }

  const esperado = Number(turno?.montoInicial ?? 0) + ventasAcumuladas + movimientosNeto;
  const diferencia = montoFisicoReal === '' ? 0 : Number(montoFisicoReal) - esperado;
  const hayDiferencia = montoFisicoReal !== '' && Math.abs(diferencia) >= 0.005;

  async function manejarCierre(evento) {
    evento.preventDefault();
    if (hayDiferencia && !justificacion.trim()) {
      setError('Justifica la diferencia de arqueo.');
      return;
    }
    setError('');
    setGuardando(true);
    try {
      await cerrarTurno(turno.idTurnoCaja, { montoFinal: montoFisicoReal, montoFinalSistema: esperado });
      setTurno(null);
      setMontoFisicoReal('');
      setJustificacion('');
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudo cerrar el turno.'));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="crud">
      <PageHeader icon={IconCash} color="#0ea5e9" title="Control de Caja" subtitle="Apertura y cierre de turno" />

      {cargando ? (
        <p>Cargando…</p>
      ) : !turno ? (
        <form className="crud__main control-caja__panel" onSubmit={aperturarTurno}>
          <div className="crud__seccion">
            <h2 className="crud__titulo-form">Aperturar Turno de Caja</h2>
            <div className="crud__campos">
              <label className="crud__campo">
                Caja Física
                <select value={idCaja} onChange={(e) => setIdCaja(e.target.value)} required>
                  <option value="" disabled>
                    Seleccione…
                  </option>
                  {cajas.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="crud__campo">
                Colaborador responsable
                <select value={idColaborador} onChange={(e) => setIdColaborador(e.target.value)} required>
                  <option value="" disabled>
                    Seleccione…
                  </option>
                  {colaboradores.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="crud__campo">
                Monto Inicial de Apertura
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={montoInicial}
                  onChange={(e) => setMontoInicial(e.target.value)}
                  required
                />
              </label>
            </div>
            {error && <p className="crud__error">{error}</p>}
          </div>
          <div className="crud__seccion crud__botones">
            <button type="submit" className="crud__btn crud__btn--guardar" disabled={guardando}>
              {guardando ? 'Abriendo…' : 'Aperturar Turno'}
            </button>
            <BotonIrAVentas habilitado={false} />
          </div>
        </form>
      ) : (
        <form className="crud__main control-caja__panel" onSubmit={manejarCierre}>
          <div className="crud__seccion">
            <h2 className="crud__titulo-form">Cierre de Caja y Arqueo</h2>
            <div className="control-caja__resumen">
              <span>
                <strong>Caja:</strong> {turno.nombreCaja}
              </span>
              <span>
                <strong>Hora apertura:</strong> {formatearHora(turno.apertura)}
              </span>
              <span>
                <strong>Monto inicial:</strong> {formatearSoles(turno.montoInicial)}
              </span>
              <span>
                <strong>Ventas acumuladas:</strong> {formatearSoles(ventasAcumuladas)}
              </span>
              <span>
                <strong>Movimientos (neto):</strong> {formatearSoles(movimientosNeto)}
              </span>
              <span>
                <strong>Esperado en caja:</strong> {formatearSoles(esperado)}
              </span>
            </div>
            <div className="crud__campos">
              <label className="crud__campo">
                Monto Físico Real Encontrado
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={montoFisicoReal}
                  onChange={(e) => setMontoFisicoReal(e.target.value)}
                  required
                />
              </label>
              <label className="crud__campo">
                Diferencia de Arqueo
                <input
                  type="text"
                  value={formatearSoles(diferencia)}
                  disabled
                  style={hayDiferencia ? { color: '#b91c1c', fontWeight: 700 } : undefined}
                />
              </label>
            </div>
            {hayDiferencia && (
              <label className="crud__campo control-caja__justificacion">
                Justificación
                <textarea
                  value={justificacion}
                  onChange={(e) => setJustificacion(e.target.value)}
                  placeholder="Explica el motivo de la diferencia…"
                  required
                />
              </label>
            )}
            {error && <p className="crud__error">{error}</p>}
          </div>
          <div className="crud__seccion crud__botones">
            <button type="submit" className="crud__btn crud__btn--guardar" disabled={guardando}>
              {guardando ? 'Cerrando…' : 'Cerrar Turno'}
            </button>
            <BotonIrAVentas habilitado />
          </div>
        </form>
      )}
    </div>
  );
}

export default ControlCaja;
