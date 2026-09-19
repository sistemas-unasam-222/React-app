import { useState } from 'react';
import { PageHeader } from '../../components/CrudPage/CrudPage.jsx';
import { IconCash } from '../../components/icons/icons.jsx';
import './ControlCaja.css';

function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

// Réplica simplificada de controlCaja.html: apertura y cierre de turno de
// caja (arqueo). La diferencia se calcula igual que el original —
// físico real menos (monto inicial + ventas acumuladas) — y la
// justificación solo se exige cuando hay una diferencia.
function ControlCaja() {
  const [turnoAbierto, setTurnoAbierto] = useState(false);
  const [cajaFisica, setCajaFisica] = useState('Caja Principal');
  const [montoInicial, setMontoInicial] = useState('100.00');
  const [horaApertura, setHoraApertura] = useState('');
  const ventasAcumuladas = 0; // Vendrá del módulo de Ventas cuando esté conectado.

  const [montoFisicoReal, setMontoFisicoReal] = useState('');
  const [justificacion, setJustificacion] = useState('');

  function aperturarTurno(evento) {
    evento.preventDefault();
    setHoraApertura(new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }));
    setTurnoAbierto(true);
  }

  const esperado = Number(montoInicial) + ventasAcumuladas;
  const diferencia = montoFisicoReal === '' ? 0 : Number(montoFisicoReal) - esperado;
  const hayDiferencia = montoFisicoReal !== '' && diferencia !== 0;

  function cerrarTurno(evento) {
    evento.preventDefault();
    if (hayDiferencia && !justificacion) return;
    setTurnoAbierto(false);
    setMontoFisicoReal('');
    setJustificacion('');
  }

  return (
    <div className="crud">
      <PageHeader icon={IconCash} color="#0ea5e9" title="Control de Caja" subtitle="Apertura y cierre de turno" />

      {!turnoAbierto ? (
        <form className="crud__main control-caja__panel" onSubmit={aperturarTurno}>
          <div className="crud__seccion">
            <h2 className="crud__titulo-form">Aperturar Turno de Caja</h2>
            <div className="crud__campos">
              <label className="crud__campo">
                Caja Física
                <select value={cajaFisica} onChange={(e) => setCajaFisica(e.target.value)}>
                  <option>Caja Principal</option>
                  <option>Caja Secundaria</option>
                </select>
              </label>
              <label className="crud__campo">
                Monto Inicial de Apertura
                <input
                  type="number"
                  step="0.01"
                  value={montoInicial}
                  onChange={(e) => setMontoInicial(e.target.value)}
                  required
                />
              </label>
            </div>
          </div>
          <div className="crud__seccion crud__botones">
            <button type="submit" className="crud__btn crud__btn--guardar">
              Aperturar Turno
            </button>
          </div>
        </form>
      ) : (
        <form className="crud__main control-caja__panel" onSubmit={cerrarTurno}>
          <div className="crud__seccion">
            <h2 className="crud__titulo-form">Cierre de Caja y Arqueo</h2>
            <div className="control-caja__resumen">
              <span>
                <strong>Caja:</strong> {cajaFisica}
              </span>
              <span>
                <strong>Hora apertura:</strong> {horaApertura}
              </span>
              <span>
                <strong>Monto inicial:</strong> {formatearSoles(montoInicial)}
              </span>
              <span>
                <strong>Ventas acumuladas:</strong> {formatearSoles(ventasAcumuladas)}
              </span>
            </div>
            <div className="crud__campos">
              <label className="crud__campo">
                Monto Físico Real Encontrado
                <input
                  type="number"
                  step="0.01"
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
          </div>
          <div className="crud__seccion crud__botones">
            <button type="submit" className="crud__btn crud__btn--guardar">
              Cerrar Turno
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default ControlCaja;
