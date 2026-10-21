import { useEffect, useState } from 'react';
import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconLock, IconCheck, IconUser } from '../../components/icons/icons.jsx';
import { actualizarUsuario, crearUsuario, listarRoles, listarUsuarios } from '../../api/usuarios.js';
import { listarColaboradoresOpciones } from '../../api/caja.js';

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
      ]}
      calcularEstadisticas={(datos) => [
        { icon: IconCheck, color: '#2563eb', value: datos.length, label: 'Total usuarios' },
        {
          icon: IconUser,
          color: '#15803d',
          value: datos.filter((d) => /due/i.test(d.rol)).length,
          label: 'Con rol Dueño',
        },
      ]}
    />
  );
}

export default Usuarios;
