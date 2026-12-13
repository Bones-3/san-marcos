import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Login from "./Login";

const renderLogin = () =>
  render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>
  );

describe("Login del cliente", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => vi.unstubAllGlobals());

  it("muestra los mensajes de error si se envía vacío y no llama a la API", async () => {
    renderLogin();
    await userEvent.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(screen.getByText("El correo es obligatorio.")).toBeInTheDocument();
    expect(screen.getByText("La contraseña es obligatoria.")).toBeInTheDocument();
    expect(screen.getByLabelText("Correo electrónico")).toHaveClass("is-invalid");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("muestra el error de dominio con un correo no permitido", async () => {
    renderLogin();
    await userEvent.type(screen.getByLabelText("Correo electrónico"), "victor@hotmail.com");
    await userEvent.type(screen.getByLabelText("Contraseña"), "1234");
    await userEvent.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(screen.getByText(/Solo se permiten correos/)).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("muestra 'Correo o contraseña incorrectos' si el backend responde 401", async () => {
    fetch.mockResolvedValue(new Response(JSON.stringify({ message: "Credenciales inválidas" }), { status: 401 }));
    renderLogin();
    await userEvent.type(screen.getByLabelText("Correo electrónico"), "victor@duoc.cl");
    await userEvent.type(screen.getByLabelText("Contraseña"), "1234");
    await userEvent.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(await screen.findByText("Correo o contraseña incorrectos.")).toBeInTheDocument();
  });
});
