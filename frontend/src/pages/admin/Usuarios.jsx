import { useState } from 'react';
import { Table, Button, Form, Alert, Badge } from 'react-bootstrap';
import EstadoCarga from '../../components/common/EstadoCarga';
import { eliminarUsuario, listarUsuarios } from '../../util/api';
import { obtenerSesionAdmin } from '../../util/auth';
import { useCargaApi } from '../../util/useCargaApi';

const valor = (texto) => texto || '—';

export default function Usuarios() {
  const { datos, cargando, error, recargar, setDatos } = useCargaApi(listarUsuarios);
  // Eliminar usuarios es solo para ADMIN (VENDEDOR puede ver la lista).
  const esAdmin = obtenerSesionAdmin()?.rol === 'ADMIN';
  const [busqueda, setBusqueda] = useState('');
  const [errorAccion, setErrorAccion] = useState('');
  const [ocupadoId, setOcupadoId] = useState(null);

  const usuarios = datos ?? [];

  const usuariosFiltrados = usuarios.filter((u) =>
    `${u.nombre ?? ''} ${u.apellidos ?? ''} ${u.correo ?? ''} ${u.run ?? ''}`
      .toLowerCase()
      .includes(busqueda.toLowerCase())
  );

  async function eliminar(usuario) {
    if (!window.confirm(`¿Eliminar a ${usuario.correo ?? 'este usuario'}?`)) return;
    setOcupadoId(usuario.id);
    setErrorAccion('');
    try {
      await eliminarUsuario(usuario.id);
      // El backend hace una eliminación lógica: el usuario queda inactivo.
      setDatos((previo) => previo.map((u) => (u.id === usuario.id ? { ...u, estadoUsuario: false } : u)));
    } catch (err) {
      setErrorAccion(err.message);
    } finally {
      setOcupadoId(null);
    }
  }

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1>Usuarios</h1>
          <p>{cargando ? 'Cargando...' : `${usuarios.length} usuarios registrados`}</p>
        </div>
      </div>

      <EstadoCarga cargando={cargando} error={error} onReintentar={recargar} texto="Cargando usuarios..." />

      {!cargando && !error && (usuarios.length === 0 ? (
        <p className="admin-empty">Aún no hay usuarios registrados. Se crean desde la página de registro de la tienda.</p>
      ) : (
        <>
          {errorAccion && (
            <Alert variant="danger" dismissible onClose={() => setErrorAccion('')}>
              {errorAccion}
            </Alert>
          )}
          <Form.Control
            className="mb-3 admin-search"
            placeholder="Buscar por nombre, correo o RUN..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          <div className="admin-table-wrap">
          <Table hover>
            <thead>
              <tr>
                <th>RUN</th>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Región / Comuna</th>
                <th>Tipo</th>
                <th>Estado</th>
                {esAdmin && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {usuariosFiltrados.map((u) => (
                <tr key={u.id}>
                  <td>{valor(u.run)}</td>
                  <td>{u.nombre} {u.apellidos}</td>
                  <td>{valor(u.correo)}</td>
                  <td>{valor(u.region)} / {valor(u.comuna)}</td>
                  <td>{valor(u.tipoUsuario)}</td>
                  <td>
                    <Badge bg={u.estadoUsuario ? 'success' : 'secondary'}>
                      {u.estadoUsuario ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </td>
                  {esAdmin && (
                    <td>
                      {u.estadoUsuario && (
                        <Button variant="danger" size="sm" onClick={() => eliminar(u)} disabled={ocupadoId === u.id}>
                          Eliminar
                        </Button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </Table>
          </div>
        </>
      ))}
    </div>
  );
}
