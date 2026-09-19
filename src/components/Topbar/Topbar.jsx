import { IconMenu, IconUserCircle } from '../icons/icons.jsx';
import './Topbar.css';

function Topbar({ userName = 'Usuario', onToggleSidebar }) {
  return (
    <header className="topbar">
      <button
        type="button"
        className="topbar__menu-btn"
        onClick={onToggleSidebar}
        aria-label="Mostrar u ocultar el menú lateral"
      >
        <IconMenu size={18} />
      </button>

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
