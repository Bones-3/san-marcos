import { useState } from 'react';
import { Table, Button, Badge, Modal, Form, Row, Col, Alert } from 'react-bootstrap';
import EstadoCarga from '../../components/common/EstadoCarga';
import {
  actualizarProducto,
  ajustarStock,
  crearProducto,
  eliminarProducto,
  listarCategorias,
  listarProductos,
} from '../../util/api';
import { esAdmin } from '../../util/auth';
import { formatoCLP, tieneOferta } from '../../util/formato';
import { urlImagen } from '../../util/imagenes';
import { useCargaApi } from '../../util/useCargaApi';

const FORMULARIO_VACIO = {
  codigo: '',
  nombre: '',
  categoria: '',
  precio: '',
  precioOferta: '',
  stock: '',
  stockCritico: '',
};

function validarProducto(datos) {
  const errores = {};
  if (String(datos.codigo).trim().length < 3) errores.codigo = 'Mínimo 3 caracteres.';
  if (!String(datos.nombre).trim()) errores.nombre = 'El nombre es obligatorio.';
  if (!datos.categoria) errores.categoria = 'Selecciona una categoría.';
  if (datos.precio === '' || Number(datos.precio) < 0) errores.precio = 'Debe ser 0 o mayor.';
  if (datos.precioOferta !== '' && datos.precioOferta != null) {
    const oferta = Number(datos.precioOferta);
    if (!(oferta > 0)) errores.precioOferta = 'Debe ser mayor a 0.';
    else if (datos.precio !== '' && oferta >= Number(datos.precio)) {
      errores.precioOferta = 'Debe ser menor al precio normal.';
    }
  }
  if (datos.stock === '' || !Number.isInteger(Number(datos.stock)) || Number(datos.stock) < 0) {
    errores.stock = 'Debe ser un entero 0 o mayor.';
  }
  if (datos.stockCritico !== '' && (!Number.isInteger(Number(datos.stockCritico)) || Number(datos.stockCritico) < 0)) {
    errores.stockCritico = 'Debe ser un entero 0 o mayor.';
  }
  return errores;
}

const cargarInventario = async () => {
  const [productos, categorias] = await Promise.all([listarProductos(), listarCategorias()]);
  return { productos, categorias };
};

export default function Inventario() {
  const { datos, cargando, error, recargar, setDatos } = useCargaApi(cargarInventario);
  // VENDEDOR: solo lectura (lista y detalle).
  const puedeEditar = esAdmin();
  const [detalle, setDetalle] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [mostrarModal, setMostrarModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [errores, setErrores] = useState({});
  const [errorModal, setErrorModal] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [errorAccion, setErrorAccion] = useState('');
  const [ocupadoId, setOcupadoId] = useState(null);

  const productos = datos?.productos ?? [];
  const categorias = datos?.categorias ?? [];

  const productosFiltrados = productos.filter((p) =>
    String(p.nombre || '').toLowerCase().includes(busqueda.toLowerCase()) ||
    String(p.codigo || '').toLowerCase().includes(busqueda.toLowerCase())
  );

  function actualizarCampo(e) {
    setFormulario({ ...formulario, [e.target.name]: e.target.value });
    setErrores({ ...errores, [e.target.name]: '' });
  }

  function abrirNuevo() {
    setEditando(null);
    setFormulario(FORMULARIO_VACIO);
    setErrores({});
    setErrorModal('');
    setMostrarModal(true);
  }

  function abrirEditar(producto) {
    setEditando(producto);
    setFormulario({
      codigo: producto.codigo,
      nombre: producto.nombre,
      categoria: producto.categoria,
      precio: producto.precio,
      precioOferta: producto.precioOferta ?? '',
      stock: producto.stock,
      stockCritico: producto.stockCritico,
    });
    setErrores({});
    setErrorModal('');
    setMostrarModal(true);
  }

  async function guardar(e) {
    e.preventDefault();
    const erroresEncontrados = validarProducto(formulario);
    setErrores(erroresEncontrados);
    if (Object.keys(erroresEncontrados).length > 0) return;

    const cuerpo = {
      codigo: String(formulario.codigo).trim(),
      nombre: String(formulario.nombre).trim(),
      categoria: formulario.categoria,
      precio: Number(formulario.precio),
      // Vacío = sin oferta (el PUT reemplaza el producto, así que se envía siempre).
      precioOferta: formulario.precioOferta === '' ? null : Number(formulario.precioOferta),
      stock: Number(formulario.stock),
      stockCritico: Number(formulario.stockCritico || 0),
      // Al editar se conservan la descripción e imagen actuales.
      descripcion: editando ? editando.descripcion : '',
      imagen: editando ? editando.imagen : '',
    };

    setGuardando(true);
    setErrorModal('');
    try {
      if (editando) await actualizarProducto(editando.id, cuerpo);
      else await crearProducto(cuerpo);
      setMostrarModal(false);
      recargar();
    } catch (err) {
      setErrorModal(err.message);
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarStock(producto, cantidad) {
    if (producto.stock + cantidad < 0) return;
    setOcupadoId(producto.id);
    setErrorAccion('');
    try {
      const inventario = await ajustarStock(
        producto.id,
        cantidad,
        cantidad > 0 ? 'AJUSTE_MANUAL_ENTRADA' : 'AJUSTE_MANUAL_SALIDA'
      );
      setDatos((previo) => ({
        ...previo,
        productos: previo.productos.map((p) =>
          p.id === producto.id ? { ...p, stock: inventario?.stockActual ?? p.stock + cantidad } : p
        ),
      }));
    } catch (err) {
      setErrorAccion(err.message);
    } finally {
      setOcupadoId(null);
    }
  }

  async function eliminar(producto) {
    if (!window.confirm(`¿Eliminar "${producto.nombre}"?`)) return;
    setOcupadoId(producto.id);
    setErrorAccion('');
    try {
      await eliminarProducto(producto.id);
      setDatos((previo) => ({
        ...previo,
        productos: previo.productos.filter((p) => p.id !== producto.id),
      }));
    } catch (err) {
      setErrorAccion(err.message);
    } finally {
      setOcupadoId(null);
    }
  }

  // Si la categoría del producto ya no está activa, igual se muestra en el select.
  const opcionesCategoria = categorias.map((c) => c.nombre);
  if (formulario.categoria && !opcionesCategoria.includes(formulario.categoria)) {
    opcionesCategoria.push(formulario.categoria);
  }

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1>Inventario</h1>
          <p>Catálogo, stock y umbrales críticos.</p>
        </div>
        {puedeEditar && (
          <Button onClick={abrirNuevo} disabled={cargando || !!error}>+ Nuevo producto</Button>
        )}
      </div>

      <EstadoCarga cargando={cargando} error={error} onReintentar={recargar} texto="Cargando inventario..." />

      {!cargando && !error && (
        <>
          {errorAccion && (
            <Alert variant="danger" dismissible onClose={() => setErrorAccion('')}>
              {errorAccion}
            </Alert>
          )}

          <Form.Control
            className="mb-3 admin-search"
            placeholder="Buscar por nombre o código..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />

          {productos.length === 0 ? (
            <p className="admin-empty">
              Aún no hay productos.{puedeEditar && ' Crea el primero con “+ Nuevo producto”.'}
            </p>
          ) : productosFiltrados.length === 0 ? (
            <p className="admin-empty">Ningún producto coincide con la búsqueda.</p>
          ) : (
            <div className="admin-table-wrap">
            <Table hover>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Nombre</th>
                  <th>Categoría</th>
                  <th>Precio</th>
                  <th>Stock</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {productosFiltrados.map((p) => (
                  <tr key={p.id}>
                    <td>{p.codigo}</td>
                    <td>{p.nombre}</td>
                    <td>{p.categoria}</td>
                    <td>
                      {formatoCLP(p.precio)}
                      {tieneOferta(p) && (
                        <div className="small text-danger">Oferta: {formatoCLP(p.precioOferta)}</div>
                      )}
                    </td>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        {puedeEditar && (
                          <Button
                            variant="outline-secondary"
                            size="sm"
                            onClick={() => cambiarStock(p, -1)}
                            disabled={ocupadoId === p.id || p.stock < 1}
                          >
                            −
                          </Button>
                        )}
                        <span className="fw-bold">{p.stock}</span>
                        {puedeEditar && (
                          <Button
                            variant="outline-secondary"
                            size="sm"
                            onClick={() => cambiarStock(p, 1)}
                            disabled={ocupadoId === p.id}
                          >
                            +
                          </Button>
                        )}
                        {p.stock <= p.stockCritico && <Badge bg="danger">Stock crítico</Badge>}
                      </div>
                    </td>
                    <td className="d-flex gap-2">
                      <Button variant="outline-secondary" size="sm" onClick={() => setDetalle(p)}>
                        Ver
                      </Button>
                      {puedeEditar && (
                        <>
                          <Button variant="outline-primary" size="sm" onClick={() => abrirEditar(p)} disabled={ocupadoId === p.id}>
                            Editar
                          </Button>
                          <Button variant="danger" size="sm" onClick={() => eliminar(p)} disabled={ocupadoId === p.id}>
                            Eliminar
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            </div>
          )}
        </>
      )}

      <Modal show={!!detalle} onHide={() => setDetalle(null)}>
        <Modal.Header closeButton>
          <Modal.Title>Detalle del producto</Modal.Title>
        </Modal.Header>
        {detalle && (
          <Modal.Body>
            {detalle.imagen && urlImagen(detalle.imagen) && (
              <img src={urlImagen(detalle.imagen)} alt={detalle.nombre} className="img-fluid rounded mb-3" style={{ maxHeight: 220 }} />
            )}
            <h2 className="h5">{detalle.nombre}</h2>
            <p className="text-body-secondary">{detalle.descripcion || 'Sin descripción.'}</p>
            <Table size="sm" className="mb-0">
              <tbody>
                <tr><th>Código</th><td>{detalle.codigo}</td></tr>
                <tr><th>Categoría</th><td>{detalle.categoria}</td></tr>
                <tr><th>Precio</th><td>{formatoCLP(detalle.precio)}</td></tr>
                <tr><th>Precio oferta</th><td>{tieneOferta(detalle) ? formatoCLP(detalle.precioOferta) : 'Sin oferta'}</td></tr>
                <tr><th>Stock</th><td>{detalle.stock}</td></tr>
                <tr><th>Stock crítico</th><td>{detalle.stockCritico}</td></tr>
              </tbody>
            </Table>
          </Modal.Body>
        )}
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setDetalle(null)}>Cerrar</Button>
        </Modal.Footer>
      </Modal>

      <Modal show={mostrarModal} onHide={() => setMostrarModal(false)}>
        <Form onSubmit={guardar} noValidate>
          <Modal.Header closeButton>
            <Modal.Title>{editando ? 'Editar producto' : 'Nuevo producto'}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {errorModal && <Alert variant="danger">{errorModal}</Alert>}
            <Form.Group className="mb-3">
              <Form.Label>Código</Form.Label>
              <Form.Control name="codigo" value={formulario.codigo} onChange={actualizarCampo} isInvalid={!!errores.codigo} />
              <Form.Control.Feedback type="invalid">{errores.codigo}</Form.Control.Feedback>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Nombre</Form.Label>
              <Form.Control name="nombre" value={formulario.nombre} onChange={actualizarCampo} isInvalid={!!errores.nombre} />
              <Form.Control.Feedback type="invalid">{errores.nombre}</Form.Control.Feedback>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Categoría</Form.Label>
              <Form.Select name="categoria" value={formulario.categoria} onChange={actualizarCampo} isInvalid={!!errores.categoria}>
                <option value="">Selecciona...</option>
                {opcionesCategoria.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Form.Select>
              <Form.Control.Feedback type="invalid">{errores.categoria}</Form.Control.Feedback>
            </Form.Group>
            <Row>
              <Col sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label htmlFor="precio">Precio</Form.Label>
                  <Form.Control id="precio" type="number" name="precio" value={formulario.precio} onChange={actualizarCampo} isInvalid={!!errores.precio} />
                  <Form.Control.Feedback type="invalid">{errores.precio}</Form.Control.Feedback>
                </Form.Group>
              </Col>
              <Col sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label htmlFor="precioOferta">Precio oferta (opcional)</Form.Label>
                  <Form.Control id="precioOferta" type="number" min="1" name="precioOferta" placeholder="Sin oferta"
                    value={formulario.precioOferta} onChange={actualizarCampo} isInvalid={!!errores.precioOferta} />
                  <Form.Control.Feedback type="invalid">{errores.precioOferta}</Form.Control.Feedback>
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col>
                <Form.Group className="mb-3">
                  <Form.Label>Stock</Form.Label>
                  <Form.Control type="number" name="stock" value={formulario.stock} onChange={actualizarCampo} isInvalid={!!errores.stock} />
                  <Form.Control.Feedback type="invalid">{errores.stock}</Form.Control.Feedback>
                </Form.Group>
              </Col>
              <Col>
                <Form.Group className="mb-3">
                  <Form.Label>Stock crítico</Form.Label>
                  <Form.Control type="number" name="stockCritico" value={formulario.stockCritico} onChange={actualizarCampo} isInvalid={!!errores.stockCritico} />
                  <Form.Control.Feedback type="invalid">{errores.stockCritico}</Form.Control.Feedback>
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setMostrarModal(false)}>Cancelar</Button>
            <Button type="submit" disabled={guardando}>{guardando ? 'Guardando...' : 'Guardar'}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
}
