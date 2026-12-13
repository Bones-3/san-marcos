import Accordion from 'react-bootstrap/Accordion';
import TablaDetalleOrden from './TablaDetalleOrden';
import { formatoCLP, formatoFechaHora } from '../../util/formato';

const COLOR_ESTADO = { Pagada: 'success', Rechazada: 'danger' };

/** Lista de órdenes de venta; cada una despliega su detalle. */
export default function HistorialCompras({ ordenes, vacio = null }) {
  if (!ordenes || ordenes.length === 0) return vacio;

  return (
    <Accordion alwaysOpen>
      {ordenes.map((orden) => (
        <Accordion.Item eventKey={String(orden.id)} key={orden.id}>
          <Accordion.Header>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 w-100 me-3">
              <span className="fw-semibold">Orden #{orden.id}</span>
              <span className="text-body-secondary small">{formatoFechaHora(orden.fecha)}</span>
              <span className={`badge text-bg-${COLOR_ESTADO[orden.estado] ?? 'secondary'}`}>{orden.estado}</span>
              <span className="fw-bold">{formatoCLP(orden.total)}</span>
            </div>
          </Accordion.Header>
          <Accordion.Body>
            <p className="small text-body-secondary mb-2">Envío a: {orden.direccionEnvio}</p>
            <TablaDetalleOrden orden={orden} />
          </Accordion.Body>
        </Accordion.Item>
      ))}
    </Accordion>
  );
}
