import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { estaAutenticado, guardarSesionAdmin, rolDeRespuesta, tienePermisoPanel } from '../../util/auth';
import { iniciarSesion } from '../../util/api';
import '../../styles/admin-theme.css';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const destino = location.state?.desde?.pathname || '/admin';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    if (estaAutenticado()) {
      navigate(destino, { replace: true });
    }
  }, [navigate, destino]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setCargando(true);

    try {
      const respuesta = await iniciarSesion(email.trim(), password);
      if (!tienePermisoPanel(rolDeRespuesta(respuesta))) {
        setError('No tienes permisos de administrador');
        return;
      }
      guardarSesionAdmin(respuesta);
      navigate(destino, { replace: true });
    } catch (err) {
      setError(err.status === 401 ? 'Usuario o contraseña incorrectos.' : err.message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="admin-login">
      <form className="admin-login__card" onSubmit={handleSubmit}>
        <div className="admin-login__header">
          <i className="bi bi-shield-lock-fill fs-2 admin-login__logo"></i>
          <h1 className="admin-login__title">Panel Administrador</h1>
          <p className="admin-login__subtitle">Veterinaria San Marcos</p>
        </div>

        {error && (
          <div className="admin-login__error mb-3" role="alert">
            {error}
          </div>
        )}

        <div className="mb-3">
          <label className="form-label admin-login__label" htmlFor="email">
            Correo electrónico
          </label>
          <input
            id="email"
            type="email"
            className="form-control admin-login__input"
            placeholder="admin@veterinaria.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="mb-4">
          <label className="form-label admin-login__label" htmlFor="password">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            className="form-control admin-login__input"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button
          type="submit"
          className="btn admin-login__submit w-100 py-2"
          disabled={cargando}
        >
          <i className="bi bi-box-arrow-in-right me-2"></i>
          {cargando ? 'Ingresando...' : 'Iniciar sesión'}
        </button>

        <p className="admin-login__hint">
          Ingresa con una cuenta ADMIN o VENDEDOR. En local, el administrador es el definido
          en <code>ADMIN_EMAIL</code> / <code>ADMIN_PASSWORD</code> del <code>.env</code> del backend.
        </p>
      </form>
    </div>
  );
}