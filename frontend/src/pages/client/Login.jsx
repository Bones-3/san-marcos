import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Alert from 'react-bootstrap/Alert';
import Card from 'react-bootstrap/Card';
import Container from 'react-bootstrap/Container';
import Campo from '../../components/client/Campo';
import { validarLogin } from '../../util/validaciones';
import { iniciarSesion } from '../../util/api';
import { guardarSesionAdmin } from '../../util/auth';

const INICIAL = { correo: '', clave: '' };

export default function Login() {
  const [valores, setValores] = useState(INICIAL);
  const [errores, setErrores] = useState({});
  const [usuario, setUsuario] = useState(null);
  const [errorServidor, setErrorServidor] = useState('');
  const [enviando, setEnviando] = useState(false);
  const navigate = useNavigate();
  // Si se llegó desde una ruta protegida (ej. /checkout), vuelve a ella después del login.
  const destino = useLocation().state?.desde?.pathname ?? '/productos';

  const actualizar = (campo, valor) => setValores((v) => ({ ...v, [campo]: valor }));

  async function enviar(e) {
    e.preventDefault();
    setUsuario(null);
    setErrorServidor('');
    const errs = validarLogin(valores);
    setErrores(errs);
    if (Object.keys(errs).length > 0) return;

    setEnviando(true);
    try {
      const respuesta = await iniciarSesion(valores.correo.trim(), valores.clave);
      guardarSesionAdmin(respuesta);
      navigate(destino, { replace: true });
      setUsuario(respuesta.usuario ?? {});
      setValores(INICIAL);
    } catch (err) {
      setErrorServidor(err.status === 401 ? 'Correo o contraseña incorrectos.' : err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Container className="py-5" style={{ maxWidth: 460 }}>
      <Card className="shadow-sm">
        <Card.Body className="p-4">
          <h1 className="h3 text-center mb-4">Iniciar sesión</h1>
          <form noValidate onSubmit={enviar}>
            <Campo htmlFor="correo" label="Correo electrónico" error={errores.correo}>
              <input type="email" id="correo" maxLength="100" placeholder="tucorreo@duoc.cl"
                value={valores.correo} onChange={(e) => actualizar('correo', e.target.value)} />
            </Campo>
            <Campo htmlFor="clave" label="Contraseña" error={errores.clave}>
              <input type="password" id="clave" maxLength="10" placeholder="Entre 4 y 10 caracteres"
                value={valores.clave} onChange={(e) => actualizar('clave', e.target.value)} />
            </Campo>
            <button type="submit" className="btn btn-primary w-100" disabled={enviando}>
              {enviando ? 'Ingresando...' : 'Ingresar'}
            </button>
            <p className="text-center mt-3 mb-0">
              ¿No tienes cuenta? <Link to="/registro">Crear cuenta</Link>
            </p>
            {errorServidor && (
              <Alert variant="danger" className="mt-3 mb-0">
                {errorServidor}
              </Alert>
            )}
            {usuario && (
              <Alert variant="success" className="mt-3 mb-0">
                Sesión iniciada{usuario.nombre ? `. ¡Hola, ${usuario.nombre}!` : '.'}
              </Alert>
            )}
          </form>
        </Card.Body>
      </Card>
    </Container>
  );
}
