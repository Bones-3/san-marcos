import { Link } from 'react-router-dom';
import { Row, Col, Table, Badge } from 'react-bootstrap';
import EstadoCarga from '../../components/common/EstadoCarga';
import { contarUsuarios, listarProductos, obtenerResumenDashboard } from '../../util/api';
import { useCargaApi } from '../../util/useCargaApi';

const cargarDashboard = async () => {
  const [resumen, usuarios, productos] = await Promise.all([
    obtenerResumenDashboard(),
    contarUsuarios(),
    listarProductos(),
  ]);
  return { resumen, usuarios, productos };
};

export default function Dashboard() {
  const { datos, cargando, error, recargar } = useCargaApi(cargarDashboard);

  const encabezado = (
    <div className="admin-page-header">
      <div>
        <h1>Dashboard</h1>
        <p>Resumen de inventario, usuarios y reposiciones.</p>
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

  const { resumen, usuarios, productos } = datos;
  const stockCritico = productos.filter((p) => p.stock <= p.stockCritico);

  const tarjetas = [
    { titulo: 'Productos', valor: resumen.productos, link: '/admin/inventario', tono: '' },
    { titulo: 'Usuarios', valor: usuarios, link: '/admin/usuarios', tono: 'admin-kpi--info' },
    { titulo: 'Stock crítico', valor: resumen.stockCritico, link: '/admin/inventario', tono: 'admin-kpi--danger' },
    { titulo: 'Órdenes pendientes', valor: resumen.ordenesPendientes, link: '/admin/reposiciones', tono: 'admin-kpi--warn' },
  ];

  return (
    <div>
      {encabezado}

      <Row xs={1} md={2} lg={4} className="g-3 mb-4">
        {tarjetas.map((t) => (
          <Col key={t.titulo}>
            <div className={`admin-kpi ${t.tono}`}>
              <small>{t.titulo}</small>
              <p className="admin-kpi__value">{t.valor}</p>
              <Link to={t.link}>Ver detalle</Link>
            </div>
          </Col>
        ))}
      </Row>

      <div className="admin-page-header mb-3">
        <div>
          <h2 className="fs-5 mb-0">Alertas de stock</h2>
          <p>Productos que están en o bajo el umbral crítico.</p>
        </div>
      </div>

      {stockCritico.length === 0 ? (
        <p className="admin-empty">Todos los productos tienen stock suficiente.</p>
      ) : (
        <div className="admin-table-wrap">
          <Table>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Stock</th>
                <th>Stock crítico</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {stockCritico.map((p) => (
                <tr key={p.id}>
                  <td>{p.nombre}</td>
                  <td><Badge bg="danger">{p.stock}</Badge></td>
                  <td>{p.stockCritico}</td>
                  <td><Link to="/admin/reposiciones">Solicitar reposición</Link></td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </div>
  );
}
