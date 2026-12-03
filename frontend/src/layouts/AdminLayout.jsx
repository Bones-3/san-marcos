import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AdminSidebar } from '../components/admin/AdminSidebar';
import { obtenerRol, puedeVerRuta } from '../util/auth';

export const AdminLayout = () => {
  const { pathname } = useLocation();

  // Un VENDEDOR que entra por URL a Dashboard, Categorías, Usuarios o Reportes va a Inventario.
  if (!puedeVerRuta(obtenerRol(), pathname.replace(/\/+$/, ''))) {
    return <Navigate to="/admin/inventario" replace />;
  }

  return (
    <div className="admin-shell">
      <AdminSidebar />

      <div className="admin-main flex-grow-1 d-flex flex-column">
        <header className="admin-topbar">
          <div>
            <p className="admin-topbar__kicker">Veterinaria San Marcos</p>
            <p className="admin-topbar__title">Panel de administración</p>
          </div>
        </header>
        <main className="admin-content flex-grow-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
