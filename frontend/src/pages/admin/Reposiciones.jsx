import { useState } from 'react';
import { Table, Button, Badge, Form, Row, Col, Card, Alert, Modal } from 'react-bootstrap';
import EstadoCarga from '../../components/common/EstadoCarga';
import {
  cancelarReposicion,
  crearReposicion,
  listarProductos,
  listarReposiciones,
  recibirReposicion,
} from '../../util/api';
import { esAdmin } from '../../util/auth';
import { formatoFecha } from '../../util/formato';
import { useCargaApi } from '../../util/useCargaApi';

const COLOR_ESTADO = { Pendiente: 'warning', Recibida: 'success', Cancelada: 'secondary' };

const cargarReposiciones = async () => {
  const [ordenes, productos] = await Promise.all([listarReposiciones(), listarProductos()]);
  return { ordenes, productos };
};

export default function Reposiciones() {
  const { datos, cargando, error: errorCarga, recargar, setDatos } = useCargaApi(cargarReposiciones);
  // La ruta es solo para ADMIN; se mantiene el control por si se vuelve a abrir al VENDEDOR.
  const puedeEditar = esAdmin();
  const [detalle, setDetalle] = useState(null);
  const [productoId, setProductoId] = useState('');
  const [cantidad, setCantidad] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [errorAccion, setErrorAccion] = useState('');
  const [ocupadoId, setOcupadoId] = useState(null);

  const productos = datos?.productos ?? [];
  const ordenes = datos?.ordenes ?? [];

  async function crearOrden(e) {
    e.preventDefault();
    const unidades = Number(cantidad);
    if (!productoId || !Number.isInteger(unidades) || unidades < 1) {
      setError('Selecciona un producto y una cantidad entera mayor a 0.');
      return;
    }
    setEnviando(true);
    setError('');
    try {
      const nuevaOrden = await crearReposicion(Number(productoId), unidades);
      setDatos((previo) => ({ ...previo, ordenes: [nuevaOrden, ...previo.ordenes] }));
      setProductoId('');
      setCantidad('');
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function recibir(orden) {
    setOcupadoId(orden.id);
    setErrorAccion('');
    try {
      await recibirReposicion(orden.id);
      // El backend suma el stock: se recargan órdenes y productos.
      recargar();
    } catch (err) {
      setErrorAccion(err.message);
    } finally {
      setOcupadoId(null);
    }
  }

  async function cancelar(orden) {
    setOcupadoId(orden.id);
    setErrorAccion('');
    try {
      const actualizada = await cancelarReposicion(orden.id);
      setDatos((previo) => ({
        ...previo,
        ordenes: previo.ordenes.map((o) => (o.id === orden.id ? actualizada : o)),
      }));
    } catch (err) {
      setErrorAccion(err.message);
    } finally {
      setOcupadoId(null);
    }
  }

  const stockCritico = productos.filter((p) => p.stock <= p.stockCritico);

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1>Órdenes de reposición</h1>
          <p>Solicita ingreso de stock y registra las recepciones.</p>
        </div>
      </div>

      <EstadoCarga cargando={cargando} error={errorCarga} onReintentar={recargar} texto="Cargando órdenes..." />

      {!cargando && !errorCarga && (
        <>
          {puedeEditar && (
          <Card body className="mb-4 admin-card">
            <Form onSubmit={crearOrden}>
              <Row className="g-3 align-items-end">
                <Col md={6}>
                  <Form.Label>Producto</Form.Label>
                  <Form.Select value={productoId} onChange={(e) => setProductoId(e.target.value)}>
                    <option value="">Selecciona...</option>
                    {productos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre} (stock: {p.stock})
                      </option>
                    ))}
                  </Form.Select>
                </Col>
                <Col md={3}>
                  <Form.Label>Cantidad</Form.Label>
                  <Form.Control type="number" min="1" value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
                </Col>
                <Col md={3}>
                  <Button type="submit" className="w-100" disabled={enviando}>
                    {enviando ? 'Solicitando...' : 'Solicitar'}
                  </Button>
                </Col>
              </Row>
              {error && <p className="text-danger mt-3 mb-0">{error}</p>}
            </Form>
          </Card>
          )}

          {stockCritico.length > 0 && (
            <p className="admin-alert-soft">
              Productos con stock crítico: {stockCritico.map((p) => p.nombre).join(', ')}
            </p>
          )}

          {errorAccion && (
            <Alert variant="danger" dismissible onClose={() => setErrorAccion('')}>
              {errorAccion}
            </Alert>
          )}

          {ordenes.length === 0 ? (
            <p className="admin-empty">Aún no hay órdenes de reposición.</p>
          ) : (
            <div className="admin-table-wrap">
              <Table>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Producto</th>
                    <th>Cantidad</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {ordenes.map((o) => (
                    <tr key={o.id}>
                      <td>{formatoFecha(o.fecha)}</td>
                      <td>{o.nombre}</td>
                      <td>{o.cantidad}</td>
                      <td><Badge bg={COLOR_ESTADO[o.estado] ?? 'secondary'}>{o.estado}</Badge></td>
                      <td>
                        <div className="d-flex gap-2">
                          <Button variant="outline-secondary" size="sm" onClick={() => setDetalle(o)}>
                            Ver
                          </Button>
                        {puedeEditar && o.estado === 'Pendiente' && (
                          <>
                            <Button variant="success" size="sm" onClick={() => recibir(o)} disabled={ocupadoId === o.id}>
                              Recibir
                            </Button>
                            <Button variant="outline-secondary" size="sm" onClick={() => cancelar(o)} disabled={ocupadoId === o.id}>
                              Cancelar
                            </Button>
                          </>
                        )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </>
      )}

      <Modal show={!!detalle} onHide={() => setDetalle(null)}>
        <Modal.Header closeButton>
          <Modal.Title>Detalle de la orden</Modal.Title>
        </Modal.Header>
        {detalle && (
          <Modal.Body>
            <Table size="sm" className="mb-0">
              <tbody>
                <tr><th>N° de orden</th><td>{detalle.id}</td></tr>
                <tr><th>Producto</th><td>{detalle.nombre} (ID {detalle.productoId})</td></tr>
                <tr><th>Cantidad</th><td>{detalle.cantidad}</td></tr>
                <tr><th>Estado</th><td><Badge bg={COLOR_ESTADO[detalle.estado] ?? 'secondary'}>{detalle.estado}</Badge></td></tr>
                <tr><th>Fecha de solicitud</th><td>{formatoFecha(detalle.fecha)}</td></tr>
                <tr><th>Fecha de recepción</th><td>{formatoFecha(detalle.fechaRecepcion)}</td></tr>
              </tbody>
            </Table>
          </Modal.Body>
        )}
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setDetalle(null)}>Cerrar</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
