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
import { listarColaboradores } from '../../api/colaboradores.js';
import { normalizar } from '../../utils/busqueda.js';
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
  if (!f.idrol) return 'Este colaborador no tiene un cargo con acceso al sistema (Cajero o Vendedor).';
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

// Estado de acceso: verde si puede entrar; rojo si se le quitó el acceso a
// mano; ámbar si es por su contrato (Finalizado, Despedido, Renunciado...)
function claseAcceso(estado) {
  if (estado === 'Habilitado') return 'crud__badge--verde';
  if (estado === 'Deshabilitado') return 'crud__badge--rojo';
  return 'crud__badge--ambar';
}

// Usuarios con acceso al panel, conectados al backend (/api/usuarios). Cada
// usuario es un colaborador. Su rol NO se elige: sale del cargo de su contrato
// en Colaboradores (y se actualiza solo si allí cambia). Al editar solo se
// cambia la contraseña (en blanco = no cambiar).
function Usuarios() {
  const [roles, setRoles] = useState([]);
  const [colaboradores, setColaboradores] = useState([]);
  const [idsConUsuario, setIdsConUsuario] = useState(new Set());

  useEffect(() => {
    listarRoles().then(setRoles).catch(() => setRoles([]));
    listarColaboradores().then(setColaboradores).catch(() => setColaboradores([]));
    listarUsuarios()
      .then((lista) => setIdsConUsuario(new Set(lista.map((u) => u.idtercero))))
      .catch(() => setIdsConUsuario(new Set()));
  }, []);

  // Rol que da el cargo del colaborador (mismo nombre: Cajero, Vendedor...)
  const rolDelCargo = (cargo) => roles.find((r) => normalizar(r.label) === normalizar(cargo))?.value ?? '';
  const idRolDueno = roles.find((r) => /due/i.test(r.label))?.value;
  const opcionesColaborador = colaboradores.map((c) => ({
    value: String(c.id),
    label: `${c.apellidoPa} ${c.apellidoMa}, ${c.nombres}${c.cargo ? ` — ${c.cargo}` : ''}`,
    idrol: rolDelCargo(c.cargo),
  }));

  return (
    <CrudPage
      // Se recarga cuando llegan los roles (para mapear el id de cada uno)
      key={roles.length}
      icon={IconLock}
      colorIcono="#1c2536"
      titulo="Gestión de Usuarios"
      subtitulo="Usuarios con acceso al panel interno"
      cargar={() => listarUsuarios(roles)}
      crear={async (f) => {
        await crearUsuario(f);
        // Ya tiene usuario: no vuelve a aparecer para crear otro
        setIdsConUsuario((ids) => new Set(ids).add(f.idtercero));
      }}
      actualizar={actualizarUsuario}
      validar={validarUsuario}
      campos={[
        {
          name: 'idtercero',
          label: 'Colaborador',
          type: 'select',
          required: true,
          bloqueadoAlEditar: true,
          // Para un usuario nuevo: solo colaboradores sin usuario y con cargo
          // Cajero o Vendedor (el cargo Dueño es solo del dueño)
          options: (f) =>
            opcionesColaborador.filter(
              (c) => c.value === f.idtercero || (c.idrol && c.idrol !== idRolDueno && !idsConUsuario.has(c.value))
            ),
          // Al elegir el colaborador aparece el rol de su cargo
          alCambiar: (valor) => ({ idrol: opcionesColaborador.find((c) => c.value === valor)?.idrol ?? '' }),
        },
        { name: 'usuario', label: 'Nombre de Usuario', placeholder: 'Ej: cristian.admin', required: true, maxLength: 120, bloqueadoAlEditar: true },
        {
          name: 'idrol',
          label: 'Rol del Sistema (según su cargo)',
          type: 'select',
          options: roles,
          // No se elige aquí: sale del cargo en Colaboradores
          disabled: true,
        },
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
          render: (fila) => <span className={`crud__badge ${claseAcceso(fila.estado)}`}>{fila.estado}</span>,
        },
      ]}
      esFilaInactiva={(fila) => !fila.activo}
      accionesFila={(fila, recargar) => (
        <BotonEstado fila={fila} recargar={recargar} esUnoMismo={fila.id === obtenerSesion()?.idtercero} />
      )}
      calcularEstadisticas={(datos) => [
        { icon: IconCheck, color: '#2563eb', value: datos.filter((d) => d.estado === 'Habilitado').length, label: 'Habilitados' },
        {
          icon: IconUser,
          color: '#15803d',
          value: datos.filter((d) => d.activo && /due/i.test(d.rol)).length,
          label: 'Con rol Dueño',
        },
        {
          icon: IconLock,
          color: '#b91c1c',
          value: datos.filter((d) => d.estado !== 'Habilitado').length,
          label: 'Sin acceso',
        },
      ]}
    />
  );
}

export default Usuarios;
