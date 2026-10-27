import api from './axios.js';

// Listas auxiliares para los selectores de los formularios del dashboard.
// Cada una se devuelve como [{ value, label }] para usarla directo en un <select>.

export async function listarCategorias() {
  const { data } = await api.get('/categoria-productos/mostrar');
  return data.map((c) => ({ value: String(c.idCategoriaProducto), label: c.categoriaProducto }));
}

export async function listarEstadosProducto() {
  const { data } = await api.get('/estado-producto');
  return data.map((e) => ({ value: String(e.idEstadoProducto), label: e.estadoProducto }));
}

export async function listarCargosOpciones() {
  const { data } = await api.get('/cargos');
  return data.map((c) => ({ value: String(c.idcargo), label: c.cargo }));
}

export async function listarEstadosContrato() {
  const { data } = await api.get('/estado-contrato');
  return data.map((e) => ({ value: String(e.idEstadoContrato), label: e.estadoContrato }));
}

export async function listarProveedoresOpciones() {
  const { data } = await api.get('/proveedores');
  return data.map((p) => ({ value: String(p.idtercero), label: p.razonSocial }));
}

export async function listarMetodosPago() {
  const { data } = await api.get('/metodo-pago');
  return data.map((m) => ({ value: String(m.idMetodoPago), label: m.metodoPago }));
}

// "BOLETA_SIMPLE" -> "Boleta simple" (los nombres ya legibles quedan igual)
function nombreLegible(texto) {
  if (!texto.includes('_') && texto !== texto.toUpperCase()) return texto;
  const limpio = texto.replace(/_/g, ' ').toLowerCase();
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}

export async function listarTiposComprobante() {
  const { data } = await api.get('/tipo-comprobante');
  return data.map((t) => ({ value: String(t.idTipoComprobante), label: nombreLegible(t.tipoComprobante) }));
}

// Series de comprobante (B001, F001, ...). Cada una pertenece a un tipo de
// comprobante; la venta se registra con la serie y el backend genera el número.
export async function listarSeries() {
  const { data } = await api.get('/series');
  return data.map((s) => ({
    value: String(s.idSerie),
    label: s.serie,
    idTipoComprobante: String(s.idTipoComprobante),
  }));
}

export async function listarCalidadesProducto() {
  const { data } = await api.get('/calidad-producto');
  return data.map((c) => ({ value: String(c.idCalidadProducto), label: c.calidadProducto ?? c.CalidadProducto }));
}
