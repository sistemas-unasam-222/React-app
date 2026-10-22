import api from './axios.js';

// Cajas físicas (/api/caja) y sus estados (/api/estado-caja). Solo el dueño
// las administra. Cada persona que trabaje a la vez necesita su propia caja,
// porque una caja no puede tener dos turnos abiertos.

export async function listarEstadosCaja() {
  const { data } = await api.get('/estado-caja');
  return data.map((e) => ({ value: String(e.idEstadoCaja), label: e.estadoCaja }));
}

export async function listarCajas() {
  const { data } = await api.get('/caja');
  return data.map((c) => ({
    id: c.idCaja,
    idCaja: c.idCaja,
    nombreCaja: c.nombreCaja,
    numero: c.numero,
    idEstadoCaja: c.idEstadoCaja != null ? String(c.idEstadoCaja) : '',
    estadoCaja: c.estadoCaja,
  }));
}

export async function crearCaja(formulario) {
  await api.post('/caja', {
    idCaja: formulario.idCaja.trim().toUpperCase(),
    nombreCaja: formulario.nombreCaja.trim(),
    numero: Number(formulario.numero),
    idEstadoCaja: Number(formulario.idEstadoCaja),
  });
}

export async function actualizarCaja(id, formulario) {
  await api.put(`/caja/${encodeURIComponent(id)}`, {
    nombreCaja: formulario.nombreCaja.trim(),
    numero: Number(formulario.numero),
    idEstadoCaja: Number(formulario.idEstadoCaja),
  });
}
