const CLP = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
});

export const formatoCLP = (valor) => CLP.format(Number(valor) || 0);

/** "2026-12-02T21:15:00" (LocalDateTime del backend) -> "02-12-2026". */
export function formatoFecha(valor) {
  if (!valor) return '—';
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? String(valor) : fecha.toLocaleDateString('es-CL');
}

/** true si el producto tiene un precio de oferta menor a su precio normal. */
export const tieneOferta = (producto) =>
  producto?.precioOferta != null && Number(producto.precioOferta) < Number(producto.precio);

/** Precio con el que se cobra el producto: la oferta si existe. */
export const precioVenta = (producto) => (tieneOferta(producto) ? Number(producto.precioOferta) : Number(producto?.precio) || 0);

/** Fecha y hora: "02-12-2026, 21:15". */
export function formatoFechaHora(valor) {
  if (!valor) return '—';
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime())
    ? String(valor)
    : fecha.toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' });
}
