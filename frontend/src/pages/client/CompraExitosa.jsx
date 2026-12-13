import { useCallback } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import Alert from 'react-bootstrap/Alert';
import Card from 'react-bootstrap/Card';
import Container from 'react-bootstrap/Container';
import EstadoCarga from '../../components/common/EstadoCarga';
import TablaDetalleOrden from '../../components/common/TablaDetalleOrden';
import { listarMisOrdenes } from '../../util/api';
import { formatoFechaHora } from '../../util/formato';
import { useCargaApi } from '../../util/useCargaApi';

export default function CompraExitosa() {
  const { id } = useParams();
  const { state } = useLocation();
  // Al llegar desde el checkout la orden viene en el state; si se recarga la página se busca en el historial.
  const cargar = useCallback(
    () =>
      state?.orden && String(state.orden.id) === id
        ? Promise.resolve(state.orden)
        : listarMisOrdenes().then((ordenes) => ordenes.find((o) => String(o.id) === id) ?? null),
    [id, state]
  );
  const { datos: orden, cargando, error, recargar } = useCargaApi(cargar);

  return (
    <Container className="py-5" style={{ maxWidth: 800 }}>
      <EstadoCarga cargando={cargando} error={error} onReintentar={recargar} texto="Cargando tu compra..." />
      {!cargando && !error && !orden && (
        <Alert variant="warning">
          No encontramos esa compra. <Link to="/perfil">Ver mi historial</Link>
        </Alert>
      )}
      {orden && (
        <Card className="shadow-sm">
          <Card.Body className="p-4">
            <Alert variant="success">
              <h1 className="h4 mb-1">¡Compra realizada con éxito!</h1>
              <p className="mb-0">Gracias por tu compra. Te enviaremos el pedido a la dirección indicada.</p>
            </Alert>
            <dl className="row mb-3">
              <dt className="col-sm-4">Número de orden</dt>
              <dd className="col-sm-8">#{orden.id}</dd>
              <dt className="col-sm-4">Fecha</dt>
              <dd className="col-sm-8">{formatoFechaHora(orden.fecha)}</dd>
              <dt className="col-sm-4">Estado</dt>
              <dd className="col-sm-8"><span className="badge text-bg-success">{orden.estado}</span></dd>
              <dt className="col-sm-4">Envío a</dt>
              <dd className="col-sm-8">{orden.nombreCliente} — {orden.direccionEnvio}</dd>
            </dl>
            <TablaDetalleOrden orden={orden} />
            <div className="d-flex flex-column flex-sm-row justify-content-end gap-2 mt-4">
              <Link to="/perfil" className="btn btn-outline-primary">Ver mis compras</Link>
              <Link to="/productos" className="btn btn-primary">Seguir comprando</Link>
            </div>
          </Card.Body>
        </Card>
      )}
    </Container>
  );
}
