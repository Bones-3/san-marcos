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
