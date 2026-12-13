import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import PrecioProducto from "./PrecioProducto";
import { precioVenta, tieneOferta } from "../../util/formato";

describe("PrecioProducto", () => {
  it("muestra solo el precio normal si no hay oferta", () => {
    const { container } = render(<PrecioProducto producto={{ precio: 8990, precioOferta: null }} />);
    expect(screen.getByText("$8.990")).toBeInTheDocument();
    expect(container.querySelector("del")).toBeNull();
  });

  it("con oferta tacha el precio normal y destaca la oferta con el descuento", () => {
    const { container } = render(<PrecioProducto producto={{ precio: 10000, precioOferta: 7500 }} />);
    expect(container.querySelector("del")).toHaveTextContent("$10.000");
    expect(screen.getByText("$7.500")).toHaveClass("text-danger");
    expect(screen.getByText("-25%")).toBeInTheDocument();
  });
});

describe("precios de oferta", () => {
  it("usa la oferta solo si es menor al precio normal", () => {
    expect(tieneOferta({ precio: 100, precioOferta: 80 })).toBe(true);
    expect(tieneOferta({ precio: 100, precioOferta: null })).toBe(false);
    expect(tieneOferta({ precio: 100, precioOferta: 120 })).toBe(false);
    expect(precioVenta({ precio: 100, precioOferta: 80 })).toBe(80);
    expect(precioVenta({ precio: 100 })).toBe(100);
  });
});
