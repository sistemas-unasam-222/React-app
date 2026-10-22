import { useEffect, useRef, useState } from 'react';
import { IconCheck } from '../../components/icons/icons.jsx';
import { obtenerVentaCompleta } from '../../api/ventas.js';
import { obtenerNegocio } from '../../api/negocio.js';
import { mensajeDeError } from '../../api/errores.js';
import { htmlTicket, imprimirTicket } from '../../utils/ticket.js';
import './VentaExitosa.css';

// Preferencia de este equipo (caja con ticketera fija): imprimir al vender
const CLAVE_AUTO = 'imprimirTicketAutomatico';

function leerAuto() {
  try {
    return localStorage.getItem(CLAVE_AUTO) === 'si';
  } catch {
    return false;
  }
}

function guardarAuto(valor) {
  try {
    localStorage.setItem(CLAVE_AUTO, valor ? 'si' : 'no');
  } catch {
    // sin almacenamiento: la preferencia dura hasta recargar
  }
}

function soles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

// Ventana flotante al terminar una venta: se ve esté donde esté el cajero.
// Enter imprime (el botón ya tiene el foco), Esc empieza una venta nueva.
function VentaExitosa({ exito, onNuevaVenta, onMismoCliente }) {
  const [datos, setDatos] = useState(null); // { venta, negocio } para el ticket
  const [error, setError] = useState('');
  const [auto, setAuto] = useState(leerAuto);
  const impresoAuto = useRef(false);
  const botonImprimir = useRef(null);

  // Carga la venta completa para la vista previa (y la imprime si está en automático)
  useEffect(() => {
    let vigente = true;
    Promise.all([obtenerVentaCompleta(exito.idVenta), obtenerNegocio().catch(() => null)])
      .then(([venta, negocio]) => {
        if (!vigente) return;
        setDatos({ venta, negocio });
        if (leerAuto() && !impresoAuto.current) {
          impresoAuto.current = true;
          imprimirTicket(venta, negocio);
        }
      })
      .catch((e) => vigente && setError(mensajeDeError(e, 'No se pudo preparar el ticket.')));
    return () => {
      vigente = false;
    };
  }, [exito.idVenta]);

  // Con el ticket listo, el foco va a "Imprimir": basta con pulsar Enter
  useEffect(() => {
    if (datos) botonImprimir.current?.focus();
  }, [datos]);

  // Esc = nueva venta
  useEffect(() => {
    function tecla(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onNuevaVenta();
      }
    }
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [onNuevaVenta]);

  function cambiarAuto(valor) {
    setAuto(valor);
    guardarAuto(valor);
  }

  return (
    <div className="venta-ok__fondo" role="presentation">
      <div className="venta-ok" role="dialog" aria-modal="true" aria-labelledby="venta-ok-titulo">
        <div className="venta-ok__cabecera">
          <span className="venta-ok__check">
            <IconCheck size={22} />
          </span>
          <div>
            <h2 id="venta-ok-titulo">Venta registrada · {exito.comprobante}</h2>
            <p>
              {exito.cliente} · Total {soles(exito.total)}
            </p>
          </div>
        </div>

        <div className="venta-ok__cuerpo">
          <div className="venta-ok__vista">
            {datos ? (
              <iframe title="Vista previa del ticket" srcDoc={htmlTicket(datos.venta, datos.negocio)} />
            ) : (
              <p className="venta-ok__cargando">{error || 'Preparando ticket…'}</p>
            )}
          </div>

          <div className="venta-ok__lado">
            <div className="venta-ok__vuelto">
              <span>Vuelto</span>
              <strong>{soles(exito.vuelto)}</strong>
            </div>

            <button
              type="button"
              className="crud__btn crud__btn--guardar venta-ok__boton"
              onClick={() => datos && imprimirTicket(datos.venta, datos.negocio)}
              disabled={!datos}
              ref={botonImprimir}
            >
              Imprimir ticket <kbd>Enter</kbd>
            </button>
            <button type="button" className="crud__btn crud__btn--nuevo venta-ok__boton" onClick={onNuevaVenta}>
              Nueva venta <kbd>Esc</kbd>
            </button>
            <button type="button" className="crud__btn crud__btn--cancelar venta-ok__boton" onClick={onMismoCliente}>
              Otra venta al mismo cliente
            </button>

            <label className="venta-ok__auto">
              <input type="checkbox" checked={auto} onChange={(e) => cambiarAuto(e.target.checked)} />
              Imprimir automáticamente al vender (en este equipo)
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

export default VentaExitosa;
