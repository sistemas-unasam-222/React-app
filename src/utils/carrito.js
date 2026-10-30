// Carrito de compras — solo local por ahora (localStorage), sin backend.
//
// Cuando se conecte el backend real, esta capa se puede reemplazar por
// llamadas a la API (por ejemplo POST /api/carrito) sin tener que tocar
// los componentes que la usan: Tienda.jsx y Carrito.jsx solo llaman a
// estas funciones.

const CLAVE_STORAGE = 'ms-cristian-carrito';

// Notifica a otros componentes montados en la misma pestaña que el carrito
// cambió (localStorage por sí solo solo avisa a OTRAS pestañas).
function notificarCambio() {
  window.dispatchEvent(new Event('carrito-actualizado'));
}

export function leerCarrito() {
  try {
    const guardado = localStorage.getItem(CLAVE_STORAGE);
    return guardado ? JSON.parse(guardado) : [];
  } catch {
    return [];
  }
}

function guardarCarrito(items) {
  localStorage.setItem(CLAVE_STORAGE, JSON.stringify(items));
  notificarCambio();
}

// Agrega un producto al carrito. Si ya estaba, suma uno a la cantidad.
export function agregarAlCarrito(producto) {
  const items = leerCarrito();
  const existente = items.find((item) => item.idProducto === producto.idProducto);

  if (existente) {
    existente.cantidad += 1;
  } else {
    items.push({
      idProducto: producto.idProducto,
      nombre: producto.nombre,
      precioVenta: producto.precioVenta,
      categoria: producto.categoria,
      imagen: producto.imagen,
      cantidad: 1,
    });
  }

  guardarCarrito(items);
  return items;
}

export function actualizarCantidad(idProducto, cantidad) {
  let items = leerCarrito();
  if (cantidad <= 0) {
    items = items.filter((item) => item.idProducto !== idProducto);
  } else {
    items = items.map((item) =>
      item.idProducto === idProducto ? { ...item, cantidad } : item
    );
  }
  guardarCarrito(items);
  return items;
}

export function quitarDelCarrito(idProducto) {
  const items = leerCarrito().filter((item) => item.idProducto !== idProducto);
  guardarCarrito(items);
  return items;
}

// Deja el carrito vacío (después de enviar el pedido por WhatsApp)
export function vaciarCarrito() {
  guardarCarrito([]);
}

export function contarItems(items) {
  return items.reduce((total, item) => total + item.cantidad, 0);
}

export function calcularTotal(items) {
  return items.reduce((total, item) => total + item.precioVenta * item.cantidad, 0);
}

// Número de WhatsApp del negocio (con código de país, sin + ni espacios).
export const NUMERO_WHATSAPP = '51917855715';

function formatearPrecio(precio) {
  return `S/ ${precio.toFixed(2)}`;
}

// Arma el link de WhatsApp con el carrito ya escrito como mensaje, listo
// para que el cliente solo le dé "Enviar". No hay pasarela de pago: la
// "compra" se cierra por chat directamente con el negocio.
export function construirLinkWhatsApp(items) {
  const lineas = items.map(
    (item) => `- ${item.cantidad}x ${item.nombre} (${formatearPrecio(item.precioVenta * item.cantidad)})`
  );
  const total = calcularTotal(items);
  const mensaje = `Hola, quiero comprar:\n${lineas.join('\n')}\n\nTotal: ${formatearPrecio(total)}`;
  return `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
}
