// La API y las cuentas se simulan: estas pruebas no escriben en ninguna base de datos.
import { test, expect } from '@playwright/test';

const silla = { _id: '6712f0a1c3e9a1b2c3d4e5f6', nombre: 'Silla de prueba', precio: 100, stock: 5, categoria: { _id: 'sillas', nombre: 'Sillas' } };
const armario = { _id: '6712f0a1c3e9a1b2c3d4e5f7', nombre: 'Armario de prueba', precio: 250, stock: 3, categoria: { _id: 'guardado', nombre: 'Guardado' } };
const cuentas = [
  { _id: '111111111111111111111111', nombre: 'Ana', email: 'ana@example.test', rol: 'cliente' },
  { _id: '222222222222222222222222', nombre: 'Belen', email: 'belen@example.test', rol: 'cliente' },
];
const token = (cuenta) => `prueba.${Buffer.from(JSON.stringify({ id: cuenta._id, rol: 'cliente', exp: 4102444800 })).toString('base64url')}.firma`;

async function preparar(page, autenticado = true) {
  const guardados = new Map(cuentas.map((cuenta) => [cuenta._id, new Set()]));
  if (autenticado) await page.addInitScript((valor) => {
    if (!sessionStorage.getItem('inicializado')) {
      sessionStorage.setItem('muebleria_token', valor);
      sessionStorage.setItem('inicializado', '1');
    }
  }, token(cuentas[0]));
  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const cuenta = cuentas.find((item) => req.headers().authorization === `Bearer ${token(item)}`);
    if (url.pathname === '/api/usuarios/login') {
      const elegida = cuentas.find((item) => item.email === req.postDataJSON().email);
      return route.fulfill({ json: { token: token(elegida), usuario: elegida } });
    }
    if (url.pathname === '/api/usuarios/perfil') return cuenta ? route.fulfill({ json: cuenta }) : route.fulfill({ status: 401, json: {} });
    if (url.pathname === '/api/categorias') return route.fulfill({ json: [silla.categoria, armario.categoria] });
    if (url.pathname === '/api/productos') return route.fulfill({ json: [silla, armario].filter((producto) => !url.searchParams.has('categoria') || producto.categoria._id === url.searchParams.get('categoria')) });
    if (url.pathname === `/api/productos/${silla._id}`) return route.fulfill({ json: silla });
    if (url.pathname === '/api/pedidos') return route.fulfill({ json: [
      { _id: 'pedido-1', estado: 'pendiente', createdAt: '2026-01-01T12:00:00Z', productos: [{ nombre: silla.nombre, cantidad: 1 }], totalCentavos: 10000 },
      { _id: 'pedido-2', estado: 'pendiente', createdAt: '2026-01-02T12:00:00Z', productos: [{ nombre: armario.nombre, cantidad: 1 }], totalCentavos: 25000 },
    ] });
    if (url.pathname.startsWith('/api/usuarios/favoritos')) {
      if (!cuenta) return route.fulfill({ status: 401, json: {} });
      const favoritos = guardados.get(cuenta._id);
      if (req.method() === 'GET') return route.fulfill({ json: [silla, armario].filter((producto) => favoritos.has(producto._id)) });
      const id = url.pathname.split('/').at(-1);
      if (req.method() === 'PUT') favoritos.add(id);
      if (req.method() === 'DELETE') favoritos.delete(id);
      return route.fulfill({ json: { guardado: req.method() === 'PUT' } });
    }
    return route.fulfill({ status: 404, json: {} });
  });
}

test('Guardado filtra productos y favoritos se guardan por cuenta', async ({ page }) => {
  await preparar(page);
  await page.goto('/productos');
  await expect(page.getByText(armario.nombre)).toBeVisible();
  await page.getByRole('button', { name: 'Guardado', exact: true }).click();
  await expect(page.getByText(armario.nombre)).toBeVisible();
  await expect(page.getByText(silla.nombre)).toHaveCount(0);
  await page.getByRole('button', { name: 'Favoritos', exact: true }).click();
  await expect(page.getByText('Todavía no tenés productos favoritos.')).toBeVisible();
  await page.getByRole('button', { name: 'Todos', exact: true }).click();
  await page.getByRole('button', { name: `Agregar ${armario.nombre} a favoritos` }).click();
  await expect(page.getByRole('button', { name: `Quitar ${armario.nombre} de favoritos` })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await page.getByRole('button', { name: 'Favoritos', exact: true }).click();
  await expect(page.getByText(armario.nombre)).toBeVisible();
  await expect(page.getByText(silla.nombre)).toHaveCount(0);
  await page.getByRole('button', { name: `Quitar ${armario.nombre} de favoritos` }).click();
  await expect(page.getByText('Todavía no tenés productos favoritos.')).toBeVisible();
  await page.getByRole('button', { name: 'Todos', exact: true }).click();
  await page.getByRole('button', { name: `Agregar ${armario.nombre} a favoritos` }).click();
  await page.getByRole('button', { name: /cerrar sesión/i }).click();
  await page.goto('/login');
  await page.getByLabel('Email').fill(cuentas[1].email);
  await page.getByLabel('Contraseña').fill('prueba');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.getByRole('button', { name: 'Favoritos', exact: true }).click();
  await expect(page.getByText('Todavía no tenés productos favoritos.')).toBeVisible();
  await page.getByRole('button', { name: /cerrar sesión/i }).click();
  await page.goto('/login');
  await page.getByLabel('Email').fill(cuentas[0].email);
  await page.getByLabel('Contraseña').fill('prueba');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.getByRole('button', { name: 'Favoritos', exact: true }).click();
  await expect(page.getByText(armario.nombre)).toBeVisible();
});

test('un visitante puede ver el catálogo y se dirige al login al guardar', async ({ page }) => {
  await preparar(page, false);
  await page.goto('/productos');
  await expect(page.getByText(armario.nombre)).toBeVisible();
  await page.getByRole('button', { name: `Agregar ${silla.nombre} a favoritos` }).click();
  await expect(page).toHaveURL(/\/login/);
});

test('agregar desde el detalle actualiza el carrito y respeta un intento pendiente', async ({ page }) => {
  await preparar(page, false);
  await page.goto(`/productos/${silla._id}`);
  await page.getByRole('button', { name: 'Agregar al carrito' }).click();
  await expect(page.getByRole('link', { name: /carrito \(1\)/i })).toBeVisible();
  await page.evaluate(() => {
    const estado = JSON.parse(sessionStorage.getItem('muebleria_carrito'));
    estado.intento = { clave: 'pendiente', usuario: 'cuenta', contenido: {} };
    sessionStorage.setItem('muebleria_carrito', JSON.stringify(estado));
  });
  await page.reload();
  await expect(page.getByRole('button', { name: 'Agregar al carrito' })).toBeDisabled();
});

for (const width of [375, 1280]) {
  test(`perfil, pedidos y navegación son legibles con ancho ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await preparar(page);
    await page.goto('/perfil');
    await expect(page.getByText(cuentas[0].email)).toBeVisible();
    await expect(page.getByRole('link', { name: /carrito/i })).toBeVisible();
    const posicion = await page.locator('header nav').evaluate((nav) => {
      const barra = nav.getBoundingClientRect();
      const carrito = nav.querySelector('.carrito-boton').getBoundingClientRect();
      return barra.right - carrito.right;
    });
    expect(posicion).toBeLessThanOrEqual(40);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole('link', { name: 'Ver mis pedidos' }).click();
    await expect(page.getByText('Pedido #pedido-1')).toBeVisible();
    await expect(page.getByText('Pedido #pedido-2')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test('administración sin carrito y selección de categoría al crear o editar', async ({ page }) => {
  const admin = { ...cuentas[0], rol: 'admin' };
  const enviado = [];
  await page.addInitScript(({ valor, producto }) => {
    sessionStorage.setItem('muebleria_token', valor);
    sessionStorage.setItem('muebleria_carrito', JSON.stringify({ items: [producto], intento: null }));
  }, { valor: token(admin), producto: silla });
  await page.route('**/api/**', async (route) => {
    const req = route.request(); const ruta = new URL(req.url()).pathname;
    if (ruta === '/api/usuarios/perfil') return route.fulfill({ json: admin });
    if (ruta === '/api/usuarios/favoritos') return route.fulfill({ json: [] });
    if (ruta === '/api/categorias') return route.fulfill({ json: [silla.categoria, { _id: 'otros', nombre: 'Otros' }] });
    if (ruta === '/api/productos' && req.method() === 'GET') return route.fulfill({ json: [silla] });
    if (ruta === `/api/productos/${silla._id}` && req.method() === 'GET') return route.fulfill({ json: silla });
    if (req.method() === 'POST' || req.method() === 'PUT') { enviado.push(req.postDataJSON()); return route.fulfill({ status: 201, json: { ...silla, ...req.postDataJSON() } }); }
    return route.fulfill({ status: 404, json: {} });
  });
  await page.goto('/productos');
  await expect(page.getByText(silla.nombre)).toBeVisible();
  await expect(page.getByRole('link', { name: /carrito/i })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Agregar al carrito' })).toHaveCount(0);
  await page.goto(`/productos/${silla._id}`);
  await expect(page.getByRole('button', { name: 'Agregar al carrito' })).toHaveCount(0);
  await page.goto('/carrito');
  await expect(page.getByText('Las cuentas administradoras no pueden realizar compras.')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem('muebleria_carrito')).items.length)).toBe(1);
  await page.goto('/admin/crear-producto');
  await page.getByLabel('Nombre').fill('Producto nuevo');
  await page.getByLabel('Precio').fill('100');
  await page.getByLabel('Categoría').selectOption('otros');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect.poll(() => enviado.length).toBe(1);
  expect(enviado[0].categoria).toBe('otros');
  await page.goto(`/admin/editar-producto/${silla._id}`);
  await expect(page.getByLabel('Categoría')).toHaveValue('sillas');
  await page.getByLabel('Categoría').selectOption('otros');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect.poll(() => enviado.length).toBe(2);
  expect(enviado[1].categoria).toBe('otros');
});
