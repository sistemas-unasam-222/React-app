import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Login.css';

// Login de CLIENTES de la tienda en línea (distinto del login del personal,
// que vive en pages/AdminLogin). Tarjeta deslizante Iniciar sesión / Crear
// cuenta. Todo es visual por ahora: ningún formulario está conectado al
// backend, los botones "Ingresar"/"Registrarme" solo simulan el flujo
// navegando a /mi-cuenta (el dashboard del cliente). Cuando se defina la
// autenticación real, aquí se llama al endpoint correspondiente en cada
// handleSubmit.
//
// La validación de campos obligatorios es manual (noValidate + validarCampos)
// en vez de usar el `required` nativo del navegador, para poder mostrar un
// mensaje de error propio en vez del globo por defecto de Chrome.
function validarCampos(form) {
  const errores = {};
  for (const campo of form.elements) {
    if (campo.required && !campo.value.trim()) {
      errores[campo.name] = 'Completa este campo';
    }
  }
  return errores;
}

// Quita el error de un campo apenas el usuario empieza a completarlo,
// para que el borde/mensaje rojo no se quede pegado una vez corregido.
function quitarErrorAlEscribir(setErrores) {
  return (event) => {
    const { name, value } = event.target;
    if (!value.trim()) return;
    setErrores((previos) => {
      if (!previos[name]) return previos;
      const { [name]: _quitado, ...resto } = previos;
      return resto;
    });
  };
}

function Login() {
  const [modo, setModo] = useState('ingresar'); // 'ingresar' | 'registrar'
  const [erroresIngresar, setErroresIngresar] = useState({});
  const [erroresRegistrar, setErroresRegistrar] = useState({});
  const navigate = useNavigate();

  const handleSubmitIngresar = (event) => {
    event.preventDefault();
    const errores = validarCampos(event.target);
    setErroresIngresar(errores);
    if (Object.keys(errores).length === 0) {
      // TODO: conectar con el endpoint real de autenticación de clientes
      navigate('/mi-cuenta');
    }
  };

  const handleSubmitRegistrar = (event) => {
    event.preventDefault();
    const errores = validarCampos(event.target);
    setErroresRegistrar(errores);
    if (Object.keys(errores).length === 0) {
      navigate('/mi-cuenta');
    }
  };

  return (
    <div className="auth">
      <div className={`auth__card ${modo === 'registrar' ? 'auth__card--registro' : ''}`}>
        <form className="auth__form auth__form--ingresar" noValidate onSubmit={handleSubmitIngresar}>
          <h2>Iniciar sesión</h2>
          <div className="auth__social">
            <span>f</span>
            <span>in</span>
            <span>X</span>
          </div>
          <p className="auth__divider">O usa tu correo</p>

          <label className="auth__field">
            <input
              type="email"
              name="correo"
              placeholder="Correo"
              required
              onChange={quitarErrorAlEscribir(setErroresIngresar)}
              className={erroresIngresar.correo ? 'auth__input--error' : ''}
            />
            {erroresIngresar.correo && <span className="auth__error">{erroresIngresar.correo}</span>}
          </label>

          <label className="auth__field">
            <input
              type="password"
              name="password"
              placeholder="Contraseña"
              required
              onChange={quitarErrorAlEscribir(setErroresIngresar)}
              className={erroresIngresar.password ? 'auth__input--error' : ''}
            />
            {erroresIngresar.password && <span className="auth__error">{erroresIngresar.password}</span>}
          </label>

          <a href="#" className="auth__forgot">¿Olvidaste tu contraseña?</a>
          <button type="submit" className="auth__btn">Ingresar</button>
          <p className="auth__switch">
            ¿No tienes cuenta?{' '}
            <button type="button" onClick={() => setModo('registrar')}>Regístrate</button>
          </p>
        </form>

        <form className="auth__form auth__form--registrar" noValidate onSubmit={handleSubmitRegistrar}>
          <h2>Crear cuenta</h2>
          <div className="auth__social">
            <span>f</span>
            <span>in</span>
            <span>X</span>
          </div>
          <p className="auth__divider">O regístrate con tu correo</p>

          <label className="auth__field">
            <input
              type="text"
              name="nombre"
              placeholder="Nombre"
              required
              onChange={quitarErrorAlEscribir(setErroresRegistrar)}
              className={erroresRegistrar.nombre ? 'auth__input--error' : ''}
            />
            {erroresRegistrar.nombre && <span className="auth__error">{erroresRegistrar.nombre}</span>}
          </label>

          <label className="auth__field">
            <input
              type="email"
              name="correo"
              placeholder="Correo"
              required
              onChange={quitarErrorAlEscribir(setErroresRegistrar)}
              className={erroresRegistrar.correo ? 'auth__input--error' : ''}
            />
            {erroresRegistrar.correo && <span className="auth__error">{erroresRegistrar.correo}</span>}
          </label>

          <label className="auth__field">
            <input
              type="password"
              name="password"
              placeholder="Contraseña"
              required
              onChange={quitarErrorAlEscribir(setErroresRegistrar)}
              className={erroresRegistrar.password ? 'auth__input--error' : ''}
            />
            {erroresRegistrar.password && <span className="auth__error">{erroresRegistrar.password}</span>}
          </label>

          <button type="submit" className="auth__btn">Registrarme</button>
          <p className="auth__switch">
            ¿Ya tienes cuenta?{' '}
            <button type="button" onClick={() => setModo('ingresar')}>Inicia sesión</button>
          </p>
        </form>

        <div className="auth__overlay-container">
          <div className="auth__overlay">
            <div className="auth__overlay-panel auth__overlay-panel--left">
              <h3>¡Bienvenido de nuevo!</h3>
              <p>Para mantenerte conectado, inicia sesión con tus datos.</p>
              <button type="button" className="auth__btn auth__btn--ghost" onClick={() => setModo('ingresar')}>
                Iniciar sesión
              </button>
            </div>
            <div className="auth__overlay-panel auth__overlay-panel--right">
              <h3>¡Hola!</h3>
              <p>Ingresa tus datos y comienza a trabajar con nosotros.</p>
              <button type="button" className="auth__btn auth__btn--ghost" onClick={() => setModo('registrar')}>
                Registrarme
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
