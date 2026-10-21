import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { iniciarSesion } from '../../api/auth.js';
import { mensajeDeError } from '../../api/errores.js';
import { obtenerSesion } from '../../auth/sesion.js';
import { RUTAS } from '../../rutas.js';
import './AdminLogin.css';

// Login del PERSONAL (Dueño/Cajero/Vendedor) — distinto del login de clientes
// (pages/Login). Sin opción de "Crear cuenta": las cuentas del personal las
// da de alta el dueño en Colaboradores > Usuarios. El backend valida la
// contraseña y devuelve el rol; el menú se arma según ese rol.
function validarCampos(form) {
  const errores = {};
  for (const campo of form.elements) {
    if (campo.required && !campo.value.trim()) {
      errores[campo.name] = 'Completa este campo';
    }
  }
  return errores;
}

// Solo se vuelve a rutas internas del panel (nunca a otro sitio)
function destinoSeguro(volver) {
  return volver && volver.startsWith(RUTAS.inicio) ? volver : RUTAS.inicio;
}

function AdminLogin() {
  const [errores, setErrores] = useState({});
  const [errorLogin, setErrorLogin] = useState('');
  const [enviando, setEnviando] = useState(false);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const destino = destinoSeguro(params.get('volver'));

  // Si ya hay una sesión válida, directo al panel
  if (obtenerSesion()) return <Navigate to={destino} replace />;

  const handleChange = (event) => {
    setErrorLogin('');
    const { name, value } = event.target;
    if (!value.trim()) return;
    setErrores((previos) => {
      if (!previos[name]) return previos;
      const { [name]: _quitado, ...resto } = previos;
      return resto;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.target;
    const nuevosErrores = validarCampos(form);
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    setEnviando(true);
    setErrorLogin('');
    try {
      await iniciarSesion(form.usuario.value, form.password.value);
      navigate(destino, { replace: true });
    } catch (error) {
      setErrorLogin(mensajeDeError(error, 'No se pudo iniciar sesión.'));
      setEnviando(false);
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
            autoComplete="username"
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
            autoComplete="current-password"
            required
            onChange={handleChange}
            className={errores.password ? 'admin-login__input--error' : ''}
          />
          {errores.password && <span className="admin-login__error">{errores.password}</span>}
        </label>

        {errorLogin && (
          <span className="admin-login__error" role="alert">
            {errorLogin}
          </span>
        )}

        <button type="submit" className="admin-login__btn" disabled={enviando}>
          {enviando ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>
    </div>
  );
}

export default AdminLogin;
