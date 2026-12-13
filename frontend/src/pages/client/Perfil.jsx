import { Link } from 'react-router-dom';
import Alert from 'react-bootstrap/Alert';
import Col from 'react-bootstrap/Col';
import Container from 'react-bootstrap/Container';
import Row from 'react-bootstrap/Row';
import DatosUsuario from '../../components/common/DatosUsuario';
import EstadoCarga from '../../components/common/EstadoCarga';
import HistorialCompras from '../../components/common/HistorialCompras';
import { listarMisOrdenes, obtenerPerfil } from '../../util/api';
import { useCargaApi } from '../../util/useCargaApi';

const cargarPerfil = () =>
  Promise.all([obtenerPerfil(), listarMisOrdenes()]).then(([usuario, ordenes]) => ({ usuario, ordenes }));

export default function Perfil() {
  const { datos, cargando, error, recargar } = useCargaApi(cargarPerfil);

  return (
    <Container className="py-5">
      <h1 className="mb-4">Mi perfil</h1>
      <EstadoCarga cargando={cargando} error={error} onReintentar={recargar} texto="Cargando tu perfil..." />
      {datos && (
        <Row className="g-4">
          <Col lg={4}>
            <DatosUsuario usuario={datos.usuario} />
          </Col>
          <Col lg={8}>
            <h2 className="h4 mb-3">Historial de compras</h2>
            <HistorialCompras
              ordenes={datos.ordenes}
              vacio={
                <Alert variant="info">
                  Aún no tienes compras. <Link to="/productos">Ver productos</Link>
                </Alert>
              }
            />
          </Col>
        </Row>
      )}
    </Container>
  );
}
