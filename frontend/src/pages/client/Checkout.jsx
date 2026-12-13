import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Card from 'react-bootstrap/Card';
import Col from 'react-bootstrap/Col';
import Container from 'react-bootstrap/Container';
import ListGroup from 'react-bootstrap/ListGroup';
import Row from 'react-bootstrap/Row';
import Campo from '../../components/client/Campo';
import SelectRegionComuna from '../../components/client/SelectRegionComuna';
import EstadoCarga from '../../components/common/EstadoCarga';
import { crearOrdenVenta, listarProductos } from '../../util/api';
import { obtenerSesionAdmin, puedeComprar } from '../../util/auth';
import { obtenerLineasCarrito, suscribirCarrito, vaciarCarrito } from '../../util/carrito';
import { formatoCLP, precioVenta, tieneOferta } from '../../util/formato';
import { useCargaApi } from '../../util/useCargaApi';
import { validarCheckout } from '../../util/validaciones';

/** Precarga los datos de envío con los del usuario de la sesión. */
function valoresIniciales() {
  const usuario = obtenerSesionAdmin()?.usuario ?? {};
  return {
    nombre: [usuario.nombre, usuario.apellidos].filter(Boolean).join(' '),
    correo: usuario.correo ?? usuario.correoUsuario ?? '',
    region: usuario.region ?? '',
    comuna: usuario.comuna ?? '',
    direccion: usuario.direccion ?? '',
  };
}

export default function Checkout() {
  const location = useLocation();
  const navigate = useNavigate();
  // Actualiza precios y stock del carrito con el catálogo del backend.
  const { cargando, error, recargar } = useCargaApi(listarProductos);
  const [lineas, setLineas] = useState(obtenerLineasCarrito);
  const [valores, setValores] = useState(() => location.state?.valores ?? valoresIniciales());
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);

  useEffect(() => suscribirCarrito(() => setLineas(obtenerLineasCarrito())), []);

  const actualizar = (campo, valor) => setValores((v) => ({ ...v, [campo]: valor }));
  const total = lineas.reduce((t, l) => t + precioVenta(l.producto) * l.cantidad, 0);

  async function confirmar(e) {
    e.preventDefault();
    const errs = validarCheckout(valores);
    setErrores(errs);
    if (Object.keys(errs).length > 0) return;

    setEnviando(true);
    try {
      const orden = await crearOrdenVenta(
        lineas.map((l) => ({ productoId: l.id, cantidad: l.cantidad })),
        {
          nombreCliente: valores.nombre.trim(),
          region: valores.region,
          comuna: valores.comuna,
          direccion: valores.direccion.trim(),
        }
      );
      navigate(`/compra-exitosa/${orden.id}`, { replace: true, state: { orden } });
      vaciarCarrito();
    } catch (err) {
      // El carrito no se vacía: el cliente puede volver a intentarlo.
      navigate('/compra-fallida', { state: { mensaje: err.message, status: err.status, valores } });
    }
  }

  if (cargando || error) {
    return (
      <Container className="py-5">
        <EstadoCarga cargando={cargando} error={error} onReintentar={recargar} texto="Preparando tu compra..." />
      </Container>
    );
  }

  if (lineas.length === 0) {
    return (
      <Container className="py-5">
        <h1 className="mb-4">Checkout</h1>
        <Alert variant="info">
          Tu carrito está vacío. <Link to="/productos">Ver productos</Link>
        </Alert>
      </Container>
    );
  }

  return (
    <Container className="py-5">
      <h1 className="mb-4">Checkout</h1>
      {!puedeComprar() && (
        <Alert variant="warning">
          Tu cuenta no puede realizar compras en la tienda. Ingresa con una cuenta de cliente.
        </Alert>
      )}
      <Row className="g-4">
        <Col lg={7}>
          <Card className="shadow-sm">
            <Card.Body className="p-4">
              <h2 className="h5 mb-3">Datos de envío</h2>
              <form className="row" noValidate onSubmit={confirmar}>
                <Campo htmlFor="nombre" label="Nombre completo" error={errores.nombre} className="col-md-6 mb-3">
                  <input type="text" id="nombre" maxLength="150" value={valores.nombre}
                    onChange={(e) => actualizar('nombre', e.target.value)} />
                </Campo>
                <Campo htmlFor="correo" label="Correo electrónico" error={errores.correo} className="col-md-6 mb-3">
                  <input type="email" id="correo" maxLength="100" value={valores.correo} readOnly
                    title="La compra se asocia al correo de tu cuenta" />
                </Campo>
                <SelectRegionComuna valores={valores} errores={errores} actualizar={actualizar} />
                <Campo htmlFor="direccion" label="Dirección" error={errores.direccion} className="col-12 mb-3">
                  <input type="text" id="direccion" maxLength="190" placeholder="Calle, número, depto."
                    value={valores.direccion} onChange={(e) => actualizar('direccion', e.target.value)} />
                </Campo>
                <div className="col-12 d-flex flex-column flex-sm-row justify-content-between gap-2">
                  <Link to="/carrito" className="btn btn-outline-secondary">Volver al carrito</Link>
                  <Button type="submit" variant="primary" disabled={enviando || !puedeComprar()}>
                    {enviando ? 'Procesando pago...' : `Confirmar y pagar ${formatoCLP(total)}`}
                  </Button>
                </div>
              </form>
            </Card.Body>
          </Card>
        </Col>
        <Col lg={5}>
          <Card className="shadow-sm">
            <Card.Body className="p-4">
              <h2 className="h5 mb-3">Resumen del pedido</h2>
              <ListGroup variant="flush">
                {lineas.map(({ id, cantidad, producto }) => (
                  <ListGroup.Item key={id} className="d-flex justify-content-between gap-3 px-0">
                    <span>
                      {producto.nombre} <span className="text-body-secondary">× {cantidad}</span>
                      {tieneOferta(producto) && <span className="badge text-bg-danger ms-2">Oferta</span>}
                    </span>
                    <span className="text-nowrap">{formatoCLP(precioVenta(producto) * cantidad)}</span>
                  </ListGroup.Item>
                ))}
                <ListGroup.Item className="d-flex justify-content-between px-0 fw-bold fs-5">
                  <span>Total</span>
                  <span>{formatoCLP(total)}</span>
                </ListGroup.Item>
              </ListGroup>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}
