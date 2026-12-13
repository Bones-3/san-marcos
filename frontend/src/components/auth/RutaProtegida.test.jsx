import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { RutaProtegida } from "./RutaProtegida";
import { AdminLayout } from "../../layouts/AdminLayout";

const iniciarSesionComo = (rol) =>
  localStorage.setItem("adminAuth", JSON.stringify({ token: "token-prueba", rol, usuario: { nombre: "Prueba" } }));

/** Mismo árbol que App.jsx: RutaProtegida → AdminLayout → páginas. */
function renderEn(ruta) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/login-admin" element={<p>Pantalla de login</p>} />
        <Route element={<RutaProtegida />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="usuarios" element={<p>Contenido solo admin</p>} />
            <Route path="inventario" element={<p>Contenido inventario</p>} />
          </Route>
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe("RutaProtegida", () => {
  beforeEach(() => localStorage.clear());

  it("sin sesión redirige al login", () => {
    renderEn("/admin/usuarios");
    expect(screen.getByText("Pantalla de login")).toBeInTheDocument();
    expect(screen.queryByText("Contenido solo admin")).not.toBeInTheDocument();
  });

  it("con sesión de CLIENTE también redirige al login", () => {
    iniciarSesionComo("CLIENTE");
    renderEn("/admin/inventario");
    expect(screen.getByText("Pantalla de login")).toBeInTheDocument();
  });

  it("con rol VENDEDOR no deja entrar a una ruta solo de admin", () => {
    iniciarSesionComo("VENDEDOR");
    renderEn("/admin/usuarios");
    expect(screen.queryByText("Contenido solo admin")).not.toBeInTheDocument();
    expect(screen.getByText("Contenido inventario")).toBeInTheDocument();
  });

  it("con rol ADMIN muestra el contenido", () => {
    iniciarSesionComo("ADMIN");
    renderEn("/admin/usuarios");
    expect(screen.getByText("Contenido solo admin")).toBeInTheDocument();
  });

  it("con una sesión vencida redirige al login", () => {
    localStorage.setItem("adminAuth", JSON.stringify({ token: "t", rol: "ADMIN", expiraEn: Date.now() - 1000 }));
    renderEn("/admin/usuarios");
    expect(screen.getByText("Pantalla de login")).toBeInTheDocument();
  });
});
