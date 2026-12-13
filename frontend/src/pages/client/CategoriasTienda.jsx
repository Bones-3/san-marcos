import { Link, NavLink, useParams } from 'react-router-dom';
import Alert from 'react-bootstrap/Alert';
import Card from 'react-bootstrap/Card';
import Col from 'react-bootstrap/Col';
import Container from 'react-bootstrap/Container';
import Nav from 'react-bootstrap/Nav';
import Row from 'react-bootstrap/Row';
import GrillaProductos from '../../components/client/GrillaProductos';
import EstadoCarga from '../../components/common/EstadoCarga';
import { listarCategorias, listarProductos } from '../../util/api';
import { useCargaApi } from '../../util/useCargaApi';

const cargarCatalogo = () =>
  Promise.all([listarCategorias(), listarProductos()]).then(([categorias, productos]) => ({ categorias, productos }));

/** /categorias muestra las categorías; /categorias/:id los productos de una categoría. */
export default function CategoriasTienda() {
  const { id } = useParams();
  const { datos, cargando, error, recargar } = useCargaApi(cargarCatalogo);
  const categorias = datos?.categorias ?? [];
  const productos = datos?.productos ?? [];
  const seleccionada = id ? categorias.find((c) => String(c.id) === id) : null;
  const contar = (categoria) => productos.filter((p) => p.categoria === categoria.nombre).length;

  return (
    <Container className="py-5">
      <div className="text-center mb-4">
        <h1>{seleccionada ? seleccionada.nombre : 'Categorías'}</h1>
        <p className="text-body-secondary">Encuentra lo que tu mascota necesita según el tipo de producto.</p>
      </div>

      <EstadoCarga cargando={cargando} error={error} onReintentar={recargar} texto="Cargando categorías..." />

      {!cargando && !error && (
        <>
          <Nav variant="pills" className="justify-content-center flex-wrap gap-2 mb-4">
            <Nav.Item>
              <Nav.Link as={NavLink} to="/categorias" end>Todas</Nav.Link>
            </Nav.Item>
            {categorias.map((c) => (
              <Nav.Item key={c.id}>
                <Nav.Link as={NavLink} to={`/categorias/${c.id}`}>{c.nombre}</Nav.Link>
              </Nav.Item>
            ))}
          </Nav>

          {id && !seleccionada && (
            <Alert variant="warning">
              Categoría no encontrada. <Link to="/categorias">Ver todas las categorías</Link>
            </Alert>
          )}

          {seleccionada && <ProductosDeCategoria productos={productos.filter((p) => p.categoria === seleccionada.nombre)} />}

          {!id && (
            <Row xs={1} sm={2} lg={3} className="g-4">
              {categorias.map((c) => (
                <Col key={c.id}>
                  <Card as={Link} to={`/categorias/${c.id}`} className="h-100 shadow-sm text-decoration-none">
                    <Card.Body className="d-flex justify-content-between align-items-center">
                      <Card.Title as="h2" className="fs-5 mb-0">{c.nombre}</Card.Title>
                      <span className="badge text-bg-primary">
                        {contar(c)} {contar(c) === 1 ? 'producto' : 'productos'}
                      </span>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>
          )}
        </>
      )}
    </Container>
  );
}

function ProductosDeCategoria({ productos }) {
  if (productos.length === 0) {
    return <Alert variant="info">No hay productos en esta categoría por ahora.</Alert>;
  }
  return <GrillaProductos productos={productos} />;
}
