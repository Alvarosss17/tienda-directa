# E2E Tests - Tienda Directa

Pruebas end-to-end para el flujo de carrito y checkout usando Playwright.

## Estructura

```
tests/
├── e2e/
│   ├── cart-flow.spec.ts      # Pruebas del carrito
│   └── checkout-flow.spec.ts  # Pruebas del checkout
├── fixtures/
│   └── cart.ts                # Helpers para manipular el carrito
└── README.md
```

## Comandos

### Ejecutar todas las pruebas (local)
```bash
npm run test:e2e
```

### Ejecutar pruebas con UI interactiva
```bash
npm run test:e2e:ui
```

### Ejecutar pruebas en modo headed (con navegador visible)
```bash
npm run test:e2e:headed
```

### Ejecutar pruebas contra producción
```bash
npm run test:e2e:prod
```
Apunta a `https://tienda-directa-pink.vercel.app` (vía `cross-env`, compatible con Windows).

### Ejecutar un archivo específico
```bash
npx playwright test tests/e2e/cart-flow.spec.ts
```

### Ejecutar un test específico por nombre
```bash
npx playwright test -g "should increase item quantity"
```

## Cobertura de Tests

### Cart Flow (`cart-flow.spec.ts`)
- ✅ Mostrar mensaje de carrito vacío
- ✅ Display correcto de items en el carrito
- ✅ Aumentar cantidad de items
- ✅ Disminuir cantidad de items
- ✅ Remover item cuando cantidad llega a cero
- ✅ Remover item con botón de remover
- ✅ Calcular totales con umbral de envío gratis
- ✅ Navegar al checkout desde el carrito
- ✅ Persistir carrito entre navegaciones

### Checkout Flow (`checkout-flow.spec.ts`)
- ✅ Mostrar formulario de checkout con items del carrito
- ✅ Deshabilitar botón de submit cuando formulario está incompleto
- ✅ Habilitar botón de submit cuando todos los campos requeridos están llenos
- ✅ Poblar ciudades cuando se selecciona región
- ✅ Permitir seleccionar diferentes métodos de pago
- ✅ Mostrar resumen del pedido con totales correctos
- ✅ Permitir actualizar cantidades desde checkout
- ✅ Permitir remover items desde checkout
- ✅ Mostrar error cuando el carrito está vacío

## Configuración

### Variables de entorno
- `BASE_URL`: URL base para las pruebas (default: `http://localhost:4321`)
- `CI`: Cuando está definido, ejecuta en modo CI (sin servidor web automático)

### Navegadores
- **Chromium**: Desktop Chrome
- **Mobile Chrome**: Pixel 5

## Helpers

### `seedCart(page, items)`
Establece el carrito con items de prueba via localStorage.

```typescript
await seedCart(page, [
  { id: 'producto-1', nombre: 'Test', precio: 10000, cantidad: 1 }
])
```

### `getCart(page)`
Obtiene el contenido actual del carrito.

```typescript
const cart = await getCart(page)
expect(cart).toHaveLength(1)
```

### `clearCart(page)`
Limpia el carrito.

```typescript
await clearCart(page)
```

## Buenas Prácticas

1. **Siempre limpiar el carrito** antes de cada test (usar `beforeEach`)
2. **Usar helpers** para manipular el carrito en vez de interactuar con la UI
3. **Esperar por selectores específicos** en vez de timeouts arbitrarios
4. **Tomar screenshots** en caso de fallo (automático con `screenshot: 'only-on-failure'`)
5. **Usar traces** para debugging (automático con `trace: 'on-first-retry'`)

## Debugging

### Ver trace de un test fallido
```bash
npx playwright show-trace trace.zip
```

### Ver reporte HTML
```bash
npx playwright show-report
```

### Ejecutar con debug mode
```bash
PWDEBUG=1 npx playwright test
```

## CI/CD

Los tests están configurados para ejecutarse en CI con:
- 2 retries automáticos
- 1 worker (ejecución secuencial)
- Reporter HTML y JSON

Para agregar a GitHub Actions, crear `.github/workflows/e2e.yml`:

```yaml
name: E2E Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npm run test:e2e
        env:
          BASE_URL: ${{ vars.STAGING_URL }}
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
```