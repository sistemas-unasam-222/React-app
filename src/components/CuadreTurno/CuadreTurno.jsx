import './CuadreTurno.css';

function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

function plural(n, palabra) {
  return `${n} ${palabra}${n === 1 ? '' : 's'}`;
}

function Fila({ etiqueta, valor, detalle, fuerte }) {
  return (
    <div className={`cuadre__fila${fuerte ? ' cuadre__fila--fuerte' : ''}`}>
      <span>
        {etiqueta}
        {detalle && <small>{detalle}</small>}
      </span>
      <strong>{formatearSoles(valor)}</strong>
    </div>
  );
}

// Cuadre de un turno de caja (el resumen de GET /api/turnos-caja/{id}/resumen):
// a la izquierda lo que se ganó (ventas + ingresos − egresos) y el total final
// con el monto inicial; a la derecha cuánto entró por cada método de pago.
// Lo usan Control de Turno (turno abierto) e Historial de Caja (cerrados).
function CuadreTurno({ resumen }) {
  const utilidad = resumen.totalVentas + resumen.otrosIngresos - resumen.otrosEgresos;
  return (
    <div className="cuadre">
      <section className="cuadre__bloque">
        <h3>Utilidad operativa</h3>
        <Fila etiqueta="(+) Total ventas" valor={resumen.totalVentas} detalle={plural(resumen.cantidadVentas, 'venta')} />
        <Fila etiqueta="(+) Otros ingresos" valor={resumen.otrosIngresos} />
        <Fila etiqueta="(−) Otros egresos" valor={resumen.otrosEgresos} />
        <Fila etiqueta="(=) Utilidad operativa" valor={utilidad} fuerte />
        <Fila etiqueta="(+) Monto inicial" valor={resumen.montoInicial} />
        <Fila etiqueta="(=) Total final" valor={utilidad + resumen.montoInicial} fuerte />
        {resumen.ventasAnuladas > 0 && (
          <p className="cuadre__nota">{plural(resumen.ventasAnuladas, 'venta')} anulada(s): no suman.</p>
        )}
      </section>
      <section className="cuadre__bloque">
        <h3>Ventas por método de pago</h3>
        {resumen.ventasPorMetodo.map((m) => (
          <Fila key={m.metodoPago} etiqueta={m.metodoPago} valor={m.total} detalle={plural(m.cantidad, 'venta')} />
        ))}
        <Fila etiqueta="Total vendido" valor={resumen.totalVentas} fuerte />
      </section>
    </div>
  );
}

export default CuadreTurno;
