# Veterinaria San Marcos

Sitio web y panel administrativo (demo) de la Veterinaria San Marcos.

## Stack

React 19, Vite, React Router 7, Bootstrap 5 / React-Bootstrap y Vitest + Testing Library.

## Scripts

```bash
npm install
npm run dev
npm run build
npm run lint
npm run test:run
```

## Backend

El frontend consume la API del proyecto `backend-san-marcos` a través del gateway.
La URL base se configura con `VITE_API_URL` (ver `frontend/.env.example`):

```bash
cp .env.example .env   # VITE_API_URL=http://localhost:8080/api/v1
```

Si no se define, se usa `http://localhost:8080/api/v1`. Las variables `VITE_*` se leen
al compilar: para desplegar, defínela antes de `npm run build`.

## Acceso al panel

- URL: `/login-admin`
- Requiere una cuenta con rol `ADMIN` o `VENDEDOR`. En local, el administrador es el
  definido en `ADMIN_EMAIL` / `ADMIN_PASSWORD` del `.env` del backend.
- Vendedor de prueba (migración Flyway del backend): `vendedor@veterinaria.com` / `vendedor123`.
  Solo ve Inventario y Órdenes, en modo lectura.

> El carrito sigue guardándose en `localStorage`; productos, usuarios, órdenes y la sesión (JWT) vienen del backend.
