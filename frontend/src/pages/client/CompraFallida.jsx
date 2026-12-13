import { Link, useLocation, useNavigate } from 'react-router-dom';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Card from 'react-bootstrap/Card';
import Container from 'react-bootstrap/Container';

export default function CompraFallida() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const mensaje = state?.mensaje || 'No se pudo completar el pago. Inténtalo nuevamente.';
  const sinStock = state?.status === 409;

  return (
    <Container className="py-5" style={{ maxWidth: 640 }}>
      <Card className="shadow-sm">
        <Card.Body className="p-4">
          <h1 className="h4 mb-3">No se pudo completar tu compra</h1>
          <Alert variant="danger">{mensaje}</Alert>
          <p className="text-body-secondary">
            {sinStock
              ? 'Ajusta las cantidades en tu carrito y vuelve a intentarlo.'
              : 'No se realizó ningún cobro y tu carrito sigue guardado.'}
          </p>
          <div className="d-flex flex-column flex-sm-row justify-content-end gap-2">
            <Link to="/carrito" className="btn btn-outline-secondary">Volver al carrito</Link>
            <Button variant="primary" onClick={() => navigate('/checkout', { state: { valores: state?.valores } })}>
              Reintentar
            </Button>
          </div>
        </Card.Body>
      </Card>
    </Container>
  );
}
