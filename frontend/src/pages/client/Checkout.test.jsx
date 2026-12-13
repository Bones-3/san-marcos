import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { RutaCliente } from "../../components/auth/RutaCliente";
import Checkout from "./Checkout";
import CompraExitosa from "./CompraExitosa";
import CompraFallida from "./CompraFallida";
import { obtenerCarrito } from "../../util/carrito";

const PRODUCTOS = [
  { id: 1001, codigo: "ALM-001", nombre: "Alimento seco", categoria: "Alimento", precio: 42990, precioOferta: 37990, stock: 18 },
  { id: 1003, codigo: "ACC-001", nombre: "Correa", categoria: "Accesorios", precio: 8990, precioOferta: null, stock: 4 },
];

const ORDEN = {
  id: 77,
  estado: "Pagada",
  fecha: "2026-12-13T18:00:00",
  nombreCliente: "Ana Pérez",
  direccionEnvio: "Calle 1, Santiago, Región Metropolitana de Santiago",
  total: 84970,
  detalle: [
    { id: 1, productoId: 1001, nombreProducto: "Alimento seco", cantidad: 2, precioUnitario: 37990, subtotal: 75980 },
    { id: 2, productoId: 1003, nombreProducto: "Correa", cantidad: 1, precioUnitario: 8990, subtotal: 8990 },
  ],
};

const json = (datos, status = 200) => new Response(JSON.stringify(datos), { status });

function PantallaLogin() {
  const { state } = useLocation();
  return <p>Login (volver a {state?.desde?.pathname})</p>;
}

function renderEn(ruta) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/login" element={<PantallaLogin />} />
        <Route path="/carrito" element={<p>Carrito</p>} />
        <Route path="/compra-fallida" element={<CompraFallida />} />
        <Route element={<RutaCliente />}>
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/compra-exitosa/:id" element={<CompraExitosa />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

const iniciarSesionCliente = () =>
  localStorage.setItem("adminAuth", JSON.stringify({
    token: "t",
    rol: "CLIENTE",
    usuario: {
      nombre: "Ana", apellidos: "Pérez", correo: "ana@gmail.com",
      region: "Región Metropolitana de Santiago", comuna: "Santiago", direccion: "Calle 1",
    },
  }));

describe("Checkout", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("vsm_carrito", JSON.stringify([{ id: 1001, cantidad: 2 }, { id: 1003, cantidad: 1 }]));
    vi.stubGlobal("fetch", vi.fn((url, opciones) =>
      Promise.resolve(opciones?.method === "POST" ? json(ORDEN, 201) : json(PRODUCTOS))));
  });

  afterEach(() => vi.unstubAllGlobals());

  it("sin sesión redirige al login recordando volver al checkout", () => {
    renderEn("/checkout");
    expect(screen.getByText("Login (volver a /checkout)")).toBeInTheDocument();
  });

  it("precarga los datos de la sesión y muestra el total con precios de oferta", async () => {
    iniciarSesionCliente();
    renderEn("/checkout");

    expect(await screen.findByLabelText("Nombre completo")).toHaveValue("Ana Pérez");
    expect(screen.getByLabelText("Correo electrónico")).toHaveValue("ana@gmail.com");
    // 2 × 37.990 + 1 × 8.990
    expect(screen.getByRole("button", { name: /Confirmar y pagar \$84\.970/ })).toBeInTheDocument();
  });

  it("muestra errores bajo los campos y no llama a la API si faltan datos", async () => {
    iniciarSesionCliente();
    renderEn("/checkout");
    const direccion = await screen.findByLabelText("Dirección");
    await userEvent.clear(direccion);
    await userEvent.click(screen.getByRole("button", { name: /Confirmar y pagar/ }));

    expect(screen.getByText("La dirección es obligatoria.")).toBeInTheDocument();
    expect(fetch.mock.calls.some(([, o]) => o?.method === "POST")).toBe(false);
  });

  it("al confirmar envía la orden, vacía el carrito y muestra la compra exitosa", async () => {
    iniciarSesionCliente();
    renderEn("/checkout");
    await userEvent.click(await screen.findByRole("button", { name: /Confirmar y pagar/ }));

    expect(await screen.findByText("¡Compra realizada con éxito!")).toBeInTheDocument();
    expect(screen.getByText("#77")).toBeInTheDocument();
    expect(obtenerCarrito()).toEqual([]);

    const [, post] = fetch.mock.calls.find(([, o]) => o?.method === "POST");
    expect(JSON.parse(post.body)).toEqual({
      items: [{ productoId: 1001, cantidad: 2 }, { productoId: 1003, cantidad: 1 }],
      nombreCliente: "Ana Pérez",
      region: "Región Metropolitana de Santiago",
      comuna: "Santiago",
      direccion: "Calle 1",
    });
  });

  it("si no hay stock (409) muestra el mensaje del backend y no vacía el carrito", async () => {
    fetch.mockImplementation((url, opciones) =>
      Promise.resolve(opciones?.method === "POST"
        ? json({ message: "Stock insuficiente para: Correa (pedido: 1, disponible: 0)" }, 409)
        : json(PRODUCTOS)));
    iniciarSesionCliente();
    renderEn("/checkout");
    await userEvent.click(await screen.findByRole("button", { name: /Confirmar y pagar/ }));

    expect(await screen.findByText("Stock insuficiente para: Correa (pedido: 1, disponible: 0)")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Volver al carrito" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
    expect(obtenerCarrito()).toHaveLength(2);
  });
});
