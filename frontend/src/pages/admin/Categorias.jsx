import { useState } from 'react';
import { Table, Button, Form, Alert, Card, Row, Col } from 'react-bootstrap';
import EstadoCarga from '../../components/common/EstadoCarga';
import { actualizarCategoria, crearCategoria, eliminarCategoria, listarCategorias } from '../../util/api';
import { obtenerSesionAdmin } from '../../util/auth';
import { useCargaApi } from '../../util/useCargaApi';

export default function Categorias() {
  const { datos, cargando, error, recargar, setDatos } = useCargaApi(listarCategorias);
  // Crear, renombrar y eliminar categorías es solo para ADMIN.
  const esAdmin = obtenerSesionAdmin()?.rol === 'ADMIN';
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [editandoId, setEditandoId] = useState(null);
  const [nombreEditado, setNombreEditado] = useState('');
  const [errorAccion, setErrorAccion] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const categorias = datos ?? [];

  async function ejecutar(accion) {
    setOcupado(true);
    setErrorAccion('');
    try {
      await accion();
    } catch (err) {
      setErrorAccion(err.message);
    } finally {
      setOcupado(false);
    }
  }

  function crear(e) {
    e.preventDefault();
    const nombre = nuevoNombre.trim();
    if (!nombre) {
      setErrorAccion('Escribe el nombre de la categoría.');
      return;
    }
    ejecutar(async () => {
      const creada = await crearCategoria(nombre);
      setDatos((previo) => [...(previo ?? []), creada].sort((a, b) => a.nombre.localeCompare(b.nombre)));
      setNuevoNombre('');
    });
  }

  function guardarEdicion(categoria) {
    const nombre = nombreEditado.trim();
    if (!nombre) {
      setErrorAccion('El nombre no puede quedar vacío.');
      return;
    }
    ejecutar(async () => {
      const actualizada = await actualizarCategoria(categoria.id, nombre);
      setDatos((previo) => previo.map((c) => (c.id === categoria.id ? actualizada : c)));
      setEditandoId(null);
    });
  }

  function eliminar(categoria) {
    if (!window.confirm(`¿Eliminar la categoría "${categoria.nombre}"?`)) return;
    ejecutar(async () => {
      await eliminarCategoria(categoria.id);
      setDatos((previo) => previo.filter((c) => c.id !== categoria.id));
    });
  }

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1>Categorías</h1>
          <p>Distribución de productos por categoría.</p>
        </div>
      </div>

      <EstadoCarga cargando={cargando} error={error} onReintentar={recargar} texto="Cargando categorías..." />

      {!cargando && !error && (
        <>
          {esAdmin && (
            <Card body className="mb-4 admin-card">
              <Form onSubmit={crear}>
                <Row className="g-3 align-items-end">
                  <Col md={9}>
                    <Form.Label>Nueva categoría</Form.Label>
                    <Form.Control value={nuevoNombre} maxLength={100} onChange={(e) => setNuevoNombre(e.target.value)} />
                  </Col>
                  <Col md={3}>
                    <Button type="submit" className="w-100" disabled={ocupado}>Agregar</Button>
                  </Col>
                </Row>
              </Form>
            </Card>
          )}

          {errorAccion && (
            <Alert variant="danger" dismissible onClose={() => setErrorAccion('')}>
              {errorAccion}
            </Alert>
          )}

          {categorias.length === 0 ? (
            <p className="admin-empty">Aún no hay categorías registradas.</p>
          ) : (
            <div className="admin-table-wrap">
            <Table>
              <thead>
                <tr>
                  <th>Categoría</th>
                  <th>Cantidad de productos</th>
                  {esAdmin && <th>Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {categorias.map((c) => (
                  <tr key={c.id}>
                    <td>
                      {editandoId === c.id ? (
                        <Form.Control
                          size="sm"
                          value={nombreEditado}
                          maxLength={100}
                          onChange={(e) => setNombreEditado(e.target.value)}
                        />
                      ) : (
                        c.nombre
                      )}
                    </td>
                    <td>{c.cantidadProductos}</td>
                    {esAdmin && (
                      <td className="d-flex gap-2">
                        {editandoId === c.id ? (
                          <>
                            <Button size="sm" onClick={() => guardarEdicion(c)} disabled={ocupado}>Guardar</Button>
                            <Button size="sm" variant="secondary" onClick={() => setEditandoId(null)}>Cancelar</Button>
                          </>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              variant="outline-primary"
                              onClick={() => {
                                setEditandoId(c.id);
                                setNombreEditado(c.nombre);
                              }}
                            >
                              Editar
                            </Button>
                            <Button size="sm" variant="danger" onClick={() => eliminar(c)} disabled={ocupado}>
                              Eliminar
                            </Button>
                          </>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </Table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
