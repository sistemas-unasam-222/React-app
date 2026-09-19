// Helper para pintar los "badges" de estado/calidad igual que en la
// versión Thymeleaf (badge-green/red/amber/blue en calidad.css).

export function claseBadgeEstado(estado) {
  if (estado === 'Disponible') return 'crud__badge--verde';
  if (estado === 'Agotado') return 'crud__badge--rojo';
  if (estado === 'Deshabilitado') return 'crud__badge--ambar';
  return 'crud__badge--azul';
}

export function claseBadgeCalidad(calidad) {
  if (calidad === 'Gama Alta') return 'crud__badge--verde';
  if (calidad === 'Gama Media') return 'crud__badge--ambar';
  if (calidad === 'Gama Baja') return 'crud__badge--azul';
  return 'crud__badge--azul';
}
