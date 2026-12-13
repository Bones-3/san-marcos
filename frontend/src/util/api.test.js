import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { apiFetch, ApiError, API_URL, extraerListaHal } from "./api";

const respuestaJson = (datos, status = 200) =>
  new Response(datos === null ? null : JSON.stringify(datos), { status });

describe("apiFetch", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => vi.unstubAllGlobals());

  it("agrega 'Authorization: Bearer <token>' cuando hay sesión", async () => {
    localStorage.setItem("adminAuth", JSON.stringify({ token: "abc123", rol: "ADMIN" }));
    fetch.mockResolvedValue(respuestaJson({ ok: true }));

    const datos = await apiFetch("/productos");

    expect(datos).toEqual({ ok: true });
    const [url, opciones] = fetch.mock.calls[0];
    expect(url).toBe(`${API_URL}/productos`);
    expect(opciones.headers.Authorization).toBe("Bearer abc123");
  });

  it("no agrega Authorization si no hay sesión o si auth es false", async () => {
    fetch.mockImplementation(async () => respuestaJson([]));
    await apiFetch("/productos");
    expect(fetch.mock.calls[0][1].headers.Authorization).toBeUndefined();

    localStorage.setItem("adminAuth", JSON.stringify({ token: "abc123", rol: "ADMIN" }));
    await apiFetch("/productos", { auth: false });
    expect(fetch.mock.calls[1][1].headers.Authorization).toBeUndefined();
  });

  it("envía el body como JSON con el método indicado", async () => {
    fetch.mockResolvedValue(respuestaJson({ id: 1 }, 201));
    await apiFetch("/categorias", { method: "POST", body: { nombre: "Gatos" } });

    const [, opciones] = fetch.mock.calls[0];
    expect(opciones.method).toBe("POST");
    expect(opciones.body).toBe(JSON.stringify({ nombre: "Gatos" }));
  });

  it("lanza ApiError con el mensaje del backend y el status", async () => {
    fetch.mockResolvedValue(respuestaJson({ message: "Stock insuficiente" }, 409));

    const error = await apiFetch("/ordenes-venta", { method: "POST", body: {} }).catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(409);
    expect(error.message).toBe("Stock insuficiente");
  });

  it("usa un mensaje por defecto si el backend no envía uno", async () => {
    fetch.mockResolvedValue(respuestaJson(null, 403));
    await expect(apiFetch("/usuario/usuarios/all")).rejects.toThrow("No tienes permisos");
  });

  it("lanza un error de conexión si fetch falla", async () => {
    fetch.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(apiFetch("/productos")).rejects.toThrow("No se pudo conectar con el servidor");
  });

  it("ante un 401 cierra la sesión", async () => {
    localStorage.setItem("adminAuth", JSON.stringify({ token: "vencido", rol: "ADMIN" }));
    window.history.pushState({}, "", "/login-admin"); // evita la navegación real en jsdom
    fetch.mockResolvedValue(respuestaJson(null, 401));

    await expect(apiFetch("/dashboard/resumen")).rejects.toMatchObject({ status: 401 });
    expect(localStorage.getItem("adminAuth")).toBeNull();
  });
});

describe("extraerListaHal", () => {
  it("devuelve el arreglo de _embedded o el arreglo tal cual", () => {
    expect(extraerListaHal([1, 2])).toEqual([1, 2]);
    expect(extraerListaHal({ _embedded: { usuarioResponseList: [{ id: 1 }] } })).toEqual([{ id: 1 }]);
    expect(extraerListaHal({ _embedded: { otraLista: [{ id: 2 }] } })).toEqual([{ id: 2 }]);
    expect(extraerListaHal({})).toEqual([]);
  });
});
