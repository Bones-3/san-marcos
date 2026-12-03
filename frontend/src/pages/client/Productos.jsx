import Container from 'react-bootstrap/Container';
import Alert from 'react-bootstrap/Alert';
import GrillaProductos from '../../components/client/GrillaProductos';
import EstadoCarga from '../../components/common/EstadoCarga';
import { listarProductos } from '../../util/api';
import { useCargaApi } from '../../util/useCargaApi';

export default function Productos() {
  const { datos, cargando, error, recargar } = useCargaApi(listarProductos);
  const productos = datos ?? [];

  return (
    <Container className="py-5">
      <div className="text-center mb-4">
        <h1>Catálogo de productos</h1>
        <p className="text-body-secondary">
          Alimento, higiene, salud, juguetes y accesorios para tu mascota.
        </p>
      </div>
      <EstadoCarga cargando={cargando} error={error} onReintentar={recargar} texto="Cargando productos..." />
      {!cargando && !error && productos.length === 0 && (
        <Alert variant="info">No hay productos disponibles por ahora.</Alert>
      )}
      {!cargando && !error && <GrillaProductos productos={productos} />}
    </Container>
  );
}
