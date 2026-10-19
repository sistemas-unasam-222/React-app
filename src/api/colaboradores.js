import api from './axios.js';
import { actualizarPersona, asegurarTercero, listarTerceros } from './terceros.js';

// Colaboradores (GET/POST/PATCH /api/colaboradores). El cargo y el estado no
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
      idEstadoContrato: contrato?.idEstadoContrato != null ? String(contrato.idEstadoContrato) : '',
      estado: contrato?.estadoContrato ?? '',
      vigente: Boolean(contrato?.vigente),
    };
  });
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
    idEstadoContrato: Number(formulario.idEstadoContrato),
    idCargo: Number(formulario.idCargo),
    idColaborador: idtercero,
  });
}

export async function actualizarColaborador(id, formulario) {
  await actualizarPersona(id, formulario);
  await api.patch(`/colaboradores/${id}`, { fechaIngreso: formulario.fechaIngreso });
  const cuerpo = {
    fechaFin: formulario.fechaFin,
    idEstadoContrato: Number(formulario.idEstadoContrato),
    idCargo: Number(formulario.idCargo),
  };
  if (formulario.idContrato) {
    await api.patch(`/contratos/${formulario.idContrato}`, cuerpo);
  } else {
    await api.post('/contratos', { ...cuerpo, fechaInicio: formulario.fechaIngreso, idColaborador: id });
  }
}
