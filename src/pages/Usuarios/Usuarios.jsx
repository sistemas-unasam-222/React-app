import { useEffect, useState } from 'react';
import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconLock, IconCheck, IconUser } from '../../components/icons/icons.jsx';
import {
  actualizarUsuario,
  cambiarEstadoUsuario,
  crearUsuario,
  listarRoles,
  listarUsuarios,
} from '../../api/usuarios.js';
import { listarColaboradoresOpciones } from '../../api/caja.js';
import { mensajeDeError } from '../../api/errores.js';
import { obtenerSesion } from '../../auth/sesion.js';

const VALORES_VACIOS = { idtercero: '', usuario: '', idrol: '', contrasena: '', confirmarContrasena: '' };

function validarUsuario(f, editando) {
  if (!editando) {
    if (!f.idtercero) return 'Selecciona el colaborador.';
    if (!/^[a-zA-Z0-9._-]{3,120}$/.test(f.usuario.trim())) {
      return 'El usuario debe tener al menos 3 caracteres (letras, números, punto, guion o guion bajo).';
    }
    if (!f.contrasena) return 'La contraseña es obligatoria para un usuario nuevo.';
  }
  if (!f.idrol) return 'Selecciona el rol.';
  if (f.contrasena && f.contrasena.length < 6) return 'La contraseña debe tener al menos 6 caracteres.';
  if (f.contrasena !== f.confirmarContrasena) return 'Las contraseñas no coinciden.';
  return null;
}

// Deshabilitar a quien ya no trabaja aquí (no puede entrar y sus sesiones
// abiertas se cierran) o volver a habilitarlo. Nada se borra: su historial
// de ventas y caja se conserva. Uno no puede deshabilitarse a sí mismo.
function BotonEstado({ fila, recargar, esUnoMismo }) {
  const [guardando, setGuardando] = useState(false);
  if (esUnoMismo) return null;

  async function cambiar() {
    const accion = fila.activo ? 'deshabilitar' : 'habilitar';
    const aviso = fila.activo
      ? `¿Deshabilitar a ${fila.usuario}? Ya no podrá iniciar sesión y, si está conectado, su sesión se cerrará. Su historial se conserva y lo puedes volver a habilitar.`
      : `¿Habilitar de nuevo a ${fila.usuario}? Podrá iniciar sesión otra vez.`;
    if (!window.confirm(aviso)) return;
    setGuardando(true);
    try {
      await cambiarEstadoUsuario(fila.id, !fila.activo);
      await recargar();
    } catch (error) {
      window.alert(mensajeDeError(error, `No se pudo ${accion} el usuario.`));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <button
      type="button"
      className={fila.activo ? 'crud__accion--peligro' : undefined}
      onClick={cambiar}
      disabled={guardando}
    >
      {guardando ? '…' : fila.activo ? 'Deshabilitar' : 'Habilitar'}
    </button>
  );
}

// Usuarios con acceso al panel, conectados al backend (/api/usuarios). Cada
// usuario es un colaborador con un rol (Dueño, Cajero, Vendedor). Al editar
// solo se cambian el rol y la contraseña (en blanco = no cambiar).
function Usuarios() {
  const [roles, setRoles] = useState([]);
  const [colaboradores, setColaboradores] = useState([]);

  useEffect(() => {
    listarRoles().then(setRoles).catch(() => setRoles([]));
    listarColaboradoresOpciones().then(setColaboradores).catch(() => setColaboradores([]));
  }, []);

  return (
    <CrudPage
      // Se recarga cuando llegan los roles (para mapear el id de cada uno)
      key={roles.length}
      icon={IconLock}
      colorIcono="#1c2536"
      titulo="Gestión de Usuarios"
      subtitulo="Usuarios con acceso al panel interno"
      cargar={() => listarUsuarios(roles)}
      crear={crearUsuario}
      actualizar={actualizarUsuario}
      validar={validarUsuario}
      campos={[
        { name: 'idtercero', label: 'Colaborador', type: 'select', options: colaboradores, required: true, bloqueadoAlEditar: true },
        { name: 'usuario', label: 'Nombre de Usuario', placeholder: 'Ej: cristian.admin', required: true, maxLength: 120, bloqueadoAlEditar: true },
        { name: 'idrol', label: 'Rol del Sistema', type: 'select', options: roles, required: true },
        { name: 'contrasena', label: 'Contraseña', type: 'password', placeholder: 'Al editar: en blanco para no cambiar' },
        { name: 'confirmarContrasena', label: 'Confirmar Contraseña', type: 'password' },
      ]}
      valoresVacios={VALORES_VACIOS}
      columnas={[
        { key: 'usuario', label: 'Usuario' },
        { key: 'nombreCompleto', label: 'Colaborador' },
        {
          key: 'rol',
          label: 'Rol',
          render: (fila) => (
            <span className={`crud__badge ${/due/i.test(fila.rol) ? 'crud__badge--azul' : 'crud__badge--verde'}`}>
              {fila.rol}
            </span>
          ),
        },
        {
          key: 'estado',
          label: 'Estado',
          render: (fila) => (
            <span className={`crud__badge ${fila.activo ? 'crud__badge--verde' : 'crud__badge--rojo'}`}>{fila.estado}</span>
          ),
        },
      ]}
      esFilaInactiva={(fila) => !fila.activo}
      accionesFila={(fila, recargar) => (
        <BotonEstado fila={fila} recargar={recargar} esUnoMismo={fila.id === obtenerSesion()?.idtercero} />
      )}
      calcularEstadisticas={(datos) => [
        { icon: IconCheck, color: '#2563eb', value: datos.filter((d) => d.activo).length, label: 'Habilitados' },
        {
          icon: IconUser,
          color: '#15803d',
          value: datos.filter((d) => d.activo && /due/i.test(d.rol)).length,
          label: 'Con rol Dueño',
        },
        {
          icon: IconLock,
          color: '#b91c1c',
          value: datos.filter((d) => !d.activo).length,
          label: 'Deshabilitados',
        },
      ]}
    />
  );
}

export default Usuarios;
