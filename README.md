# 🐾 Veterinaria San Marcos

Sitio web público y panel administrativo (demo) de **Veterinaria San Marcos**.
Es un monorepo cuyo único paquete es el **frontend**, que consume la API del proyecto
`backend-san-marcos`.

![React](https://img.shields.io/badge/React-19-61DAFB)
![Vite](https://img.shields.io/badge/Vite-8-646CFF)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5-7952B3)
![Tests](https://img.shields.io/badge/tests-Vitest-6E9F18)

## ✨ Funcionalidades

**Tienda (cliente)**
- Catálogo, categorías y ofertas
- Carrito de compras (guardado en `localStorage`)
- Registro, inicio de sesión y perfil con historial de compras
- Checkout que envía la orden al backend
- Blog y página de contacto

**Panel de administración**
- Dashboard con KPIs y alertas de stock
- Inventario (CRUD de productos y ajuste de stock)
- Categorías, órdenes de venta, reposiciones, usuarios y reportes

## 🧱 Stack

- **React 19** + **Vite 8**
- **React Router 7**
- **Bootstrap 5** / **React-Bootstrap**
- **Vitest** + **Testing Library**
- **ESLint**

## ✅ Requisitos

- **Node.js** `>=20.19` o `>=22.13` (requerido por Vite 8)
- **npm** 10+

## 🚀 Puesta en marcha

```bash
# 1. Entrar al paquete frontend (el package.json está aquí, no en la raíz)
cd frontend

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
#    Windows:  copy .env.example .env
#    Linux/macOS:  cp .env.example .env

# 4. Levantar el servidor de desarrollo
npm run dev
```

La app queda disponible en `http://localhost:5173`.

## ⚙️ Variables de entorno

| Variable        | Descripción                                   | Valor por defecto                    |
|-----------------|-----------------------------------------------|--------------------------------------|
| `VITE_API_URL`  | URL base de la API del backend (con gateway)  | `http://localhost:8080/api/v1`       |

> Las variables `VITE_*` se leen **al compilar**: para desplegar, defínela antes de `npm run build`.
> Si no se define, se usa el valor por defecto (útil solo en local).

## 📜 Scripts

| Comando             | Descripción                              |
|---------------------|------------------------------------------|
| `npm run dev`       | Servidor de desarrollo (Vite)            |
| `npm run build`     | Compila para producción                  |
| `npm run preview`   | Previsualiza el build de producción      |
| `npm run lint`      | Ejecuta ESLint                           |
| `npm run test`      | Ejecuta tests en modo watch              |
| `npm run test:run`  | Ejecuta tests una vez (CI)               |

## 📁 Estructura

```text
san-marcos/
└── frontend/
    ├── public/            # assets estáticos (logo)
    └── src/
        ├── pages/
        │   ├── client/    # páginas de la tienda
        │   └── admin/     # páginas del panel
        ├── components/    # piezas reutilizables (Header, cards, tablas)
        ├── layouts/       # ClientLayout y AdminLayout
        ├── util/          # api, auth, carrito, validaciones, formato
        └── data/          # datos estáticos (regiones, blog, productos)
```

## 🔐 Roles y acceso

| Rol        | Acceso al panel | Permisos                                                                 |
|------------|-----------------|--------------------------------------------------------------------------|
| `CLIENTE`  | No              | Comprar, ver su perfil e historial                                       |
| `VENDEDOR` | Sí (limitado)   | Inventario y Órdenes de venta, **solo lectura**                          |
| `ADMIN`    | Sí (total)      | Todo: inventario, categorías, órdenes, reposiciones, usuarios, reportes  |

### Acceso al panel

- URL: `/login-admin`
- Requiere una cuenta con rol `ADMIN` o `VENDEDOR`.
- En local, el administrador lo define `ADMIN_EMAIL` / `ADMIN_PASSWORD` en el `.env` del backend.
- Vendedor de prueba (migración Flyway del backend): `vendedor@veterinaria.com` / `vendedor123`.

> El carrito se guarda en `localStorage`; productos, usuarios, órdenes y la sesión (JWT)
> vienen del backend.

## 🧪 Pruebas

```bash
cd frontend
npm run test:run
```

Cubren la capa de API (incluida la renovación de token), validaciones, carrito, rutas
protegidas, checkout y pantallas principales del panel.

## 🔌 Backend

El frontend consume la API de `backend-san-marcos` a través del gateway. Debes tener ese
proyecto en ejecución (por defecto en `http://localhost:8080`) y ajustar `VITE_API_URL`
si usas otra dirección.

## ⚠️ Limitaciones conocidas

Este proyecto es una **demo**. Revisa [`MEJORAS.md`](./MEJORAS.md) para ver las mejoras
propuestas (seguridad de sesión, robustez, rendimiento y pruebas).

## 📄 Licencia

Uso educativo / demostrativo. Ajusta esta sección según corresponda.