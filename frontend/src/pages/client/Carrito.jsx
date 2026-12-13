import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Container from 'react-bootstrap/Container';
import Table from 'react-bootstrap/Table';
import {
  obtenerLineasCarrito,
  cambiarCantidad,
  quitarDelCarrito,
  vaciarCarrito,
  suscribirCarrito,
} from '../../util/carrito';
import { formatoCLP, precioVenta, tieneOferta } from '../../util/formato';

export default function Carrito() {
  const [lineas, setLineas] = useState(obtenerLineasCarrito);
  const navigate = useNavigate();

  useEffect(() => suscribirCarrito(() => setLineas(obtenerLineasCarrito())), []);

  const total = lineas.reduce((t, l) => t + precioVenta(l.producto) * l.cantidad, 0);

  if (lineas.length === 0) {
    return (
      <Container className="py-5">
        <h1 className="mb-4">Carrito de compras</h1>
        <Alert variant="info">
          Tu carrito está vacío. <Link to="/productos">Ver productos</Link>
        </Alert>
      </Container>
    );
  }

  return (
    <Container className="py-5">
      <h1 className="mb-4">Carrito de compras</h1>
      <div className="table-responsive">
        <Table hover className="align-middle">
          <thead>
            <tr>
              <th>Producto</th>
              <th className="text-end d-none d-sm-table-cell">Precio</th>
              <th style={{ width: 120 }}>Cantidad</th>
              <th className="text-end">Subtotal</th>
              <th><span className="visually-hidden">Quitar</span></th>
            </tr>
          </thead>
          <tbody>
            {lineas.map(({ id, cantidad, producto }) => (
              <tr key={id}>
                <td>
                  <Link to={`/productos/${id}`} className="text-decoration-none">
                    {producto.nombre}
                  </Link>
                </td>
                <td className="text-end d-none d-sm-table-cell">
                  {tieneOferta(producto) && (
                    <del className="text-body-secondary small d-block">{formatoCLP(producto.precio)}</del>
                  )}
                  <span className={tieneOferta(producto) ? 'text-danger fw-semibold' : undefined}>
                    {formatoCLP(precioVenta(producto))}
                  </span>
                </td>
                <td>
                  <input
                    type="number"
                    className="form-control form-control-sm"
                    min="1"
                    max={producto.stock}
                    step="1"
                    value={cantidad}
                    aria-label={`Cantidad de ${producto.nombre}`}
                    onChange={(e) => cambiarCantidad(id, Number(e.target.value) || 1, producto.stock)}
                  />
                </td>
                <td className="text-end">{formatoCLP(precioVenta(producto) * cantidad)}</td>
                <td className="text-end">
                  <Button
                    variant="outline-danger"
                    size="sm"
                    onClick={() => quitarDelCarrito(id)}
                    aria-label={`Quitar ${producto.nombre} del carrito`}
                    title="Quitar"
                  >
                    <span className="d-none d-sm-inline">Quitar</span>
                    <span className="d-sm-none" aria-hidden="true">✕</span>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={3} className="text-end d-none d-sm-table-cell">Total</th>
              <th colSpan={2} className="text-end d-sm-none">Total</th>
              <th className="text-end">{formatoCLP(total)}</th>
              <th></th>
            </tr>
          </tfoot>
        </Table>
      </div>
      <div className="d-flex flex-column flex-sm-row justify-content-between gap-2">
        <Button variant="outline-secondary" onClick={vaciarCarrito}>Vaciar carrito</Button>
        <Button variant="primary" onClick={() => navigate('/checkout')}>
          Ir a pagar
        </Button>
      </div>
    </Container>
  );
}
