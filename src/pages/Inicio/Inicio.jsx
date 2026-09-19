import './Inicio.css';

// Placeholder de la página de Inicio, tal como se ve en la versión Thymeleaf
// actual. Sirve de base: cuando haya datos reales, esto puede convertirse en
// un resumen con tarjetas de estadísticas.
function Inicio() {
  return (
    <div className="inicio">
      <div className="inicio__card">
        <div className="inicio__logo">MC</div>
        <h1 className="inicio__title">¡Bienvenido al sistema!</h1>
        <p className="inicio__subtitle">Multiservicios Cristian</p>
        <p className="inicio__hint">Seleccione una opción del menú lateral para comenzar a trabajar.</p>
      </div>
    </div>
  );
}

export default Inicio;
