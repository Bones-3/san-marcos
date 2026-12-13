import { describe, it, expect } from "vitest";
import {
  validarCorreo,
  validarRun,
  validarLogin,
  validarContacto,
  validarRegistroUsuario,
  validarCheckout,
} from "./validaciones";

describe("validarCheckout", () => {
  const valido = {
    nombre: "Ana Pérez",
    correo: "ana@gmail.com",
    region: "Región Metropolitana de Santiago",
    comuna: "Santiago",
    direccion: "Calle 1",
  };

  it("no devuelve errores con datos válidos", () => {
    expect(validarCheckout(valido)).toEqual({});
  });

  it("marca todos los campos vacíos", () => {
    const vacio = { nombre: " ", correo: "", region: "", comuna: "", direccion: "" };
    expect(Object.keys(validarCheckout(vacio)).sort()).toEqual(["comuna", "correo", "direccion", "nombre", "region"]);
  });

  it("acepta el largo máximo y rechaza uno más", () => {
    expect(validarCheckout({ ...valido, nombre: "a".repeat(150), direccion: "b".repeat(190) })).toEqual({});
    const errores = validarCheckout({ ...valido, nombre: "a".repeat(151), direccion: "b".repeat(191) });
    expect(errores.nombre).toBe("Máximo 150 caracteres.");
    expect(errores.direccion).toBe("Máximo 190 caracteres.");
  });
});

describe("validarCorreo", () => {
  // POSITIVO
  it("acepta un correo con dominio permitido", () => {
    expect(validarCorreo("victor@duoc.cl")).toBe("");
    expect(validarCorreo("profe@profesor.duoc.cl")).toBe("");
    expect(validarCorreo("cliente@gmail.com")).toBe("");
  });

  // ERROR
  it("rechaza un correo con dominio no permitido", () => {
    expect(validarCorreo("victor@hotmail.com")).not.toBe("");
  });

  it("rechaza correo vacío, mal formado o demasiado largo", () => {
    expect(validarCorreo("")).toBe("El correo es obligatorio.");
    expect(validarCorreo("sin-arroba")).toBe("Ingresa un correo válido.");
    expect(validarCorreo(`${"a".repeat(92)}@gmail.com`)).toBe("Máximo 100 caracteres.");
  });
});

describe("validarRun", () => {
  it("acepta un RUN válido sin puntos ni guion", () => {
    expect(validarRun("190110222")).toBe(true);
  });

  // ERROR
  it("rechaza RUN con formato o dígito verificador incorrecto", () => {
    expect(validarRun("19.011.022-2")).toBe(false);
    expect(validarRun("ABC12345")).toBe(false);
    expect(validarRun("190110223")).toBe(false);
    expect(validarRun("")).toBe(false);
  });
});

describe("validarLogin", () => {
  it("no devuelve errores con datos válidos", () => {
    expect(validarLogin({ correo: "victor@duoc.cl", clave: "1234" })).toEqual({});
  });

  it("marca correo y clave cuando están vacíos", () => {
    const errores = validarLogin({ correo: "", clave: "" });
    expect(errores.correo).toBe("El correo es obligatorio.");
    expect(errores.clave).toBe("La contraseña es obligatoria.");
  });

  it("respeta el largo de la contraseña (4 a 10 caracteres)", () => {
    expect(validarLogin({ correo: "a@gmail.com", clave: "1234567890" })).toEqual({});
    expect(validarLogin({ correo: "a@gmail.com", clave: "12345678901" }).clave).toMatch(/entre 4 y 10/);
    expect(validarLogin({ correo: "a@gmail.com", clave: "123" }).clave).toMatch(/entre 4 y 10/);
  });
});

describe("validarContacto", () => {
  const valido = { nombre: "Víctor", correo: "victor@gmail.com", comentario: "Hola" };

  it("no devuelve errores con datos válidos", () => {
    expect(validarContacto(valido)).toEqual({});
  });

  it("marca todos los campos vacíos", () => {
    const errores = validarContacto({ nombre: "  ", correo: "", comentario: "" });
    expect(Object.keys(errores).sort()).toEqual(["comentario", "correo", "nombre"]);
  });

  it("acepta el largo máximo y rechaza uno más", () => {
    expect(validarContacto({ ...valido, nombre: "a".repeat(100), comentario: "b".repeat(500) })).toEqual({});
    const errores = validarContacto({ ...valido, nombre: "a".repeat(101), comentario: "b".repeat(501) });
    expect(errores.nombre).toBe("Máximo 100 caracteres.");
    expect(errores.comentario).toBe("Máximo 500 caracteres.");
  });
});

describe("validarRegistroUsuario", () => {
  const valido = {
    run: "190110222",
    nombre: "Víctor",
    apellidos: "Cortez",
    correo: "victor@duoc.cl",
    clave: "1234",
    region: "Región Metropolitana",
    comuna: "Santiago",
    direccion: "Av. Siempre Viva 123",
  };

  it("no devuelve errores con datos válidos", () => {
    expect(validarRegistroUsuario(valido)).toEqual({});
  });

  it("marca todos los campos vacíos", () => {
    const vacio = { run: "", nombre: "", apellidos: "", correo: "", clave: "", region: "", comuna: "", direccion: "" };
    expect(Object.keys(validarRegistroUsuario(vacio)).sort()).toEqual(
      ["apellidos", "clave", "comuna", "correo", "direccion", "nombre", "region", "run"]
    );
  });

  it("acepta el largo máximo y rechaza uno más", () => {
    const enLimite = { ...valido, nombre: "a".repeat(50), apellidos: "b".repeat(100), direccion: "c".repeat(300) };
    expect(validarRegistroUsuario(enLimite)).toEqual({});

    const errores = validarRegistroUsuario({
      ...valido,
      nombre: "a".repeat(51),
      apellidos: "b".repeat(101),
      direccion: "c".repeat(301),
    });
    expect(errores.nombre).toBe("Máximo 50 caracteres.");
    expect(errores.apellidos).toBe("Máximo 100 caracteres.");
    expect(errores.direccion).toBe("Máximo 300 caracteres.");
  });

  it("en modo administrador permite dejar la contraseña vacía", () => {
    expect(validarRegistroUsuario({ ...valido, clave: "" }, true)).toEqual({});
    expect(validarRegistroUsuario({ ...valido, clave: "" }).clave).toBeDefined();
  });
});
