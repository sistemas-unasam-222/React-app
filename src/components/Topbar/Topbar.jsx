import { IconMenu, IconUserCircle } from '../icons/icons.jsx';
import { useTituloPagina } from '../../layouts/TituloPagina.jsx';
import './Topbar.css';

function Topbar({ userName = 'Usuario', onToggleSidebar }) {
  const titulo = useTituloPagina()?.titulo;
  const Icono = titulo?.icon;

  return (
    <header className="topbar">
      <div className="topbar__izquierda">
        <button
          type="button"
          className="topbar__menu-btn"
          onClick={onToggleSidebar}
          aria-label="Mostrar u ocultar el menú lateral"
        >
          <IconMenu size={18} />
        </button>

        {titulo && (
          <div className="topbar__titulo">
            {Icono && (
              <span
                className="topbar__titulo-icono"
                style={{ background: `linear-gradient(135deg, ${titulo.color}, ${titulo.color}cc)` }}
              >
                <Icono size={17} />
              </span>
            )}
            <h1>{titulo.title}</h1>
            {titulo.subtitle && <span className="topbar__subtitulo">{titulo.subtitle}</span>}
          </div>
        )}
      </div>

      <div className="topbar__user">
        <span className="topbar__user-name">{userName}</span>
        <span className="topbar__avatar">
          <IconUserCircle size={22} />
        </span>
      </div>
    </header>
  );
}

export default Topbar;
