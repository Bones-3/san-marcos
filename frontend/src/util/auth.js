const AUTH_KEY = 'adminAuth';

/** Roles con acceso al panel de administración. */
const ROLES_PANEL = ['ADMIN', 'VENDEDOR'];

// El JWT trae role = "ADMIN" | "VENDEDOR" | "CLIENTE", pero el usuario de la
// respuesta trae tipoUsuario = "Administrador" | "Vendedor" | "Cliente".
const ROLES = {
  ADMIN: 'ADMIN',
  ADMINISTRADOR: 'ADMIN',
  VENDEDOR: 'VENDEDOR',
  CLIENTE: 'CLIENTE',
};

export const normalizarRol = (valor) => ROLES[String(valor ?? '').trim().toUpperCase()] ?? null;

/** Lee el payload del JWT sin validarlo (la validación la hace el backend). */
function leerClaims(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const relleno = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const bytes = Uint8Array.from(atob(relleno), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

/** Rol de una respuesta de POST /usuario/auth/login. */
export function rolDeRespuesta({ token, usuario } = {}) {
  return normalizarRol(leerClaims(token ?? '')?.role) ?? normalizarRol(usuario?.tipoUsuario);
}

export const tienePermisoPanel = (rol) => ROLES_PANEL.includes(rol);

/** Páginas del panel que puede abrir un VENDEDOR (solo lectura). */
export const RUTAS_VENDEDOR = ['/admin/inventario', '/admin/ordenes'];

/** true si el rol puede abrir esa ruta del panel; ADMIN puede todas. */
export function puedeVerRuta(rol, ruta) {
  if (rol === 'ADMIN') return true;
  if (rol !== 'VENDEDOR') return false;
  return RUTAS_VENDEDOR.some((permitida) => ruta === permitida || ruta.startsWith(`${permitida}/`));
}

const vencido = (instante) => Boolean(instante) && Date.now() >= instante;

/**
 * Sesión guardada. Si el token de acceso venció pero el refresh token sigue vigente, la sesión
 * se conserva: apiFetch recibirá un 401 y la renovará con POST /usuario/auth/refresh.
 */
export const obtenerSesionAdmin = () => {
  try {
    const sesion = JSON.parse(localStorage.getItem(AUTH_KEY));
    if (!sesion || !sesion.token) return null;
    const puedeRenovar = Boolean(sesion.refreshToken) && !vencido(sesion.refreshExpiraEn);
    if (vencido(sesion.expiraEn) && !puedeRenovar) {
      localStorage.removeItem(AUTH_KEY);
      return null;
    }
    return sesion;
  } catch {
    return null;
  }
};

export const obtenerToken = () => obtenerSesionAdmin()?.token ?? null;

export const obtenerRefreshToken = () => obtenerSesionAdmin()?.refreshToken ?? null;

export const obtenerRol = () => obtenerSesionAdmin()?.rol ?? null;

export const esAdmin = () => obtenerRol() === 'ADMIN';

export const estaAutenticado = () => tienePermisoPanel(obtenerRol());

/** true si hay cualquier sesión vigente (cliente o panel). */
export const haySesion = () => obtenerSesionAdmin() !== null;

/** Roles que pueden comprar en la tienda (POST /ordenes-venta). */
export const puedeComprar = (rol = obtenerRol()) => rol === 'CLIENTE' || rol === 'ADMIN';

/** Vencimiento en ms: el "exp" del JWT o, si no se puede leer, ahora + segundos. */
function calcularExpiracion(token, segundos) {
  const claims = leerClaims(token ?? '');
  if (claims?.exp) return claims.exp * 1000;
  return segundos ? Date.now() + Number(segundos) * 1000 : null;
}

/** Guarda {token, refreshToken, usuario} de la respuesta del login, más el rol y las expiraciones. */
export function guardarSesionAdmin(respuesta) {
  const { token, refreshToken = null, usuario, expiresIn, refreshExpiresIn } = respuesta;
  localStorage.setItem(
    AUTH_KEY,
    JSON.stringify({
      token,
      refreshToken,
      usuario,
      rol: rolDeRespuesta(respuesta),
      expiraEn: calcularExpiracion(token, expiresIn),
      refreshExpiraEn: refreshToken ? calcularExpiracion(refreshToken, refreshExpiresIn) : null,
    })
  );
}

/** Reemplaza los tokens de la sesión con la respuesta de POST /usuario/auth/refresh. */
export function actualizarTokens(respuesta) {
  const actual = obtenerSesionAdmin() ?? {};
  guardarSesionAdmin({
    ...respuesta,
    refreshToken: respuesta.refreshToken ?? actual.refreshToken ?? null,
    usuario: respuesta.usuario ?? actual.usuario,
  });
}

export const cerrarSesionAdmin = () => localStorage.removeItem(AUTH_KEY);
