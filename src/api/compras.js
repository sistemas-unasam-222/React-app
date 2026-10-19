import api from './axios.js';

// Compras a proveedores (GET/POST /api/compras). El backend calcula el IGV
// (18% sobre el subtotal) y suma el stock de cada producto comprado.
function adaptarCompra(dto) {
  return {
    codigo: dto.idcompra,
    fecha: dto.fecha,
    proveedor: dto.razonSocialProveedor,
    subtotal: Number(dto.subTotal ?? 0),
    igv: Number(dto.igv ?? 0),
    total: Number(dto.total ?? 0),
  };
}

export async function listarCompras() {
  const { data } = await api.get('/compras');
  return data.map(adaptarCompra).sort((a, b) => b.codigo - a.codigo);
}

// items: [{ idProducto, cantidad, precioUnitario }]
export async function registrarCompra({ fecha, idProveedor, items }) {
  await api.post('/compras', {
    fecha,
    idProveedor: Number(idProveedor),
    detalles: items.map((i) => ({
      idProducto: i.idProducto,
      cantidad: Number(i.cantidad),
      precioUnitario: Number(i.precioUnitario),
    })),
  });
}
