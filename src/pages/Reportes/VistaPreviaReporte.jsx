import { useEffect } from 'react';
import { IconDownload, IconFileText, IconPrinter, IconX } from '../../components/icons/icons.jsx';
import './VistaPreviaReporte.css';

const OPCIONES_REPORTE = [
  { id: 'ventas', label: 'Ventas' },
  { id: 'compras', label: 'Compras' },
  { id: 'caja', label: 'Caja (Ingresos/Egresos)' },
  { id: 'contratos', label: 'Contratos' },
  { id: 'todos', label: 'General (Todos)' },
];

function VistaPreviaReporte({
  modo,
  titulo,
  periodoEtiqueta,
  html,
  cargando,
  error,
  onCambiarModo,
  onImprimir,
  onExportarCsv,
  onCerrar,
}) {
  useEffect(() => {
    function manejarTecla(evento) {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        onCerrar();
      }
    }
    window.addEventListener('keydown', manejarTecla);
    return () => window.removeEventListener('keydown', manejarTecla);
  }, [onCerrar]);

  return (
    <div
      className="rep-previa__fondo"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar();
      }}
    >
      <div className="rep-previa" role="dialog" aria-modal="true" aria-labelledby="rep-previa-titulo">
        <header className="rep-previa__cabecera">
          <div className="rep-previa__titulo-wrap">
            <span className="rep-previa__icono">
              <IconFileText size={20} />
            </span>
            <div>
              <h2 id="rep-previa-titulo">{titulo}</h2>
              <p>{periodoEtiqueta}</p>
            </div>
          </div>
          <button
            type="button"
            className="rep-previa__cerrar"
            onClick={onCerrar}
            aria-label="Cerrar vista previa"
          >
            <IconX size={18} />
          </button>
        </header>

        <div className="rep-previa__barra">
          <div className="rep-previa__selector" role="tablist" aria-label="Tipo de reporte a exportar">
            {OPCIONES_REPORTE.map((op) => (
              <button
                key={op.id}
                type="button"
                role="tab"
                aria-selected={modo === op.id}
                className={`rep-previa__chip ${modo === op.id ? 'rep-previa__chip--activo' : ''}`}
                onClick={() => onCambiarModo(op.id)}
              >
                {op.label}
              </button>
            ))}
          </div>

          <div className="rep-previa__acciones">
            <button
              type="button"
              className="crud__btn crud__btn--cancelar"
              onClick={onExportarCsv}
              disabled={cargando}
            >
              <IconDownload size={16} />
              Exportar CSV
            </button>
            <button
              type="button"
              className="crud__btn crud__btn--guardar"
              onClick={onImprimir}
              disabled={cargando || !html}
            >
              <IconPrinter size={16} />
              Imprimir / Guardar PDF
            </button>
          </div>
        </div>

        {error && <p className="rep-previa__error">{error}</p>}

        <div className="rep-previa__visor">
          {cargando ? (
            <p className="rep-previa__cargando">Preparando documento del reporte…</p>
          ) : (
            <iframe title={`Vista previa: ${titulo}`} srcDoc={html} />
          )}
        </div>
      </div>
    </div>
  );
}

export default VistaPreviaReporte;
