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

export const obtenerSesionAdmin = () => {
  try {
    const sesion = JSON.parse(localStorage.getItem(AUTH_KEY));
    if (!sesion || !sesion.token) return null;
    if (sesion.expiraEn && Date.now() >= sesion.expiraEn) {
      localStorage.removeItem(AUTH_KEY);
      return null;
    }
    return sesion;
  } catch {
    return null;
  }
};

export const obtenerToken = () => obtenerSesionAdmin()?.token ?? null;

export const obtenerRol = () => obtenerSesionAdmin()?.rol ?? null;

export const esAdmin = () => obtenerRol() === 'ADMIN';

export const estaAutenticado = () => tienePermisoPanel(obtenerRol());

/** Guarda {token, usuario} de la respuesta del login, más el rol y la expiración. */
export function guardarSesionAdmin(respuesta) {
  const { token, usuario, expiresIn } = respuesta;
  const claims = leerClaims(token);
  let expiraEn = null;
  if (claims?.exp) expiraEn = claims.exp * 1000;
  else if (expiresIn) expiraEn = Date.now() + Number(expiresIn) * 1000;

  localStorage.setItem(
    AUTH_KEY,
    JSON.stringify({ token, usuario, rol: rolDeRespuesta(respuesta), expiraEn })
  );
}

export const cerrarSesionAdmin = () => localStorage.removeItem(AUTH_KEY);
