// Ticket de venta para ticketera térmica de 80 mm (72 mm imprimibles).
// Se arma con los datos de GET /api/ventas/{id} y del negocio, y se imprime
// con el diálogo del navegador desde un iframe oculto (sin abrir ventanas).
//
// Mientras el negocio no emita comprobantes electrónicos ante SUNAT, el ticket
// es un COMPROBANTE INTERNO y lo indica al pie.

const AVISO_INTERNO = 'Comprobante interno - no válido como comprobante de pago';

function escapar(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function soles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

function fechaHora(fecha) {
  return new Date(fecha).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' });
}

// "BOLETA_SIMPLE" -> "BOLETA SIMPLE"
function nombreComprobante(tipo) {
  return String(tipo ?? 'Comprobante').replace(/_/g, ' ').toUpperCase();
}

function fila(izquierda, derecha, clase = '') {
  return `<div class="fila ${clase}"><span>${escapar(izquierda)}</span><span>${escapar(derecha)}</span></div>`;
}

export function htmlTicket(venta, negocio) {
  const comp = venta.comprobante ?? {};
  const cliente = venta.cliente ?? {};
  const pago = venta.resumenPago ?? {};
  const esFactura = /factura/i.test(comp.tipoComprobante ?? '');
  const documento = cliente.numeroDocumento ?? '';
  const etiquetaDoc = documento.length === 11 ? 'RUC' : 'DNI';
  const anulada = venta.estado === 'ANULADA';
  const titulo = negocio?.nombreComercial || negocio?.razonSocial || 'Mi negocio';

  const items = (venta.detalles ?? [])
    .map(
      (d) => `
      <div class="item">
        <div>${escapar(d.nombreProducto)}</div>
        ${fila(`${d.cantidad} x ${Number(d.precioUnitario).toFixed(2)}`, Number(d.total).toFixed(2))}
      </div>`
    )
    .join('');

  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>${escapar(comp.comprobanteFormateado ?? 'Ticket')}</title>
<style>
  @page { size: 80mm auto; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 4mm; width: 80mm; font-family: 'Courier New', monospace; font-size: 11.5px; color: #000; }
  .centro { text-align: center; }
  .titulo { font-size: 15px; font-weight: 700; }
  .grande { font-size: 13px; font-weight: 700; }
  .sep { border-top: 1px dashed #000; margin: 6px 0; }
  .fila { display: flex; justify-content: space-between; gap: 6px; }
  .fila span:last-child { text-align: right; white-space: nowrap; }
  .item { margin-bottom: 3px; }
  .total { font-size: 14px; font-weight: 700; }
  .anulada { border: 2px solid #000; padding: 3px; margin: 6px 0; font-size: 15px; font-weight: 700; text-align: center; }
  .pequeno { font-size: 10px; }
</style></head>
<body>
  <div class="centro">
    <div class="titulo">${escapar(titulo)}</div>
    ${negocio?.nombreComercial && negocio?.razonSocial ? `<div>${escapar(negocio.razonSocial)}</div>` : ''}
    ${negocio?.ruc ? `<div>RUC ${escapar(negocio.ruc)}</div>` : ''}
    ${negocio?.direccion ? `<div>${escapar(negocio.direccion)}</div>` : ''}
    ${negocio?.telefono ? `<div>Tel. ${escapar(negocio.telefono)}</div>` : ''}
  </div>
  <div class="sep"></div>
  <div class="centro grande">${escapar(nombreComprobante(comp.tipoComprobante))}</div>
  <div class="centro grande">${escapar(comp.comprobanteFormateado ?? '')}</div>
  ${anulada ? '<div class="anulada">*** ANULADA ***</div>' : ''}
  <div class="sep"></div>
  ${fila('Fecha:', fechaHora(venta.fecha))}
  ${venta.vendedor ? fila('Atendió:', venta.vendedor) : ''}
  <div>Cliente: ${escapar(cliente.nombreCompleto ?? '')}</div>
  ${documento ? `<div>${etiquetaDoc}: ${escapar(documento)}</div>` : ''}
  ${esFactura && cliente.direccion ? `<div>Dirección: ${escapar(cliente.direccion)}</div>` : ''}
  <div class="sep"></div>
  ${fila('Descripción', 'Importe')}
  <div class="sep"></div>
  ${items}
  <div class="sep"></div>
  ${fila('Op. gravada', soles(pago.subTotal))}
  ${fila('I.G.V. (18%)', soles(pago.igv))}
  ${fila('TOTAL', soles(pago.total), 'total')}
  <div class="sep"></div>
  ${fila('Pago:', pago.metodoPago ?? '')}
  ${fila('Recibido:', soles(pago.montoRecibido))}
  ${fila('Vuelto:', soles(pago.vuelto))}
  <div class="sep"></div>
  ${negocio?.mensajeTicket ? `<div class="centro">${escapar(negocio.mensajeTicket)}</div>` : ''}
  <div class="centro pequeno">${AVISO_INTERNO}</div>
</body></html>`;
}

// Cuadre de caja de un turno en el mismo formato de 80 mm, para dejarlo
// impreso junto con el dinero al cerrar. "contado" es lo que el cajero
// escribió como monto físico (puede faltar si aún no lo contó).
export function htmlCierreCaja({ turno, resumen, negocio, responsable, contado }) {
  const titulo = negocio?.nombreComercial || negocio?.razonSocial || 'Mi negocio';
  const utilidad = resumen.totalVentas + resumen.otrosIngresos - resumen.otrosEgresos;
  const metodos = resumen.ventasPorMetodo
    .map((m) => fila(`${m.metodoPago} (${m.cantidad})`, soles(m.total)))
    .join('');
  const hayContado = contado !== '' && contado != null;
  const diferencia = hayContado ? Number(contado) - resumen.esperadoEnCaja : 0;

  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>Cierre de caja</title>
<style>
  @page { size: 80mm auto; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 4mm; width: 80mm; font-family: 'Courier New', monospace; font-size: 11.5px; color: #000; }
  .centro { text-align: center; }
  .titulo { font-size: 15px; font-weight: 700; }
  .grande { font-size: 13px; font-weight: 700; }
  .sep { border-top: 1px dashed #000; margin: 6px 0; }
  .fila { display: flex; justify-content: space-between; gap: 6px; }
  .fila span:last-child { text-align: right; white-space: nowrap; }
  .total { font-size: 13px; font-weight: 700; }
  .firma { margin-top: 28px; border-top: 1px solid #000; text-align: center; padding-top: 2px; }
</style></head>
<body>
  <div class="centro">
    <div class="titulo">${escapar(titulo)}</div>
    <div class="grande">CIERRE DE CAJA</div>
  </div>
  <div class="sep"></div>
  ${fila('Caja:', turno.nombreCaja)}
  ${responsable ? fila('Responsable:', responsable) : ''}
  ${fila('Apertura:', fechaHora(turno.apertura))}
  ${turno.cierre ? fila('Cierre:', fechaHora(turno.cierre)) : ''}
  ${fila('Impreso:', fechaHora(new Date()))}
  <div class="sep"></div>
  ${fila(`(+) Ventas (${resumen.cantidadVentas})`, soles(resumen.totalVentas))}
  ${fila('(+) Otros ingresos', soles(resumen.otrosIngresos))}
  ${fila('(-) Otros egresos', soles(resumen.otrosEgresos))}
  ${fila('(=) Utilidad operativa', soles(utilidad), 'total')}
  ${fila('(+) Monto inicial', soles(resumen.montoInicial))}
  ${fila('(=) TOTAL FINAL', soles(utilidad + resumen.montoInicial), 'total')}
  ${resumen.ventasAnuladas ? fila('Ventas anuladas:', String(resumen.ventasAnuladas)) : ''}
  <div class="sep"></div>
  <div class="grande">Ventas por método de pago</div>
  ${metodos}
  <div class="sep"></div>
  ${fila('Efectivo esperado', soles(resumen.esperadoEnCaja), 'total')}
  ${hayContado ? fila('Efectivo contado', soles(contado)) : ''}
  ${hayContado ? fila('Diferencia', soles(diferencia), 'total') : ''}
  <div class="firma">Firma del responsable</div>
</body></html>`;
}

// Imprime un documento desde un iframe oculto (no lo bloquean los navegadores)
export function imprimirHtml(html) {
  const marco = document.createElement('iframe');
  marco.setAttribute('aria-hidden', 'true');
  Object.assign(marco.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
  document.body.appendChild(marco);

  const doc = marco.contentDocument;
  doc.open();
  doc.write(html);
  doc.close();

  const quitar = () => setTimeout(() => marco.remove(), 500);
  marco.contentWindow.addEventListener('afterprint', quitar, { once: true });
  // Pequeña espera para que el iframe termine de maquetar antes de imprimir
  setTimeout(() => {
    marco.contentWindow.focus();
    marco.contentWindow.print();
    setTimeout(() => marco.isConnected && marco.remove(), 60000);
  }, 150);
}

export function imprimirTicket(venta, negocio) {
  imprimirHtml(htmlTicket(venta, negocio));
}
