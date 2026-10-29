import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/CrudPage/CrudPage.jsx';
import CuadreTurno from '../../components/CuadreTurno/CuadreTurno.jsx';
import { IconCart, IconCash } from '../../components/icons/icons.jsx';
import {
  abrirTurno,
  cerrarTurno,
  listarCajasOpciones,
  obtenerResumenTurno,
  obtenerTurnoAbierto,
} from '../../api/caja.js';
import { mensajeDeError } from '../../api/errores.js';
import { obtenerNegocio } from '../../api/negocio.js';
import { htmlCierreCaja, imprimirHtml } from '../../utils/ticket.js';
import { RUTAS } from '../../rutas.js';
import { obtenerSesion } from '../../auth/sesion.js';
import './ControlCaja.css';

function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

function formatearHora(fechaIso) {
  return new Date(fechaIso).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
}

// Apertura y cierre de turno de caja (arqueo), conectado al backend
// (/api/turnos-caja). El backend calcula lo esperado en caja: monto inicial +
// ventas en EFECTIVO + movimientos manuales (ingresos suman, egresos restan).
// Las ventas con Yape/Plin/transferencia se muestran aparte: no están en el
// cajón. Si lo contado no cuadra, la justificación es obligatoria y se guarda.
// Acceso directo al punto de venta: solo se habilita con un turno abierto,
// porque sin turno no se pueden registrar ventas.
function BotonIrAVentas({ habilitado }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      className="crud__btn crud__btn--nuevo control-caja__ir-ventas"
      onClick={() => navigate(RUTAS.puntoDeVenta)}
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
  const [resumen, setResumen] = useState(null);
  const [cajas, setCajas] = useState([]);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const [idCaja, setIdCaja] = useState('');
  const [montoInicial, setMontoInicial] = useState('100.00');

  const [montoFisicoReal, setMontoFisicoReal] = useState('');
  const [justificacion, setJustificacion] = useState('');

  useEffect(() => {
    listarCajasOpciones().then(setCajas).catch(() => setCajas([]));
    obtenerTurnoAbierto()
      .then(async (t) => {
        setTurno(t);
        if (t) setResumen(await obtenerResumenTurno(t.idTurnoCaja));
      })
      .catch((e) => setError(mensajeDeError(e)))
      .finally(() => setCargando(false));
  }, []);

  async function aperturarTurno(evento) {
    evento.preventDefault();
    if (!idCaja) {
      setError('Selecciona la caja.');
      return;
    }
    setError('');
    setGuardando(true);
    try {
      const nuevo = await abrirTurno({ idCaja, montoInicial });
      setTurno(nuevo);
      setResumen(await obtenerResumenTurno(nuevo.idTurnoCaja));
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudo abrir el turno (puede que esa caja ya tenga un turno abierto).'));
    } finally {
      setGuardando(false);
    }
  }

  const esperado = resumen?.esperadoEnCaja ?? Number(turno?.montoInicial ?? 0);
  const diferencia = montoFisicoReal === '' ? 0 : Number(montoFisicoReal) - esperado;
  const hayDiferencia = montoFisicoReal !== '' && Math.abs(diferencia) >= 0.005;

  async function imprimirCuadre() {
    // Sin datos del negocio igual se imprime (con el nombre por defecto)
    const negocio = await obtenerNegocio().catch(() => null);
    imprimirHtml(
      htmlCierreCaja({
        turno,
        resumen,
        negocio,
        responsable: obtenerSesion()?.nombreCompleto,
        contado: montoFisicoReal,
      })
    );
  }

  async function manejarCierre(evento) {
    evento.preventDefault();
    if (hayDiferencia && !justificacion.trim()) {
      setError('Justifica la diferencia de arqueo.');
      return;
    }
    setError('');
    setGuardando(true);
    try {
      await cerrarTurno(turno.idTurnoCaja, { montoFinal: montoFisicoReal, justificacion });
      setTurno(null);
      setResumen(null);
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
              {/* El turno es de quien inicia sesión: cada uno abre su propia caja */}
              <label className="crud__campo">
                Responsable
                <input type="text" value={obtenerSesion()?.nombreCompleto ?? ''} disabled />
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
        <form className="crud__main control-caja__panel control-caja__panel--cierre" onSubmit={manejarCierre}>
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
                <strong>Responsable:</strong> {obtenerSesion()?.nombreCompleto ?? ''}
              </span>
            </div>
            {resumen && <CuadreTurno resumen={resumen} />}
            <div className="control-caja__esperado" title="Yape, Plin, transferencia y tarjeta no entran al cajón">
              <span>
                Efectivo esperado en caja
                <small>Monto inicial + ventas en efectivo + ingresos − egresos</small>
              </span>
              <strong>{formatearSoles(esperado)}</strong>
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
            <button
              type="button"
              className="crud__btn crud__btn--cancelar"
              onClick={imprimirCuadre}
              disabled={!resumen}
              title="Imprime el cuadre en la ticketera (antes de cerrar el turno)"
            >
              Imprimir cuadre
            </button>
            <BotonIrAVentas habilitado />
          </div>
        </form>
      )}
    </div>
  );
}

export default ControlCaja;
