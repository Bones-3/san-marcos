import { useCallback, useState } from 'react';
import { Table, Button, Form, Alert, Badge, Modal } from 'react-bootstrap';
import DatosUsuario from '../../components/common/DatosUsuario';
import EstadoCarga from '../../components/common/EstadoCarga';
import HistorialCompras from '../../components/common/HistorialCompras';
import { eliminarUsuario, listarOrdenesUsuario, listarUsuarios } from '../../util/api';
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
  const [perfil, setPerfil] = useState(null);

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
                      <div className="d-flex gap-2">
                        <Button variant="outline-secondary" size="sm" onClick={() => setPerfil(u)}>
                          Ver perfil
                        </Button>
                        {u.estadoUsuario && (
                          <Button variant="danger" size="sm" onClick={() => eliminar(u)} disabled={ocupadoId === u.id}>
                            Eliminar
                          </Button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </Table>
          </div>
        </>
      ))}

      <Modal show={!!perfil} onHide={() => setPerfil(null)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Perfil de {perfil ? `${perfil.nombre ?? ''} ${perfil.apellidos ?? ''}`.trim() || perfil.correo : ''}</Modal.Title>
        </Modal.Header>
        {/* La key reinicia la carga al abrir otro usuario. */}
        <Modal.Body>{perfil && <PerfilUsuario key={perfil.id} usuario={perfil} />}</Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setPerfil(null)}>Cerrar</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

/** Datos del usuario y su historial de compras (GET /ordenes-venta/usuario/{id}). */
function PerfilUsuario({ usuario }) {
  const cargar = useCallback(() => listarOrdenesUsuario(usuario.id), [usuario.id]);
  const { datos: ordenes, cargando, error, recargar } = useCargaApi(cargar);

  return (
    <>
      <div className="mb-4">
        <DatosUsuario usuario={usuario} titulo="Datos" />
      </div>
      <h2 className="h5 mb-3">Historial de compras</h2>
      <EstadoCarga cargando={cargando} error={error} onReintentar={recargar} texto="Cargando compras..." />
      {!cargando && !error && (
        <HistorialCompras ordenes={ordenes} vacio={<p className="admin-empty">Este usuario aún no tiene compras.</p>} />
      )}
    </>
  );
}
