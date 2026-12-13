import Table from 'react-bootstrap/Table';
import { formatoCLP } from '../../util/formato';

/** Detalle de una orden de venta: productos, cantidades, precios, subtotales y total. */
export default function TablaDetalleOrden({ orden }) {
  return (
    <div className="table-responsive">
      <Table size="sm" className="align-middle mb-0">
        <thead>
          <tr>
            <th>Producto</th>
            <th className="text-end">Cantidad</th>
            <th className="text-end">Precio unitario</th>
            <th className="text-end">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {(orden.detalle ?? []).map((d) => (
            <tr key={d.id ?? d.productoId}>
              <td>{d.nombreProducto}</td>
              <td className="text-end">{d.cantidad}</td>
              <td className="text-end">{formatoCLP(d.precioUnitario)}</td>
              <td className="text-end">{formatoCLP(d.subtotal)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th colSpan={3} className="text-end">Total</th>
            <th className="text-end">{formatoCLP(orden.total)}</th>
          </tr>
        </tfoot>
      </Table>
    </div>
  );
}
