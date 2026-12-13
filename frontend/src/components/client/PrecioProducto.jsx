import Badge from 'react-bootstrap/Badge';
import { formatoCLP, tieneOferta } from '../../util/formato';

/**
 * Precio de un producto. Si tiene oferta muestra el precio normal tachado,
 * el precio de oferta destacado y el % de descuento.
 */
export default function PrecioProducto({ producto, className = 'fs-5', mostrarDescuento = true }) {
  if (!tieneOferta(producto)) {
    return <p className={`fw-bold mb-2 ${className}`}>{formatoCLP(producto.precio)}</p>;
  }

  const descuento = Math.round((1 - producto.precioOferta / producto.precio) * 100);

  return (
    <p className={`mb-2 d-flex flex-wrap align-items-baseline gap-2 ${className}`}>
      <span className="fw-bold text-danger">{formatoCLP(producto.precioOferta)}</span>
      <del className="text-body-secondary small" aria-label={`Precio normal ${formatoCLP(producto.precio)}`}>
        {formatoCLP(producto.precio)}
      </del>
      {mostrarDescuento && descuento > 0 && (
        <Badge bg="danger" className="fs-6 fw-semibold">-{descuento}%</Badge>
      )}
    </p>
  );
}
