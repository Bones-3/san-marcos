import { Link } from 'react-router-dom';
import Alert from 'react-bootstrap/Alert';
import Container from 'react-bootstrap/Container';
import GrillaProductos from '../../components/client/GrillaProductos';
import EstadoCarga from '../../components/common/EstadoCarga';
import { listarProductos } from '../../util/api';
import { tieneOferta } from '../../util/formato';
import { useCargaApi } from '../../util/useCargaApi';

export default function Ofertas() {
  const { datos, cargando, error, recargar } = useCargaApi(listarProductos);
  const ofertas = (datos ?? []).filter(tieneOferta);

  return (
    <Container className="py-5">
      <div className="text-center mb-4">
        <h1>Ofertas</h1>
        <p className="text-body-secondary">Productos con precio rebajado por tiempo limitado.</p>
      </div>
      <EstadoCarga cargando={cargando} error={error} onReintentar={recargar} texto="Cargando ofertas..." />
      {!cargando && !error && ofertas.length === 0 && (
        <Alert variant="info">
          No hay ofertas vigentes por ahora. <Link to="/productos">Ver todos los productos</Link>
        </Alert>
      )}
      {!cargando && !error && <GrillaProductos productos={ofertas} />}
    </Container>
  );
}
