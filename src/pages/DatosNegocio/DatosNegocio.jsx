import { useEffect, useState } from 'react';
import { PageHeader } from '../../components/CrudPage/CrudPage.jsx';
import { IconBriefcase } from '../../components/icons/icons.jsx';
import { guardarNegocio, obtenerNegocio } from '../../api/negocio.js';
import { mensajeDeError } from '../../api/errores.js';
import { htmlTicket } from '../../utils/ticket.js';
import './DatosNegocio.css';

const VACIO = { razonSocial: '', nombreComercial: '', ruc: '', direccion: '', telefono: '', mensajeTicket: '' };

const CAMPOS = [
  { name: 'razonSocial', label: 'Razón social', placeholder: 'Ej: Multiservicios Cristian E.I.R.L.', maxLength: 100, required: true },
  { name: 'nombreComercial', label: 'Nombre comercial', placeholder: 'Ej: MS Cristian', maxLength: 100 },
  { name: 'ruc', label: 'RUC', placeholder: '11 dígitos', maxLength: 11 },
  { name: 'telefono', label: 'Teléfono', placeholder: 'Ej: 943 123 456', maxLength: 20 },
  { name: 'direccion', label: 'Dirección', placeholder: 'Ej: Jr. Simón Bolívar 123, Huaraz', maxLength: 200 },
  { name: 'mensajeTicket', label: 'Mensaje al pie del ticket', placeholder: 'Ej: ¡Gracias por su compra!', maxLength: 255 },
];

// Venta de ejemplo para la vista previa del ticket
const VENTA_EJEMPLO = {
  fecha: new Date().toISOString(),
  vendedor: 'Nombre del cajero',
  estado: 'EMITIDA',
  comprobante: { tipoComprobante: 'Boleta', comprobanteFormateado: 'B001-00000001' },
  cliente: { nombreCompleto: 'CLIENTE 0, VARIOS', numeroDocumento: '00000000' },
  resumenPago: { subTotal: 59.31, igv: 10.68, total: 69.99, metodoPago: 'Efectivo', montoRecibido: 70, vuelto: 0.01 },
  detalles: [{ nombreProducto: 'PARLANTE JBL GO4', cantidad: 1, precioUnitario: 69.99, total: 69.99 }],
};

// Datos del negocio que salen en el encabezado y pie de los tickets de venta.
// Solo el dueño los edita (backend: PUT /api/negocio).
function DatosNegocio() {
  const [datos, setDatos] = useState(VACIO);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    obtenerNegocio()
      .then((d) => setDatos({ ...VACIO, ...Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v ?? ''])) }))
      .catch((e) => setError(mensajeDeError(e)))
      .finally(() => setCargando(false));
  }, []);

  function cambiar(campo, valor) {
    setAviso('');
    setDatos((d) => ({ ...d, [campo]: valor }));
  }

  async function guardar(evento) {
    evento.preventDefault();
    if (!datos.razonSocial.trim()) {
      setError('La razón social es obligatoria.');
      return;
    }
    if (datos.ruc.trim() && !/^\d{11}$/.test(datos.ruc.trim())) {
      setError('El RUC debe tener 11 dígitos.');
      return;
    }
    setError('');
    setGuardando(true);
    try {
      await guardarNegocio(datos);
      setAviso('Datos guardados. Los próximos tickets ya los usan.');
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudieron guardar los datos.'));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="crud">
      <PageHeader
        icon={IconBriefcase}
        color="#475569"
        title="Datos del negocio"
        subtitle="Encabezado y pie de los tickets de venta"
      />

      <div className="datos-negocio">
        <form className="crud__main" onSubmit={guardar}>
          <div className="crud__seccion">
            <h2 className="crud__titulo-form">Datos para el ticket</h2>
            {cargando ? (
              <p>Cargando…</p>
            ) : (
              <div className="crud__campos">
                {CAMPOS.map((c) => (
                  <label className="crud__campo" key={c.name}>
                    {c.label}
                    <input
                      value={datos[c.name]}
                      onChange={(e) => cambiar(c.name, e.target.value)}
                      placeholder={c.placeholder}
                      maxLength={c.maxLength}
                      required={c.required}
                    />
                  </label>
                ))}
              </div>
            )}
            {error && <p className="crud__error">{error}</p>}
            {aviso && <p className="datos-negocio__aviso">{aviso}</p>}
          </div>
          <div className="crud__seccion crud__botones">
            <button type="submit" className="crud__btn crud__btn--guardar" disabled={guardando || cargando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>

        <div className="crud__main datos-negocio__vista">
          <div className="crud__seccion">
            <h2 className="crud__titulo-form">Vista previa del ticket (80 mm)</h2>
            <iframe title="Vista previa del ticket" srcDoc={htmlTicket(VENTA_EJEMPLO, datos)} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default DatosNegocio;
