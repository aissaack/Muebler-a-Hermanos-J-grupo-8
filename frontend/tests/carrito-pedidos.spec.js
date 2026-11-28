// Card 3: pruebas de la interfaz, no de la base de datos ni de producción.
// En frontend: npm install; npx playwright install chromium; npm run test:carrito.
// La API se simula: ningún pedido o usuario se crea en MongoDB.
// Los botones «Finalizar compra» y la ruta /mis-pedidos son parte de la tarea pendiente.
import { test, expect } from '@playwright/test';

const id = '6712f0a1c3e9a1b2c3d4e5f6';
const producto = { _id: id, nombre: 'Mesa de prueba', precio: 100, stock: 5, imagenUrl: '/prueba.jpg' };
const usuario = { _id: '6711a2b3c4d5e6f7a8b9c0d1', nombre: 'Cliente de prueba', email: 'cliente@example.test', rol: 'cliente' };
const payload = Buffer.from(JSON.stringify({ id: usuario._id, rol: 'cliente', exp: 4102444800 })).toString('base64url');
const token = `prueba.${payload}.firma`;

async function preparar(page, { autenticado = false, pedidoStatus = 201, codigo } = {}) {
  const solicitudes = [];
  if (autenticado) await page.addInitScript(({ token }) => sessionStorage.setItem('muebleria_token', token), { token });
  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname === '/api/usuarios/perfil') return route.fulfill({ json: usuario });
    if (url.pathname === '/api/productos') return route.fulfill({ json: [producto] });
    if (url.pathname === `/api/productos/${id}`) return route.fulfill({ json: producto });
    if (url.pathname === '/api/pedidos' && req.method() === 'GET') return route.fulfill({ json: [] });
    if (url.pathname === '/api/pedidos' && req.method() === 'POST') {
      solicitudes.push({ headers: req.headers(), body: req.postDataJSON() });
      if (pedidoStatus !== 201) return route.fulfill({ status: pedidoStatus, json: { error: 'No se pudo crear el pedido', message: 'No se pudo crear el pedido', ...(codigo && { codigo }) } });
      return route.fulfill({ status: 201, json: { _id: '6720b1c2d3e4f5a6b7c8d9e0', usuario: usuario._id, productos: [{ producto: id, nombre: producto.nombre, cantidad: 1, precioUnitarioCentavos: 10000, subtotalCentavos: 10000 }], totalCentavos: 10000, estado: 'pendiente' } });
    }
    return route.fulfill({ status: 404, json: { error: 'Ruta no simulada', message: 'Ruta no simulada' } });
  });
  return solicitudes;
}

async function agregarAlCarrito(page) {
  await page.goto('/productos');
  await page.getByRole('button', { name: /agregar al carrito/i }).click();
  await page.getByRole('link', { name: /carrito/i }).click();
  await expect(page.getByText(producto.nombre)).toBeVisible();
}

test('el carrito permite agregar y quitar productos', async ({ page }) => {
  await preparar(page);
  await agregarAlCarrito(page);
  await page.getByRole('button', { name: /eliminar/i }).click();
  await expect(page.getByText(/carrito.*vacío/i)).toBeVisible();
});

test('un visitante debe iniciar sesión para finalizar la compra', async ({ page }) => {
  const solicitudes = await preparar(page);
  await agregarAlCarrito(page);
  await page.getByRole('button', { name: /finalizar compra/i }).click();
  await expect(page).toHaveURL(/\/login/);
  expect(solicitudes).toHaveLength(0);
});

test('una compra exitosa envía token y clave y vacía el carrito', async ({ page }) => {
  const solicitudes = await preparar(page, { autenticado: true });
  await agregarAlCarrito(page);
  await page.getByRole('button', { name: /finalizar compra/i }).click();
  await expect.poll(() => solicitudes.length).toBe(1);
  expect(solicitudes[0].headers.authorization).toBe(`Bearer ${token}`);
  expect(solicitudes[0].headers['idempotency-key']).toBeTruthy();
  expect(solicitudes[0].body.productos).toEqual([{ producto: id, cantidad: 1, precioEsperadoCentavos: 10000 }]);
  await page.goto('/carrito');
  await expect(page.getByText(/carrito.*vacío/i)).toBeVisible();
});

test('un error al guardar conserva el carrito', async ({ page }) => {
  const solicitudes = await preparar(page, { autenticado: true, pedidoStatus: 500 });
  await agregarAlCarrito(page);
  await page.getByRole('button', { name: /finalizar compra/i }).click();
  await expect.poll(() => solicitudes.length).toBe(1);
  await expect(page.getByText(producto.nombre)).toBeVisible();
  await expect(page.getByRole('alert')).toBeVisible();
});

test('un cambio de precio conserva el carrito y exige una nueva confirmación', async ({ page }) => {
  const solicitudes = await preparar(page, { autenticado: true, pedidoStatus: 409, codigo: 'PRECIO_CAMBIADO' });
  await agregarAlCarrito(page);
  await page.getByRole('button', { name: /finalizar compra/i }).click();
  await expect.poll(() => solicitudes.length).toBe(1);
  await expect(page.getByText(producto.nombre)).toBeVisible();
  await expect(page.getByRole('alert')).toBeVisible();
  expect(solicitudes).toHaveLength(1);
});

test('mis pedidos requiere autenticación', async ({ page }) => {
  await preparar(page);
  await page.goto('/mis-pedidos');
  await expect(page).toHaveURL(/\/login/);
});

test('mis pedidos está protegido y muestra el estado vacío para un cliente', async ({ page }) => {
  await preparar(page, { autenticado: true });
  await page.goto('/mis-pedidos');
  await expect(page.getByText(/no (tenés|tienes|hay).*pedidos/i)).toBeVisible();
});
