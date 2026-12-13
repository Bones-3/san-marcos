import { useState } from 'react';
import { Table, Button, Badge, Form, Modal } from 'react-bootstrap';
import EstadoCarga from '../../components/common/EstadoCarga';
import TablaDetalleOrden from '../../components/common/TablaDetalleOrden';
import { listarOrdenesVenta } from '../../util/api';
import { formatoCLP, formatoFechaHora } from '../../util/formato';
import { useCargaApi } from '../../util/useCargaApi';

const COLOR_ESTADO = { Pagada: 'success', Rechazada: 'danger' };

/** Órdenes de venta de la tienda. ADMIN y VENDEDOR: solo lectura. */
export default function OrdenesVenta() {
  const { datos, cargando, error, recargar } = useCargaApi(listarOrdenesVenta);
  const [detalle, setDetalle] = useState(null);
  const [busqueda, setBusqueda] = useState('');

  const ordenes = datos ?? [];
  const texto = busqueda.trim().toLowerCase();
  const ordenesFiltradas = ordenes.filter((o) =>
    `${o.id} ${o.nombreCliente ?? ''} ${o.correoCliente ?? ''}`.toLowerCase().includes(texto)
  );
  const totalVendido = ordenes
    .filter((o) => o.estado === 'Pagada')
    .reduce((suma, o) => suma + Number(o.total || 0), 0);

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1>Órdenes de venta</h1>
          <p>
            {cargando
              ? 'Cargando...'
              : `${ordenes.length} órdenes · ${formatoCLP(totalVendido)} vendidos`}
          </p>
        </div>
      </div>

      <EstadoCarga cargando={cargando} error={error} onReintentar={recargar} texto="Cargando órdenes de venta..." />

      {!cargando && !error && (ordenes.length === 0 ? (
        <p className="admin-empty">Aún no hay ventas registradas.</p>
      ) : (
        <>
          <Form.Control
            className="mb-3 admin-search"
            placeholder="Buscar por número, cliente o correo..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          {ordenesFiltradas.length === 0 ? (
            <p className="admin-empty">Ninguna orden coincide con la búsqueda.</p>
          ) : (
            <div className="admin-table-wrap">
              <Table hover>
                <thead>
                  <tr>
                    <th>N°</th>
                    <th>Fecha</th>
                    <th>Cliente</th>
                    <th className="text-end">Total</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {ordenesFiltradas.map((o) => (
                    <tr key={o.id}>
                      <td>#{o.id}</td>
                      <td>{formatoFechaHora(o.fecha)}</td>
                      <td>
                        {o.nombreCliente}
                        <div className="small text-body-secondary">{o.correoCliente}</div>
                      </td>
                      <td className="text-end">{formatoCLP(o.total)}</td>
                      <td><Badge bg={COLOR_ESTADO[o.estado] ?? 'secondary'}>{o.estado}</Badge></td>
                      <td>
                        <Button variant="outline-secondary" size="sm" onClick={() => setDetalle(o)}>
                          Ver detalle
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </>
      ))}

      <Modal show={!!detalle} onHide={() => setDetalle(null)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Orden de venta #{detalle?.id}</Modal.Title>
        </Modal.Header>
        {detalle && (
          <Modal.Body>
            <Table size="sm" className="mb-4">
              <tbody>
                <tr><th>Fecha</th><td>{formatoFechaHora(detalle.fecha)}</td></tr>
                <tr><th>Cliente</th><td>{detalle.nombreCliente} ({detalle.correoCliente})</td></tr>
                <tr><th>Dirección de envío</th><td>{detalle.direccionEnvio}</td></tr>
                <tr>
                  <th>Estado</th>
                  <td><Badge bg={COLOR_ESTADO[detalle.estado] ?? 'secondary'}>{detalle.estado}</Badge></td>
                </tr>
              </tbody>
            </Table>
            <h2 className="h6">Productos</h2>
            <TablaDetalleOrden orden={detalle} />
          </Modal.Body>
        )}
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setDetalle(null)}>Cerrar</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
