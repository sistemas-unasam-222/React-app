// URLs del panel en un solo lugar: las usan las rutas (App.jsx), el menú
// lateral (Sidebar.jsx) y los accesos directos. Si una URL cambia, se cambia
// aquí. Siguen la misma agrupación que el menú.
export const RUTAS = {
  inicio: '/dashboard',

  // Caja
  turno: '/dashboard/caja/turno',
  movimientos: '/dashboard/caja/movimientos',
  historialCaja: '/dashboard/caja/historial',
  cajas: '/dashboard/caja/cajas',

  // Ventas
  puntoDeVenta: '/dashboard/ventas/punto-de-venta',
  clientes: '/dashboard/ventas/clientes',

  // Compras
  compras: '/dashboard/compras/registro',
  proveedores: '/dashboard/compras/proveedores',

  productos: '/dashboard/productos',

  // Inventario
  categorias: '/dashboard/inventario/categorias',
  estados: '/dashboard/inventario/estados',
  calidades: '/dashboard/inventario/calidades',
  kardex: '/dashboard/inventario/kardex',

  // Personal
  colaboradores: '/dashboard/personal/colaboradores',
  cargos: '/dashboard/personal/cargos',
  usuarios: '/dashboard/personal/usuarios',

  reportes: '/dashboard/reportes',

  // Configuración
  negocio: '/dashboard/configuracion/negocio',

  // Tienda pública (la raíz "/" lleva al panel)
  catalogo: '/tienda',
  carrito: '/tienda/carrito',
  login: '/admin/login',
};

// URLs anteriores → nuevas, para que los marcadores o enlaces viejos sigan
// funcionando (App.jsx las redirige).
export const RUTAS_ANTERIORES = {
  '/dashboard/transacciones/control-caja': RUTAS.turno,
  '/dashboard/transacciones/movimientos': RUTAS.movimientos,
  '/dashboard/transacciones/ventas': RUTAS.puntoDeVenta,
  '/dashboard/contactos/clientes': RUTAS.clientes,
  '/dashboard/clientes': RUTAS.clientes,
  '/dashboard/detalle-producto/compras': RUTAS.compras,
  '/dashboard/contactos/proveedores': RUTAS.proveedores,
  '/dashboard/inventario/productos': RUTAS.productos,
  '/dashboard/detalle-producto/categorias': RUTAS.categorias,
  '/dashboard/detalle-producto/estado': RUTAS.estados,
  '/dashboard/detalle-producto/calidad': RUTAS.calidades,
  '/dashboard/colaboradores/colaboradores': RUTAS.colaboradores,
  '/dashboard/colaboradores/cargos': RUTAS.cargos,
  '/dashboard/colaboradores/usuarios': RUTAS.usuarios,
};
