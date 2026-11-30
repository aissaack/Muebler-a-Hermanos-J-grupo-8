# Mueblería Hermanos Jota

Aplicación de comercio electrónico desarrollada para el curso Full Stack Developer con MongoDB, Express, React y Node.js.

## Integrantes

- Florencia Vilacahua
- Isaac Alvarez
- Maximo Fox
- Sofia Belen Gomez German

## Sitios públicos

- [Frontend en Vercel](https://muebleria-hermanos-jota-frontend.vercel.app)
- [Backend en Render](https://muebleria-hermanos-jota-backend-514j.onrender.com)

La versión publicada corresponde a `main`. Las funcionalidades integradas en `develop` se publicarán al finalizar las pruebas y el sprint. Render puede tardar en responder si el servicio estuvo inactivo.

## Arquitectura y funcionalidades

```text
React + Vite (Vercel) ↔ API Express (Render) ↔ MongoDB Atlas
         frontend/                 backend/
```

- Catálogo público con categorías, detalle y favoritos asociados a la cuenta.
- Registro e inicio de sesión con contraseñas hasheadas con bcrypt y tokens JWT. El token se guarda en `sessionStorage` durante la pestaña.
- Perfil y pedidos protegidos. El carrito usa Context API y la compra registra un pedido a nombre del cliente, con validación de precios y stock y una clave de intento para evitar duplicados.
- Administración de productos para cuentas con rol `admin`. Las cuentas administradoras no realizan compras.
- Pedidos simulados: el proyecto no integra una pasarela de pago.

## Ejecutar en desarrollo

Se necesitan Node.js 24, npm y una base MongoDB de desarrollo con soporte para transacciones, por ejemplo un despliegue Atlas compatible. No compartas credenciales ni el contenido del `.env`.

1. Cloná el repositorio e instalá las dependencias del backend:

   ```bash
   git clone https://github.com/aissaack/Muebler-a-Hermanos-J-grupo-8.git
   cd Muebler-a-Hermanos-J-grupo-8/backend
   npm install
   ```

2. Creá `backend/.env` a partir de `backend/.env.example`. Completá `MONGODB_URI` con la conexión de desarrollo y `JWT_SECRET` con un secreto propio de desarrollo. Luego iniciá el servidor con `npm run dev`.

3. En otra terminal, ejecutá `cd frontend`, `npm install` y `npm run dev`.

El backend usa `http://localhost:3000` y Vite normalmente usa `http://localhost:5173`. En local, Vite redirige `/api` al backend.

**Seed opcional:** `npm run seed`, desde `backend`, elimina todos los productos y categorías de la base conectada antes de cargar datos de ejemplo. Usalo solo cuando se quiera reiniciar una base de desarrollo. Crea Sillas, Mesas, Sillones y Guardado; si se necesita **Otros**, hay que crearla nuevamente. No ejecutes `seed:prod` como parte de la instalación o las pruebas.

## Variables de entorno

Los archivos `.env` son locales y no se suben al repositorio. Las claves disponibles están en los archivos `.env.example`.

| Variable | Entorno | Uso |
| --- | --- | --- |
| `MONGODB_URI` | Backend | Conexión a MongoDB; usar bases distintas para desarrollo y producción. |
| `JWT_SECRET` | Backend | Secreto para firmar y verificar tokens; usar valores largos y distintos en cada entorno. |
| `CLIENT_URL` | Backend | Origen permitido por CORS; en Render, la URL del frontend sin barra final. |
| `PORT` | Backend | Puerto local; Render proporciona el suyo. |
| `VITE_API_URL` | Frontend | URL del backend desplegado, sin barra final. En local puede quedar vacía para usar el proxy de Vite. |

## API principal

Las rutas protegidas reciben `Authorization: Bearer <token>`. Las acciones de escritura de productos requieren rol administrador.

| Método | Ruta | Uso |
| --- | --- | --- |
| GET | `/api/productos`, `/api/productos/:id` | Catálogo y detalle públicos; el listado admite `?categoria=<id>`. |
| POST, PUT, DELETE | `/api/productos` o `/api/productos/:id` | Crear, editar o eliminar productos como administrador. |
| GET, POST | `/api/categorias` | Listar o crear categorías. |
| POST | `/api/usuarios/registro`, `/api/usuarios/login` | Registrar una cuenta e iniciar sesión. |
| GET | `/api/usuarios/perfil` | Consultar la cuenta autenticada. |
| GET, PUT, DELETE | `/api/usuarios/favoritos` o `/api/usuarios/favoritos/:id` | Listar, agregar o quitar favoritos de la cuenta autenticada. |
| GET, POST | `/api/pedidos` | Consultar pedidos propios o registrar una compra como cliente. |

La creación de pedidos requiere el encabezado `Idempotency-Key`. El formato, los importes y los reintentos se detallan en [el contrato de pedidos](docs/contrato-pedidos.md).

## Pruebas

Con el backend conectado a desarrollo y en ejecución, corré `npm run test:auth` desde `backend`. La suite crea y elimina datos de prueba. `npm run test:categorias-auth` requiere las variables locales `TEST_ADMIN_EMAIL` y `TEST_ADMIN_PASSWORD` para una cuenta administradora de desarrollo. La suite antigua `npm test` tiene tres fallos conocidos porque intenta crear productos sin autenticación y crea una categoría de prueba.

Para el frontend, desde `frontend`, instalá Chromium con `npx playwright install chromium` y ejecutá `npm run test:carrito` o `npx playwright test` para todas las pruebas de interfaz. Estas pruebas simulan la API. `npm run build` comprueba la compilación.

## Despliegue y ramas

Render ejecuta el backend desde `backend` con `npm install` y `npm start`; Vercel compila el frontend desde `frontend`. Configurá las variables de cada servicio en su plataforma y mantené los secretos fuera del código. Antes de publicar, verificá la conexión a la base de producción, la disponibilidad de transacciones y la existencia de la categoría **Otros** sin ejecutar el seed.

Las ramas `main` y `develop` son permanentes. Las tareas parten de `develop`, se prueban y se integran primero allí; el código probado pasa después a `main`. Las reglas completas están en [flujo de ramas](docs/flujo-de-ramas.md).
