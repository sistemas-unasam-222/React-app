import CrudPage from '../../components/CrudPage/CrudPage.jsx';
import { IconLock, IconCheck, IconUser } from '../../components/icons/icons.jsx';

// Réplica de registrarUsuario.html. El original usa un modal aparte para
// crear/editar; aquí se usa el mismo formulario inline del resto de
// páginas de gestión, con la validación de "las contraseñas coinciden"
// hecha con la prop `validar` de CrudPage.
function Usuarios() {
  return (
    <CrudPage
      icon={IconLock}
      colorIcono="#1c2536"
      titulo="Gestión de Usuarios"
      subtitulo="Usuarios con acceso al panel interno"
      prefijoId="USR"
      campos={[
        { name: 'usuario', label: 'Nombre de Usuario', placeholder: 'Ej: cristian.admin', required: true },
        { name: 'rol', label: 'Rol del Sistema', type: 'select', options: ['Dueño', 'Cajero', 'Vendedor'], required: true },
        { name: 'contrasena', label: 'Contraseña', type: 'password', placeholder: 'Dejar en blanco para no cambiar' },
        { name: 'confirmarContrasena', label: 'Confirmar Contraseña', type: 'password' },
      ]}
      valoresVacios={{ usuario: '', rol: '', contrasena: '', confirmarContrasena: '' }}
      validar={(formulario, esEdicion) => {
        if (!esEdicion && !formulario.contrasena) {
          return 'La contraseña es obligatoria para un usuario nuevo.';
        }
        if (formulario.contrasena !== formulario.confirmarContrasena) {
          return 'Las contraseñas no coinciden.';
        }
        return null;
      }}
      columnas={[
        { key: 'usuario', label: 'Usuario' },
        {
          key: 'rol',
          label: 'Rol',
          render: (fila) => (
            <span className={`crud__badge ${fila.rol === 'Dueño' ? 'crud__badge--azul' : 'crud__badge--verde'}`}>
              {fila.rol}
            </span>
          ),
        },
      ]}
      datosIniciales={[
        { id: 'USR-001', usuario: 'cristian.admin', rol: 'Dueño', contrasena: '', confirmarContrasena: '' },
        { id: 'USR-002', usuario: 'maria.caja', rol: 'Cajero', contrasena: '', confirmarContrasena: '' },
      ]}
      calcularEstadisticas={(datos) => [
        { icon: IconCheck, color: '#2563eb', value: datos.length, label: 'Total usuarios' },
        {
          icon: IconUser,
          color: '#15803d',
          value: datos.filter((d) => d.rol === 'Dueño').length,
          label: 'Con rol Dueño',
        },
      ]}
    />
  );
}

export default Usuarios;
