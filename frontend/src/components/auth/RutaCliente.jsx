import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { haySesion } from '../../util/auth';

/**
 * Protege rutas de la tienda (checkout, perfil): sin sesión redirige a /login
 * guardando la ruta para volver a ella después de iniciar sesión.
 */
export const RutaCliente = ({ redirigirA = '/login' }) => {
  const location = useLocation();

  if (!haySesion()) {
    return <Navigate to={redirigirA} replace state={{ desde: location }} />;
  }

  return <Outlet />;
};
