# Propuesta y pasos para solucionar los errores — Veterinaria San Marcos

## Propuesta

Corregir de forma ordenada los problemas detectados en el frontend, priorizando primero la seguridad de la sesión, luego la robustez (que la app no se caiga ni quede en blanco) y después el rendimiento, la calidad del código y la experiencia de usuario. Cada paso se hace en un cambio pequeño y se valida con `lint` y `test` antes de continuar, para no romper lo que ya funciona.

## Pasos

### 1. Preparación
1. Revisar el `package-lock.json` pendiente y decidir si se commitea o se revierte.
2. Añadir la versión de Node (`engines` y `.nvmrc`).
3. Configurar Prettier y los scripts `lint`, `test:run`, `test:coverage` y `format`.
4. Crear un pipeline CI (install → lint → test → build).

### 2. Robustez
5. Validar `VITE_API_URL` al arrancar y evitar el fallback silencioso a `localhost`.
6. Agregar una página 404 con su ruta comodín.
7. Agregar un Error Boundary global.
8. Añadir timeout y cancelación de peticiones en la capa de API.
9. Eliminar los CSS vacíos (`App.css`, `index.css`).
10. Corregir `index.html` (`lang="es"`, título y meta description).

### 3. Seguridad de la sesión
11. Migrar los tokens a cookies `HttpOnly` (coordinando con el backend) o documentar el riesgo y aplicar CSP.
12. Renombrar las funciones de sesión `*SesionAdmin` a un nombre genérico.
13. Dejar documentado que la autorización real la hace el backend.

### 4. Carrito y catálogo
14. Guardar en el carrito solo `{id, cantidad}` y pedir los datos del producto al backend.
15. Quitar la copia del catálogo en `localStorage` para tener una sola fuente de verdad.
16. Introducir un store ligero para productos y sesión.

### 5. Rendimiento
17. Aplicar code-splitting por ruta con `React.lazy` y `Suspense`.
18. Optimizar el logo (`logo_navegador.png`, ~953 KB) y usar `loading="lazy"` en imágenes.

### 6. Experiencia de usuario
19. Reemplazar `window.confirm` por un modal de confirmación propio.
20. Implementar paginación y búsqueda en servidor para listas grandes.

### 7. Calidad y pruebas
21. Configurar cobertura de tests con un umbral mínimo.
22. Agregar tests a las pantallas que hoy no tienen (Header, Footer, Blog, ProductoDetalle, Reportes, Reposiciones, Categorías, CompraExitosa).

### 8. Correcciones puntuales de seguridad
23. Hacer configurable la restricción de dominios de correo y reforzar la regla de contraseña.
24. Sanitizar el HTML del blog (`dangerouslySetInnerHTML`) si el contenido deja de ser estático.