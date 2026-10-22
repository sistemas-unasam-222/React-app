import { useEffect, useState } from 'react';
import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconCash, IconCheck } from '../../components/icons/icons.jsx';
import { actualizarCaja, crearCaja, listarCajas, listarEstadosCaja } from '../../api/cajas.js';

const VALORES_VACIOS = { idCaja: '', nombreCaja: '', numero: '', idEstadoCaja: '' };

function validarCaja(f, editando) {
  if (!editando && !/^[A-Za-z0-9]{1,6}$/.test(f.idCaja.trim())) {
    return 'El código debe tener de 1 a 6 letras o números (ej: CAJA02).';
  }
  if (!f.nombreCaja.trim()) return 'El nombre de la caja es obligatorio.';
  if (!(Number(f.numero) >= 1)) return 'El número de la caja debe ser 1 o mayor.';
  if (!f.idEstadoCaja) return 'Selecciona el estado de la caja.';
  return null;
}

// Cajas físicas del negocio, conectadas al backend (/api/caja). Solo el dueño.
// Cada persona que trabaje a la vez (cajero o vendedor) abre su turno en su
// propia caja: una caja no puede tener dos turnos abiertos al mismo tiempo.
function Cajas() {
  const [estados, setEstados] = useState([]);

  useEffect(() => {
    listarEstadosCaja().then(setEstados).catch(() => setEstados([]));
  }, []);

  return (
    <CrudPage
      icon={IconCash}
      colorIcono="#0ea5e9"
      titulo="Cajas"
      subtitulo="Cajas físicas donde cada persona abre su turno"
      cargar={listarCajas}
      crear={crearCaja}
      actualizar={actualizarCaja}
      validar={validarCaja}
      campos={[
        { name: 'idCaja', label: 'Código', placeholder: 'Ej: CAJA02', required: true, maxLength: 6, bloqueadoAlEditar: true },
        { name: 'nombreCaja', label: 'Nombre', placeholder: 'Ej: Caja Vendedor 1', required: true, maxLength: 45 },
        { name: 'numero', label: 'Número', type: 'number', step: '1', min: 1, placeholder: 'Ej: 2', required: true },
        { name: 'idEstadoCaja', label: 'Estado', type: 'select', options: estados, required: true },
      ]}
      valoresVacios={VALORES_VACIOS}
      columnas={[
        { key: 'idCaja', label: 'Código' },
        { key: 'nombreCaja', label: 'Nombre' },
        { key: 'numero', label: 'Número' },
        { key: 'estadoCaja', label: 'Estado' },
      ]}
      calcularEstadisticas={(datos) => [
        { icon: IconCheck, color: '#2563eb', value: datos.length, label: 'Total cajas' },
      ]}
    />
  );
}

export default Cajas;
