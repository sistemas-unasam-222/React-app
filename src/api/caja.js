import api from './axios.js';
import { obtenerTurnoAbierto } from './ventas.js';

export { obtenerTurnoAbierto };

// Control de caja: turnos (/api/turnos-caja), cajas físicas (/api/caja) y
// movimientos manuales (/api/movimientos-caja).

export async function listarCajasOpciones() {
  const { data } = await api.get('/caja');
  return data.map((c) => ({ value: c.idCaja, label: `${c.nombreCaja} (${c.estadoCaja})` }));
}

export async function listarColaboradoresOpciones() {
  const { data } = await api.get('/colaboradores');
  return data.map((c) => ({ value: String(c.idtercero), label: c.nombreCompleto }));
}

export async function abrirTurno({ idCaja, idColaborador, montoInicial }) {
  const { data } = await api.post('/turnos-caja', {
    idCaja,
    idColaborador: Number(idColaborador),
    montoInicial: Number(montoInicial),
  });
  return data;
}

// Movimientos del turno: positivo = ingreso, negativo = egreso
export async function listarMovimientosDeTurno(idTurnoCaja) {
  const { data } = await api.get(`/movimientos-caja/turno/${idTurnoCaja}`);
  return data;
}

// Ventas registradas desde que se abrió el turno. El backend no devuelve el
// turno en cada venta, así que se filtra por fecha (sirve con un turno
// abierto a la vez).
export async function totalVentasDesde(apertura) {
  const { data } = await api.get('/ventas');
  const desde = new Date(apertura).getTime();
  return data
    .filter((v) => new Date(v.fecha).getTime() >= desde)
    .reduce((suma, v) => suma + Number(v.total ?? 0), 0);
}

export async function cerrarTurno(idTurnoCaja, { montoFinal, montoFinalSistema }) {
  await api.put(`/turnos-caja/${idTurnoCaja}`, {
    montoFinal: Number(montoFinal),
    montoFinalSistema: Number(montoFinalSistema),
    diferenciaArqueo: Number((Number(montoFinal) - Number(montoFinalSistema)).toFixed(2)),
  });
}

// ---- Movimientos (página Movimientos) ----
function adaptarMovimiento(dto) {
  const monto = Number(dto.monto ?? 0);
  return {
    id: dto.idMovimientoCaja,
    hora: dto.fecha
      ? new Date(dto.fecha).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
      : '',
    tipo: monto >= 0 ? 'Ingreso' : 'Egreso',
    monto: Math.abs(monto),
    descripcion: dto.motivo,
  };
}

export async function listarMovimientosActuales() {
  const turno = await obtenerTurnoAbierto();
  if (!turno) return [];
  const movimientos = await listarMovimientosDeTurno(turno.idTurnoCaja);
  return movimientos.map(adaptarMovimiento).sort((a, b) => b.id - a.id);
}

export async function crearMovimiento(formulario) {
  const turno = await obtenerTurnoAbierto();
  if (!turno) throw new Error('No hay un turno de caja abierto. Abre la caja antes de registrar movimientos.');
  const monto = Number(formulario.monto);
  await api.post('/movimientos-caja', {
    idTurnoCaja: turno.idTurnoCaja,
    monto: formulario.tipo === 'Egreso' ? -monto : monto,
    motivo: formulario.descripcion.trim(),
  });
}

// El backend solo permite corregir el motivo de un movimiento
export async function actualizarMovimiento(id, formulario) {
  await api.put(`/movimientos-caja/${id}`, { motivo: formulario.descripcion.trim() });
}
