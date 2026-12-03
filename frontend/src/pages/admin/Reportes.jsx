import { Row, Col, Card, Table, ProgressBar } from 'react-bootstrap';
import EstadoCarga from '../../components/common/EstadoCarga';
import { listarProductos, obtenerReporteInventario } from '../../util/api';
import { formatoCLP } from '../../util/formato';
import { useCargaApi } from '../../util/useCargaApi';

// El reporte trae la cantidad de productos críticos; /productos da sus nombres.
const cargarReporte = async () => {
  const [reporte, productos] = await Promise.all([obtenerReporteInventario(), listarProductos()]);
  return { reporte, productos };
};

export default function Reportes() {
  const { datos, cargando, error, recargar } = useCargaApi(cargarReporte);

  const encabezado = (
    <div className="admin-page-header">
      <div>
        <h1>Reportes</h1>
        <p>Valor de bodega, categorías y reposiciones.</p>
      </div>
    </div>
  );

  if (cargando || error) {
    return (
      <div>
        {encabezado}
        <EstadoCarga cargando={cargando} error={error} onReintentar={recargar} />
      </div>
    );
  }

  const { reporte, productos } = datos;
  const porCategoria = reporte.porCategoria ?? [];
  const top = reporte.topProductos ?? [];
  const aReponer = productos.filter((p) => p.stock <= p.stockCritico);

  const tarjetas = [
    { titulo: 'Productos', valor: reporte.productos },
    { titulo: 'Unidades en bodega', valor: reporte.unidadesTotales },
    { titulo: 'Valor del inventario', valor: formatoCLP(reporte.valorInventario) },
    { titulo: 'Stock crítico', valor: reporte.stockCritico },
  ];

  return (
    <div>
      {encabezado}

      <Row xs={1} md={2} lg={4} className="g-3 mb-4">
        {tarjetas.map((t) => (
          <Col key={t.titulo}>
            <div className="admin-kpi">
              <small>{t.titulo}</small>
              <p className="admin-kpi__value fs-3">{t.valor}</p>
            </div>
          </Col>
        ))}
      </Row>

      <h5 className="mb-3">Inventario por categoría</h5>
      {porCategoria.length === 0 ? (
        <p className="admin-empty mb-4">Aún no hay categorías con productos.</p>
      ) : (
        <div className="admin-table-wrap mb-4">
        <Table>
          <thead>
            <tr>
              <th>Categoría</th>
              <th>Productos</th>
              <th>Unidades</th>
              <th>Valor</th>
              <th style={{ width: '30%' }}>% del valor total</th>
            </tr>
          </thead>
          <tbody>
            {porCategoria.map((c) => (
              <tr key={c.nombre}>
                <td>{c.nombre}</td>
                <td>{c.productos}</td>
                <td>{c.unidades}</td>
                <td>{formatoCLP(c.valor)}</td>
                <td><ProgressBar now={c.porcentaje} label={`${c.porcentaje}%`} /></td>
              </tr>
            ))}
          </tbody>
        </Table>
        </div>
      )}

      <Row className="g-3">
        <Col md={6}>
          <Card>
            <Card.Header>Top 3 productos con más valor en bodega</Card.Header>
            <Table className="mb-0">
              <tbody>
                {top.length === 0 && (
                  <tr><td className="text-body-secondary">Sin productos en bodega.</td></tr>
                )}
                {top.map((p, i) => (
                  <tr key={p.id}>
                    <td>{i + 1}. {p.nombre}</td>
                    <td className="text-end">{formatoCLP(p.precio * p.stock)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
        </Col>
        <Col md={6}>
          <Card>
            <Card.Header>Reposiciones</Card.Header>
            <Table className="mb-0">
              <tbody>
                <tr><td>Órdenes pendientes</td><td className="text-end">{reporte.ordenesPendientes}</td></tr>
                <tr><td>Unidades recibidas</td><td className="text-end">{reporte.unidadesRecibidas}</td></tr>
                <tr>
                  <td>Productos a reponer</td>
                  <td className="text-end">{aReponer.map((p) => p.nombre).join(', ') || 'Ninguno'}</td>
                </tr>
              </tbody>
            </Table>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
