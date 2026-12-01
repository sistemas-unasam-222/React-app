import api from './axios.js';
import { actualizarPersona, asegurarTercero, listarTerceros } from './terceros.js';

// Colaboradores (GET/POST/PATCH /api/colaboradores). El estado del contrato lo
// calcula el backend por las fechas (Activo / Finalizado), salvo Despedido o
// Renunciado. El cargo define el rol del usuario del sistema. El cargo y el estado no
// viven en el colaborador sino en su contrato (/api/contratos): aquí se usa
// el contrato más reciente de cada colaborador. Los datos personales vienen
// del tercero (/api/terceros). El backend no permite eliminar colaboradores.
export async function listarColaboradores() {
  const [{ data: colaboradores }, { data: contratos }, terceros] = await Promise.all([
    api.get('/colaboradores'),
    api.get('/contratos'),
    listarTerceros(),
  ]);
  const porId = new Map(terceros.map((t) => [t.idTercero, t]));

  // Contrato más reciente (mayor idcontrato) de cada colaborador
  const contratoDe = new Map();
  contratos.forEach((c) => {
    const actual = contratoDe.get(c.idColaborador);
    if (!actual || c.idcontrato > actual.idcontrato) contratoDe.set(c.idColaborador, c);
  });

  return colaboradores.map((c) => {
    const t = porId.get(c.idtercero) ?? {};
    const contrato = contratoDe.get(c.idtercero);
    return {
      id: c.idtercero,
      dni: t.dni ?? '',
      nombres: t.nombres ?? '',
      apellidoPa: t.apellidoPa ?? '',
      apellidoMa: t.apellidoMa ?? '',
      correo: c.correo ?? t.correo ?? '',
      celular: c.celular ?? t.celular ?? '',
      direccion: t.direccion ?? '',
      fechaIngreso: c.fechaIngreso ?? '',
      aniosAntiguedad: c.aniosAntiguedad ?? 0,
      idContrato: contrato?.idcontrato ?? null,
      fechaFin: contrato?.fechaFin ?? '',
      idCargo: contrato?.idCargo != null ? String(contrato.idCargo) : '',
      cargo: contrato?.cargo ?? '',
      // En el formulario solo se elige Despedido o Renunciado; Activo y
      // Finalizado los calcula el backend por las fechas (ESTADO_AUTOMATICO)
      idEstadoContrato:
        contrato && esBaja(contrato.estadoContrato) ? String(contrato.idEstadoContrato) : ESTADO_AUTOMATICO,
      estado: contrato?.estadoContrato ?? '',
      vigente: Boolean(contrato?.vigente),
    };
  });
}

// Valor del selector "Estado del contrato" cuando el estado sale de las fechas
export const ESTADO_AUTOMATICO = 'auto';

// Despedido o Renunciado: se eligen a mano y cierran el contrato hoy
export function esBaja(estado) {
  return /^(despedid|renunci)/i.test(String(estado ?? '').trim());
}

// Solo se envía el estado si es una baja; si no, el backend lo calcula
function estadoParaEnviar(formulario) {
  const id = formulario.idEstadoContrato;
  return id && id !== ESTADO_AUTOMATICO ? { idEstadoContrato: Number(id) } : {};
}

// Contratos vigentes que vencen dentro de los próximos `dias` (Reportes)
export async function listarContratosPorVencer(dias) {
  const { data } = await api.get('/contratos');
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return data
    .filter((c) => c.vigente && c.fechaFin)
    .map((c) => {
      const fin = new Date(`${c.fechaFin}T00:00:00`);
      return { ...c, diasRestantes: Math.round((fin - hoy) / 86400000) };
    })
    .filter((c) => c.diasRestantes >= 0 && c.diasRestantes <= dias)
    .sort((a, b) => a.diasRestantes - b.diasRestantes);
}

export async function crearColaborador(formulario) {
  const terceros = await listarTerceros();
  const dni = formulario.dni.trim();
  const existente = terceros.find((t) => t.dni === dni);
  if (existente?.esColaborador) throw new Error(`El DNI ${dni} ya está registrado como colaborador.`);

  const idtercero = await asegurarTercero(dni, formulario, terceros);
  await api.post('/colaboradores', { idtercero, fechaIngreso: formulario.fechaIngreso });
  await api.post('/contratos', {
    fechaInicio: formulario.fechaIngreso,
    fechaFin: formulario.fechaFin,
    ...estadoParaEnviar(formulario),
    idCargo: Number(formulario.idCargo),
    idColaborador: idtercero,
  });
}

export async function actualizarColaborador(id, formulario) {
  await actualizarPersona(id, formulario);
  await api.patch(`/colaboradores/${id}`, { fechaIngreso: formulario.fechaIngreso });
  const cuerpo = {
    fechaFin: formulario.fechaFin,
    ...estadoParaEnviar(formulario),
    idCargo: Number(formulario.idCargo),
  };
  if (formulario.idContrato) {
    await api.patch(`/contratos/${formulario.idContrato}`, cuerpo);
  } else {
    await api.post('/contratos', { ...cuerpo, fechaInicio: formulario.fechaIngreso, idColaborador: id });
  }
}
