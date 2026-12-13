import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { apiFetch, API_URL } from "./api";
import { guardarSesionAdmin, obtenerSesionAdmin } from "./auth";

const json = (datos, status = 200) => new Response(datos === null ? null : JSON.stringify(datos), { status });

/** JWT sin firma válida (el frontend solo lee el payload). */
const jwt = (payload) =>
  `x.${btoa(JSON.stringify(payload)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_")}.y`;

const ahoraSeg = () => Math.floor(Date.now() / 1000);
const ACCESO_VENCIDO = jwt({ sub: "ana@gmail.com", role: "CLIENTE", exp: ahoraSeg() - 60 });
const ACCESO_NUEVO = jwt({ sub: "ana@gmail.com", role: "CLIENTE", exp: ahoraSeg() + 3600 });
const REFRESH = jwt({ sub: "ana@gmail.com", type: "refresh", exp: ahoraSeg() + 7 * 24 * 3600 });
const REFRESH_NUEVO = jwt({ sub: "ana@gmail.com", type: "refresh", exp: ahoraSeg() + 7 * 24 * 3600 + 10 });

const esRefresh = (url) => url === `${API_URL}/usuario/auth/refresh`;

describe("renovación del token (refresh token)", () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, "", "/login"); // evita la navegación real de jsdom al cerrar sesión
    vi.stubGlobal("fetch", vi.fn());
    guardarSesionAdmin({ token: ACCESO_VENCIDO, refreshToken: REFRESH, usuario: { nombre: "Ana" } });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("guarda el refreshToken en la misma sesión y la conserva aunque venza el token de acceso", () => {
    const sesion = obtenerSesionAdmin();
    expect(sesion.refreshToken).toBe(REFRESH);
    expect(sesion.rol).toBe("CLIENTE");
    expect(sesion.expiraEn).toBeLessThan(Date.now());
  });

  it("ante un 401 renueva el token una vez y repite la petición original", async () => {
    fetch.mockImplementation(async (url, opciones) => {
      if (esRefresh(url)) return json({ token: ACCESO_NUEVO, refreshToken: REFRESH_NUEVO, usuario: { nombre: "Ana" } });
      return opciones.headers.Authorization === `Bearer ${ACCESO_NUEVO}` ? json([{ id: 1 }]) : json(null, 401);
    });

    await expect(apiFetch("/ordenes-venta/mias")).resolves.toEqual([{ id: 1 }]);

    expect(fetch).toHaveBeenCalledTimes(3); // original (401) → refresh → reintento
    const [, refresh] = fetch.mock.calls[1];
    expect(JSON.parse(refresh.body)).toEqual({ refreshToken: REFRESH });
    expect(fetch.mock.calls[2][1].headers.Authorization).toBe(`Bearer ${ACCESO_NUEVO}`);

    const sesion = obtenerSesionAdmin();
    expect(sesion.token).toBe(ACCESO_NUEVO);
    expect(sesion.refreshToken).toBe(REFRESH_NUEVO);
    expect(sesion.usuario).toEqual({ nombre: "Ana" });
  });

  it("si el refresh falla cierra la sesión y no repite la petición", async () => {
    fetch.mockImplementation(async (url) => (esRefresh(url) ? json({ message: "Refresh token inválido" }, 401) : json(null, 401)));

    await expect(apiFetch("/ordenes-venta/mias")).rejects.toMatchObject({ status: 401 });

    expect(fetch).toHaveBeenCalledTimes(2); // original → refresh fallido
    expect(localStorage.getItem("adminAuth")).toBeNull();
  });

  it("intenta renovar solo una vez: si el reintento vuelve a dar 401 cierra la sesión", async () => {
    fetch.mockImplementation(async (url) =>
      esRefresh(url) ? json({ token: ACCESO_NUEVO, refreshToken: REFRESH_NUEVO }) : json(null, 401));

    await expect(apiFetch("/usuario/auth/me")).rejects.toMatchObject({ status: 401 });

    expect(fetch.mock.calls.filter(([url]) => esRefresh(url))).toHaveLength(1);
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(localStorage.getItem("adminAuth")).toBeNull();
  });

  it("varias peticiones con 401 al mismo tiempo comparten un solo refresh", async () => {
    fetch.mockImplementation(async (url, opciones) => {
      if (esRefresh(url)) return json({ token: ACCESO_NUEVO, refreshToken: REFRESH_NUEVO });
      return opciones.headers.Authorization === `Bearer ${ACCESO_NUEVO}` ? json({ ok: true }) : json(null, 401);
    });

    await Promise.all([apiFetch("/productos"), apiFetch("/categorias"), apiFetch("/ordenes-venta/mias")]);

    expect(fetch.mock.calls.filter(([url]) => esRefresh(url))).toHaveLength(1);
  });

  it("en el login (auth: false) un 401 no intenta renovar", async () => {
    fetch.mockResolvedValue(json({ message: "Credenciales incorrectas" }, 401));

    await expect(
      apiFetch("/usuario/auth/login", { method: "POST", body: {}, auth: false, redirigirSi401: false })
    ).rejects.toMatchObject({ status: 401 });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(obtenerSesionAdmin()).not.toBeNull();
  });

  it("si también venció el refresh token la sesión se descarta", () => {
    const vencido = jwt({ sub: "ana@gmail.com", type: "refresh", exp: ahoraSeg() - 1 });
    guardarSesionAdmin({ token: ACCESO_VENCIDO, refreshToken: vencido });
    expect(obtenerSesionAdmin()).toBeNull();
  });
});
