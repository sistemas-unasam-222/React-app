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

// El backend abre el turno a nombre del usuario que inició sesión
export async function abrirTurno({ idCaja, montoInicial }) {
  const { data } = await api.post('/turnos-caja', {
    idCaja,
    montoInicial: Number(montoInicial),
  });
  return data;
}

// Movimientos del turno: positivo = ingreso, negativo = egreso
export async function listarMovimientosDeTurno(idTurnoCaja) {
  const { data } = await api.get(`/movimientos-caja/turno/${idTurnoCaja}`);
  return data;
}

// Resumen para el arqueo, calculado por el backend: monto inicial + ventas
// en EFECTIVO + movimientos = esperado en caja. Las ventas con Yape, Plin o
// transferencia vienen aparte porque no entran al cajón. Para el cuadre trae
// además las ventas por método de pago y los ingresos/egresos por separado.
export async function obtenerResumenTurno(idTurnoCaja) {
  const { data } = await api.get(`/turnos-caja/${idTurnoCaja}/resumen`);
  return {
    montoInicial: Number(data.montoInicial ?? 0),
    ventasEfectivo: Number(data.ventasEfectivo ?? 0),
    ventasOtrosMedios: Number(data.ventasOtrosMedios ?? 0),
    movimientosNeto: Number(data.movimientosNeto ?? 0),
    esperadoEnCaja: Number(data.esperadoEnCaja ?? 0),
    totalVentas: Number(data.totalVentas ?? 0),
    cantidadVentas: Number(data.cantidadVentas ?? 0),
    ventasAnuladas: Number(data.ventasAnuladas ?? 0),
    otrosIngresos: Number(data.otrosIngresos ?? 0),
    otrosEgresos: Number(data.otrosEgresos ?? 0),
    ventasPorMetodo: (data.ventasPorMetodo ?? []).map((m) => ({
      metodoPago: m.metodoPago,
      cantidad: Number(m.cantidad ?? 0),
      total: Number(m.total ?? 0),
    })),
  };
}

// Turnos cerrados entre dos fechas ('AAAA-MM-DD'), del más reciente al más
// antiguo. El dueño recibe todos; cajeros y vendedores, solo los suyos.
export async function listarHistorialCaja({ desde, hasta }) {
  const { data } = await api.get('/turnos-caja/historial', { params: { desde, hasta } });
  return data.map((t) => ({
    ...t,
    montoInicial: Number(t.montoInicial ?? 0),
    totalVendido: Number(t.totalVendido ?? 0),
    cantidadVentas: Number(t.cantidadVentas ?? 0),
    esperadoEnCaja: Number(t.esperadoEnCaja ?? 0),
    montoContado: Number(t.montoContado ?? 0),
    diferencia: Number(t.diferencia ?? 0),
    anuladasDespuesDelCierre: Number(t.anuladasDespuesDelCierre ?? 0),
    montoAnuladoDespuesDelCierre: Number(t.montoAnuladoDespuesDelCierre ?? 0),
  }));
}

// Cierra el turno. El backend calcula lo esperado y la diferencia; si no
// cuadra, exige la justificación.
export async function cerrarTurno(idTurnoCaja, { montoFinal, justificacion }) {
  await api.put(`/turnos-caja/${idTurnoCaja}`, {
    montoFinal: Number(montoFinal),
    justificacion: justificacion?.trim() || null,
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
