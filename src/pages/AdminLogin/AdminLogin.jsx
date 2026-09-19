import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './AdminLogin.css';

// Login del PERSONAL (Dueño/Cajero) — distinto del login de clientes
// (pages/Login). Sin opción de "Crear cuenta": las cuentas del personal las
// da de alta un administrador, no se auto-registran. Todo es visual por
// ahora, sin conexión real al backend.
function validarCampos(form) {
  const errores = {};
  for (const campo of form.elements) {
    if (campo.required && !campo.value.trim()) {
      errores[campo.name] = 'Completa este campo';
    }
  }
  return errores;
}

function AdminLogin() {
  const [errores, setErrores] = useState({});
  const navigate = useNavigate();

  const handleChange = (event) => {
    const { name, value } = event.target;
    if (!value.trim()) return;
    setErrores((previos) => {
      if (!previos[name]) return previos;
      const { [name]: _quitado, ...resto } = previos;
      return resto;
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nuevosErrores = validarCampos(event.target);
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length === 0) {
      // TODO: conectar con el endpoint real de autenticación del personal
      // (el backend determina el rol —Dueño/Cajero— automáticamente)
      navigate('/dashboard');
    }
  };

  return (
    <div className="admin-login">
      <form className="admin-login__card" noValidate onSubmit={handleSubmit}>
        <div className="admin-login__logo">MC</div>
        <h1>MS Cristian</h1>
        <p className="admin-login__subtitle">Panel interno — acceso solo para personal</p>

        <label className="admin-login__field">
          <input
            type="text"
            name="usuario"
            placeholder="Usuario"
            required
            onChange={handleChange}
            className={errores.usuario ? 'admin-login__input--error' : ''}
          />
          {errores.usuario && <span className="admin-login__error">{errores.usuario}</span>}
        </label>

        <label className="admin-login__field">
          <input
            type="password"
            name="password"
            placeholder="Contraseña"
            required
            onChange={handleChange}
            className={errores.password ? 'admin-login__input--error' : ''}
          />
          {errores.password && <span className="admin-login__error">{errores.password}</span>}
        </label>

        <button type="submit" className="admin-login__btn">Ingresar</button>
      </form>
    </div>
  );
}

export default AdminLogin;
