import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { AdminLayout } from "../../layouts/AdminLayout";
import OrdenesVenta from "./OrdenesVenta";
import Inventario from "./Inventario";
import Usuarios from "./Usuarios";

const ORDENES = [
  {
    id: 12, usuarioId: 7, correoCliente: "ana@gmail.com", nombreCliente: "Ana Pérez",
    direccionEnvio: "Calle 1, Santiago, RM", total: 46980, estado: "Pagada", fecha: "2026-12-13T18:00:00",
    detalle: [
      { id: 1, productoId: 1001, nombreProducto: "Alimento seco", cantidad: 1, precioUnitario: 37990, subtotal: 37990 },
      { id: 2, productoId: 1003, nombreProducto: "Correa", cantidad: 1, precioUnitario: 8990, subtotal: 8990 },
    ],
  },
];
const PRODUCTOS = [
  { id: 1001, codigo: "ALM-001", nombre: "Alimento seco", categoria: "Alimento", precio: 42990, precioOferta: 37990, stock: 18, stockCritico: 4 },
];
const CATEGORIAS = [{ id: 1, nombre: "Alimento", cantidadProductos: 1 }];
const USUARIOS = [{ id: 7, run: "190110222", nombre: "Ana", apellidos: "Pérez", correo: "ana@gmail.com", tipoUsuario: "Cliente", estadoUsuario: true }];

const json = (datos, status = 200) => new Response(JSON.stringify(datos), { status });

/** Responde según la ruta pedida. */
function apiFalsa(url, opciones = {}) {
  const ruta = url.replace(/^.*\/api\/v1/, "");
  if (opciones.method === "PUT") return Promise.resolve(json({ ...PRODUCTOS[0], ...JSON.parse(opciones.body) }));
  if (ruta.startsWith("/ordenes-venta/usuario/7")) return Promise.resolve(json(ORDENES));
  if (ruta.startsWith("/ordenes-venta")) return Promise.resolve(json(ORDENES));
  if (ruta.startsWith("/productos")) return Promise.resolve(json(PRODUCTOS));
  if (ruta.startsWith("/categorias")) return Promise.resolve(json(CATEGORIAS));
  if (ruta.startsWith("/usuario/usuarios/all")) return Promise.resolve(json(USUARIOS));
  return Promise.resolve(json({}, 404));
}

const sesion = (rol) => localStorage.setItem("adminAuth", JSON.stringify({ token: "t", rol, usuario: { nombre: "Test" } }));

function renderPanel(ruta) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="ordenes" element={<OrdenesVenta />} />
          <Route path="inventario" element={<Inventario />} />
          <Route path="usuarios" element={<Usuarios />} />
          <Route path="reposiciones" element={<p>Reposiciones</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe("Panel de administración", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal("fetch", vi.fn(apiFalsa));
  });

  afterEach(() => vi.unstubAllGlobals());

  it("el VENDEDOR ve Órdenes de venta en el sidebar pero no Reposiciones", async () => {
    sesion("VENDEDOR");
    renderPanel("/admin/ordenes");
    const nav = screen.getByRole("list");
    expect(within(nav).getByRole("link", { name: /Órdenes de venta/ })).toBeInTheDocument();
    expect(within(nav).queryByRole("link", { name: /Reposiciones/ })).not.toBeInTheDocument();
    expect(await screen.findByText("Ana Pérez")).toBeInTheDocument();
  });

  it("el VENDEDOR que abre /admin/reposiciones es enviado a Inventario", async () => {
    sesion("VENDEDOR");
    renderPanel("/admin/reposiciones");
    expect(screen.queryByText("Reposiciones", { selector: "p" })).not.toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Inventario" })).toBeInTheDocument();
  });

  it("Órdenes de venta: 'Ver detalle' abre el modal con productos y total", async () => {
    sesion("ADMIN");
    renderPanel("/admin/ordenes");
    await userEvent.click(await screen.findByRole("button", { name: "Ver detalle" }));

    const modal = await screen.findByRole("dialog");
    expect(within(modal).getByText("Orden de venta #12")).toBeInTheDocument();
    expect(within(modal).getByText("Correa")).toBeInTheDocument();
    expect(within(modal).getByText("$46.980")).toBeInTheDocument();
  });

  it("el VENDEDOR no ve botones de crear, editar ni eliminar en Inventario", async () => {
    sesion("VENDEDOR");
    renderPanel("/admin/inventario");
    expect(await screen.findByText("ALM-001")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Nuevo producto/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Editar" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Eliminar" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ver" })).toBeInTheDocument();
  });

  it("el ADMIN edita el precio de oferta y se envía en el PUT", async () => {
    sesion("ADMIN");
    renderPanel("/admin/inventario");
    await userEvent.click(await screen.findByRole("button", { name: "Editar" }));

    const oferta = screen.getByLabelText("Precio oferta (opcional)");
    expect(oferta).toHaveValue(37990);
    await userEvent.clear(oferta);
    await userEvent.type(oferta, "50000");
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByText("Debe ser menor al precio normal.")).toBeInTheDocument();

    await userEvent.clear(oferta);
    await userEvent.type(oferta, "35990");
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

    const [, put] = fetch.mock.calls.find(([, o]) => o?.method === "PUT");
    expect(JSON.parse(put.body).precioOferta).toBe(35990);
  });

  it("Usuarios: 'Ver perfil' muestra los datos y el historial de compras", async () => {
    sesion("ADMIN");
    renderPanel("/admin/usuarios");
    await userEvent.click(await screen.findByRole("button", { name: "Ver perfil" }));

    const modal = await screen.findByRole("dialog");
    expect(within(modal).getByText("ana@gmail.com")).toBeInTheDocument();
    expect(await within(modal).findByText("Orden #12")).toBeInTheDocument();
    expect(fetch.mock.calls.some(([url]) => url.endsWith("/ordenes-venta/usuario/7"))).toBe(true);
  });
});
