import { useEffect, useState } from 'react';
import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconUserGroup, IconCheck, IconUser } from '../../components/icons/icons.jsx';
import {
  ESTADO_AUTOMATICO,
  actualizarColaborador,
  crearColaborador,
  esBaja,
  listarColaboradores,
} from '../../api/colaboradores.js';
import { listarCargosOpciones, listarEstadosContrato } from '../../api/catalogos.js';

const VALORES_VACIOS = {
  dni: '',
  apellidoPa: '',
  apellidoMa: '',
  nombres: '',
  correo: '',
  celular: '',
  direccion: '',
  fechaIngreso: '',
  fechaFin: '',
  idCargo: '',
  idEstadoContrato: ESTADO_AUTOMATICO,
  idContrato: null,
};

function claseEstadoContrato(estado) {
  if (/^activo/i.test(estado)) return 'crud__badge--verde';
  if (esBaja(estado)) return 'crud__badge--rojo';
  return 'crud__badge--ambar';
}

function validarColaborador(f, editando) {
  if (!editando && !/^\d{8}$/.test(f.dni.trim())) return 'El DNI debe tener 8 dígitos.';
  if (!f.apellidoPa.trim() || !f.apellidoMa.trim()) return 'Los apellidos paterno y materno son obligatorios.';
  if (!f.nombres.trim()) return 'Los nombres son obligatorios.';
  if (!f.correo.trim()) return 'El correo es obligatorio.';
  if (!/^\d{9}$/.test(f.celular.trim())) return 'El celular debe tener 9 dígitos.';
  if (!f.direccion.trim()) return 'La dirección es obligatoria.';
  if (!f.fechaIngreso) return 'La fecha de ingreso es obligatoria.';
  if (!f.fechaFin) return 'La fecha de fin de contrato es obligatoria.';
  if (f.fechaFin < f.fechaIngreso) return 'La fecha de fin no puede ser anterior a la de ingreso.';
  if (!f.idCargo) return 'Selecciona el cargo laboral.';
  return null;
}

// Personal de la empresa, conectado al backend. Cada colaborador se guarda
// junto con su contrato (cargo, estado y fecha de fin). El backend no
// permite eliminar colaboradores.
function Colaboradores() {
  const [cargos, setCargos] = useState([]);
  const [estados, setEstados] = useState([]);

  useEffect(() => {
    listarCargosOpciones().then(setCargos).catch(() => setCargos([]));
    listarEstadosContrato().then(setEstados).catch(() => setEstados([]));
  }, []);

  return (
    <CrudPage
      icon={IconUserGroup}
      colorIcono="#ec4899"
      titulo="Gestión de Colaboradores"
      subtitulo="Personal de Multiservicios Cristian"
      cargar={listarColaboradores}
      crear={crearColaborador}
      actualizar={actualizarColaborador}
      validar={validarColaborador}
      campos={[
        { name: 'dni', label: 'DNI', placeholder: 'Ej: 71234567', required: true, maxLength: 8, bloqueadoAlEditar: true },
        { name: 'apellidoPa', label: 'Apellido Paterno', required: true, maxLength: 45 },
        { name: 'apellidoMa', label: 'Apellido Materno', required: true, maxLength: 45 },
        { name: 'nombres', label: 'Nombres', required: true, maxLength: 45 },
        { name: 'correo', label: 'Correo', type: 'email', placeholder: 'colaborador@correo.com', required: true },
        { name: 'celular', label: 'Celular', placeholder: 'Ej: 987654321', required: true, maxLength: 9 },
        { name: 'direccion', label: 'Dirección', required: true, maxLength: 200 },
        { name: 'fechaIngreso', label: 'Fecha de Ingreso', type: 'date', required: true },
        { name: 'fechaFin', label: 'Fin de Contrato', type: 'date', required: true },
        { name: 'idCargo', label: 'Cargo Laboral', type: 'select', options: cargos, required: true },
        {
          name: 'idEstadoContrato',
          label: 'Estado del Contrato',
          type: 'select',
          // Activo / Finalizado salen de las fechas; a mano solo Despedido o
          // Renunciado (cierran el contrato con la fecha de hoy)
          options: [
            { value: ESTADO_AUTOMATICO, label: 'Según las fechas (Activo / Finalizado)' },
            ...estados.filter((e) => esBaja(e.label)),
          ],
        },
      ]}
      valoresVacios={VALORES_VACIOS}
      columnas={[
        { key: 'dni', label: 'DNI' },
        {
          key: 'nombres',
          label: 'Colaborador',
          render: (fila) => `${fila.nombres} ${fila.apellidoPa} ${fila.apellidoMa}`.trim(),
        },
        { key: 'celular', label: 'Celular' },
        { key: 'fechaIngreso', label: 'Ingreso' },
        { key: 'cargo', label: 'Cargo' },
        {
          key: 'estado',
          label: 'Estado',
          render: (fila) =>
            fila.estado ? <span className={`crud__badge ${claseEstadoContrato(fila.estado)}`}>{fila.estado}</span> : '—',
        },
      ]}
      calcularEstadisticas={(datos) => [
        { icon: IconCheck, color: '#2563eb', value: datos.length, label: 'Total colaboradores' },
        {
          icon: IconUser,
          color: '#15803d',
          value: datos.filter((d) => d.vigente).length,
          label: 'Con contrato vigente',
        },
      ]}
    />
  );
}

export default Colaboradores;
