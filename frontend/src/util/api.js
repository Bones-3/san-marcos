import { actualizarTokens, cerrarSesionAdmin, obtenerRefreshToken, obtenerToken } from './auth';
import { guardarProductos, obtenerProductos } from '../data/productos';

export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api/v1').replace(/\/+$/, '');

const RUTA_LOGIN_ADMIN = '/login-admin';
const RUTA_LOGIN_CLIENTE = '/login';

const MENSAJES_POR_ESTADO = {
  400: 'La solicitud no es válida.',
  401: 'Tu sesión expiró o no es válida. Inicia sesión nuevamente.',
  403: 'No tienes permisos para realizar esta acción.',
  404: 'No se encontró el recurso solicitado.',
  409: 'El registro ya existe o está siendo utilizado.',
  500: 'Error interno del servidor.',
};

export class ApiError extends Error {
  constructor(mensaje, status = 0, datos = null) {
    super(mensaje);
    this.name = 'ApiError';
    this.status = status;
    this.datos = datos;
  }
}

async function leerCuerpo(respuesta) {
  if (respuesta.status === 204) return null;
  const texto = await respuesta.text();
  if (!texto) return null;
  try {
    return JSON.parse(texto);
  } catch {
    return texto;
  }
}

/** Renovación en curso: si varias peticiones reciben 401 a la vez, comparten un solo refresh. */
let renovacionEnCurso = null;

/**
 * Pide un token nuevo con el refresh token guardado. Devuelve true si se renovó.
 * Usa fetch directo (no apiFetch) para no entrar en un ciclo de 401.
 */
export function renovarToken() {
  const refreshToken = obtenerRefreshToken();
  if (!refreshToken) return Promise.resolve(false);

  renovacionEnCurso ??= (async () => {
    try {
      const respuesta = await fetch(`${API_URL}/usuario/auth/refresh`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!respuesta.ok) return false;
      const datos = await leerCuerpo(respuesta);
      if (!datos?.token) return false;
      actualizarTokens(datos);
      return true;
    } catch {
      return false;
    } finally {
      renovacionEnCurso = null;
    }
  })();
  return renovacionEnCurso;
}

/**
 * Llamada base a la API.
 * - auth: agrega "Authorization: Bearer <token>" si hay sesión.
 * - Si una petición autenticada responde 401, intenta UNA vez renovar el token con el refresh
 *   token y repite la petición original.
 * - redirigirSi401: si no se pudo renovar, cierra la sesión y redirige al login: /login-admin desde el
 *   panel y /login desde la tienda (se desactiva en el login, donde 401 significa credenciales incorrectas).
 */
export function apiFetch(ruta, opciones = {}) {
  return ejecutar(ruta, opciones, false);
}

async function ejecutar(ruta, opciones, esReintento) {
  const { method = 'GET', body, auth = true, redirigirSi401 = true } = opciones;
  const headers = { Accept: 'application/json', 'Content-Type': 'application/json' };
  const token = auth ? obtenerToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.');
  }

  const datos = await leerCuerpo(respuesta);
  if (respuesta.ok) return datos;

  if (respuesta.status === 401 && token && !esReintento && (await renovarToken())) {
    return ejecutar(ruta, opciones, true);
  }

  if (respuesta.status === 401 && redirigirSi401) {
    cerrarSesionAdmin();
    const { pathname } = window.location;
    const login = pathname.startsWith('/admin') ? RUTA_LOGIN_ADMIN : RUTA_LOGIN_CLIENTE;
    if (pathname !== RUTA_LOGIN_ADMIN && pathname !== RUTA_LOGIN_CLIENTE) window.location.assign(login);
  }

  const mensajeBackend = datos && typeof datos === 'object' ? datos.message : null;
  throw new ApiError(
    mensajeBackend || MENSAJES_POR_ESTADO[respuesta.status] || `Error ${respuesta.status}`,
    respuesta.status,
    datos
  );
}

/** Lista de una respuesta HAL: _embedded.usuarioResponseList (o el primer arreglo de _embedded). */
export function extraerListaHal(datos, clave = 'usuarioResponseList') {
  if (Array.isArray(datos)) return datos;
  const embebido = datos?._embedded;
  if (!embebido) return [];
  if (Array.isArray(embebido[clave])) return embebido[clave];
  return Object.values(embebido).find(Array.isArray) ?? [];
}

/* ---------- Autenticación ---------- */

export const iniciarSesion = (correo, clave) =>
  apiFetch('/usuario/auth/login', {
    method: 'POST',
    body: { correo, clave },
    auth: false,
    redirigirSi401: false,
  });

export const registrarUsuario = (datos) =>
  apiFetch('/usuario/auth/register', { method: 'POST', body: datos, auth: false, redirigirSi401: false });

export const obtenerPerfil = () => apiFetch('/usuario/auth/me');

/* ---------- Productos (GET público) ---------- */

/**
 * El carrito sigue en localStorage y busca los productos con obtenerProductos(),
 * así que cada lectura del catálogo actualiza esa copia local.
 */
function sincronizarCatalogoLocal(lista) {
  try {
    guardarProductos(lista);
    window.dispatchEvent(new StorageEvent('storage', { key: 'vsm_productos' }));
  } catch {
    // Si localStorage no está disponible el catálogo igual se muestra.
  }
}

export async function listarProductos() {
  const lista = (await apiFetch('/productos', { auth: false })) ?? [];
  sincronizarCatalogoLocal(lista);
  return lista;
}

export async function obtenerProducto(id) {
  const producto = await apiFetch(`/productos/${encodeURIComponent(id)}`, { auth: false });
  const otros = obtenerProductos().filter((p) => p.id !== producto.id);
  sincronizarCatalogoLocal([...otros, producto]);
  return producto;
}

export const crearProducto = (datos) => apiFetch('/productos', { method: 'POST', body: datos });

export const actualizarProducto = (id, datos) => apiFetch(`/productos/${id}`, { method: 'PUT', body: datos });

export const eliminarProducto = (id) => apiFetch(`/productos/${id}`, { method: 'DELETE' });

/** "cantidad" es un delta: +1 suma, -1 resta. */
export const ajustarStock = (productoId, cantidad, motivo = 'AJUSTE_MANUAL') =>
  apiFetch(`/inventario/producto/${productoId}/stock`, { method: 'PATCH', body: { cantidad, motivo } });

export const listarMovimientos = (productoId) => apiFetch(`/inventario/producto/${productoId}/movimientos`);

/* ---------- Categorías ---------- */

export const listarCategorias = async () => (await apiFetch('/categorias', { auth: false })) ?? [];

export const crearCategoria = (nombre) => apiFetch('/categorias', { method: 'POST', body: { nombre } });

export const actualizarCategoria = (id, nombre) => apiFetch(`/categorias/${id}`, { method: 'PUT', body: { nombre } });

export const eliminarCategoria = (id) => apiFetch(`/categorias/${id}`, { method: 'DELETE' });

/* ---------- Reposiciones ---------- */

export const listarReposiciones = async () => (await apiFetch('/reposiciones')) ?? [];

export const crearReposicion = (productoId, cantidad) =>
  apiFetch('/reposiciones', { method: 'POST', body: { productoId, cantidad } });

export const recibirReposicion = (id) => apiFetch(`/reposiciones/${id}/recibir`, { method: 'PATCH' });

export const cancelarReposicion = (id) => apiFetch(`/reposiciones/${id}/cancelar`, { method: 'PATCH' });

/* ---------- Órdenes de venta ---------- */

/** items: [{ productoId, cantidad }]; envio: { nombreCliente, region, comuna, direccion }. */
export const crearOrdenVenta = (items, envio) =>
  apiFetch('/ordenes-venta', { method: 'POST', body: { items, ...envio } });

export const listarMisOrdenes = async () => (await apiFetch('/ordenes-venta/mias')) ?? [];

/** ADMIN y VENDEDOR. */
export const listarOrdenesVenta = async () => (await apiFetch('/ordenes-venta')) ?? [];

/** Historial de compras de un usuario (ADMIN). */
export const listarOrdenesUsuario = async (usuarioId) =>
  (await apiFetch(`/ordenes-venta/usuario/${encodeURIComponent(usuarioId)}`)) ?? [];

/* ---------- Reportes ---------- */

export const obtenerResumenDashboard = () => apiFetch('/dashboard/resumen');

export const obtenerReporteInventario = () => apiFetch('/reportes/inventario');

/* ---------- Usuarios ---------- */

export const listarUsuarios = async () => extraerListaHal(await apiFetch('/usuario/usuarios/all'));

export const contarUsuarios = async () => (await apiFetch('/usuario/usuarios/count'))?.cantidad ?? 0;

export const eliminarUsuario = (id) => apiFetch(`/usuario/usuarios/${id}`, { method: 'DELETE' });

export const cambiarEstadoUsuario = (id, estadoUsuario) =>
  apiFetch(`/usuario/usuarios/${id}/estado`, { method: 'PATCH', body: { estadoUsuario } });
