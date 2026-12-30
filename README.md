# AVI — Portal de Establecimientos (`avi-group-frontend`)

Portal web operativo para farmacias afiliadas a AVI. Permite autenticar el establecimiento, gestionar inventario por sucursal en tiempo real, importar lotes CSV seguros, administrar horarios/perfil y operar atención humana + Copiloto AVI con confirmación explícita.

## Inicio rápido

### Requisitos previos

- **Node.js**: `^20.19.0 || ^22.13.0 || >=24` (definido en `package.json`).
- **Backend**: `avi-backend` ejecutándose en `http://localhost:3000` (el servidor de desarrollo de Vite redirige `/api` y `/health` automáticamente).

### Instalación y ejecución local

```bash
# 1. Instalar dependencias de forma reproducible
npm ci

# 2. (Opcional) Copiar plantilla de entorno solo si el backend corre en otro origen
cp .env.example .env

# 3. Levantar entorno de desarrollo (http://localhost:5173)
npm run dev
```

### Comandos disponibles

| Comando | Propósito |
| --- | --- |
| `npm run dev` | Inicia Vite con HMR y proxy local `/api` y `/health` → `http://localhost:3000`. |
| `npm run lint` | Ejecuta ESLint 10 (flat config) sobre `src/`, `vite.config.js` y `eslint.config.js`. |
| `npm test` | Ejecuta la suite de pruebas con `node --test` (`src/**/__tests__/*.test.js`). |
| `npm run build` | Genera el bundle productivo optimizado en `dist/`. |
| `npm run preview` | Sirve `dist/` localmente con los headers de seguridad (`CSP`, `nosniff`, `DENY`) y proxy hacia el backend. |

## Variables de entorno

| Variable | Obligatoria | Comportamiento |
| --- | --- | --- |
| `VITE_API_BASE_URL` | No | Vacía por defecto. Usa el mismo origen en producción (recomendado) o el proxy de Vite en desarrollo. Si el backend se despliega en otro dominio, indicar el origen exacto (ej. `https://api.ejemplo.com`, sin barra final). |

> **Seguridad:** Toda variable con prefijo `VITE_` se incrusta en texto plano en el bundle de JavaScript servido al navegador. Nunca almacenar secretos, claves privadas ni tokens en variables `VITE_*`.

## Arquitectura y estructura

| Ruta / Módulo | Responsabilidad |
| --- | --- |
| `src/main.jsx` | Punto de entrada; monta `ChakraProvider` con `aviSystem` y `ErrorBoundary`. |
| `src/theme.js` | Sistema de diseño en Chakra UI v3 (`createSystem(defaultConfig, ...)`) con tokens base (`brand.*`, `aviGreen.*`, `surface.*`) y semánticos (`brand.*`, `app.*`, `status.*`). |
| `src/App.jsx` | Enrutamiento directo con `react-router` v7 (`BrowserRouter`, rutas públicas `/login` y `/onboarding`, rutas protegidas bajo `ProtectedRoute` + `DashboardLayout`). |
| `src/services/api.js` | Cliente `fetch` minimalista. Mantiene el `accessToken` solo en memoria, usa cookie `HttpOnly` (`credentials: 'include'`) y ejecuta refresh *single-flight* ante `401` con protección `authEpoch` contra carreras. |
| `src/context/` | `AuthProvider.jsx` y `authContext.js` (separados para compatibilidad con Fast Refresh) para sesión, farmacia y sucursal activa. |
| `src/views/main/` | Panel principal con métricas reales del inventario y accesos rápidos (`/load-stock?mode=single\|bulk`). |
| `src/views/stock/` | Consulta paginada, búsqueda normalizada NFD sin tildes, edición validada de precio/stock y borrado con confirmación. |
| `src/views/loadStock/` | Carga individual y masiva `.csv` (RFC 4180, BOM UTF-8, límite 2 MB / 500 filas, neutralización contra *CSV Formula Injection*). |
| `src/views/messages/` | Bandeja de WhatsApp con handoff Bot ↔ Operador humano y Copiloto AVI desacoplado con flujo obligatorio `Preview → Confirm`. |
| `src/views/profile/` | Edición del establecimiento y sucursal con DTO *allowlist* (RIF, correo verificado y tipo de local bloqueados post-verificación). |
| `src/utils/` | `csvParser.js` y `textSearch.js` (normalización NFD y validadores estrictos de precio, stock y RIF). |
| `deploy/nginx.conf.example` | Plantilla de producción para Nginx (HTTPS, proxy a `avi-backend`, rewrite SPA y headers de seguridad). |

### Stack técnico

- **UI y estilos:** React 19, Vite 8, Chakra UI v3 (`@chakra-ui/react`, `@emotion/react`), React Icons.
- **Enrutamiento:** `react-router` v7 (sin el wrapper legacy `react-router-dom`).
- **Calidad y pruebas:** ESLint 10, `node --test` nativo.

## Despliegue en producción y postura de seguridad HTTP

### 1. Estrategia recomendada (mismo origen con Nginx en EC2)

Servir los archivos estáticos de `dist/` y exponer `avi-backend` (`/api/` y `/health`) bajo el mismo dominio raíz evita cookies *cross-site* y simplifica CORS y CSP.

1. Compilar el artefacto estático en CI o en el servidor de build:
   ```bash
   npm ci
   npm run lint
   npm test
   npm run build
   ```
2. Publicar `dist/` en una carpeta versionada (por ejemplo `/var/www/avi-group-frontend/releases/<sha>/dist`) y apuntar el enlace simbólico `/var/www/avi-group-frontend/dist` al release activo para permitir rollback instantáneo.
3. Tomar [`deploy/nginx.conf.example`](./deploy/nginx.conf.example) como base, ajustar `server_name`, certificados TLS y `root`, validar sintaxis y recargar Nginx:
   ```bash
   sudo nginx -t && sudo systemctl reload nginx
   ```

### 2. Rewrite SPA en otros proveedores estáticos

Cualquier ruta del frontend (`/main`, `/stock`, `/load-stock`, `/messages`, `/profile`, `/login`, `/onboarding`) debe responder `/index.html` con estado `200`, sin interceptar `/api/*` ni `/health`:

- **Nginx:** `try_files $uri $uri/ /index.html;` (ya incluido en `deploy/nginx.conf.example` junto con bloques prioritarios `location ^~ /api/` y `location = /health`).
- **Cloudflare Pages / Netlify (`_redirects`):**
  ```text
  /* /index.html 200
  ```
- **Vercel (`vercel.json`):**
  ```json
  {
    "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
  }
  ```

### 3. Headers HTTP de seguridad y Content Security Policy (CSP)

| Header | Valor recomendado | Objetivo |
| --- | --- | --- |
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests` | Bloquea scripts inline/externos no autorizados, evita clickjacking (`frame-ancestors 'none'`) y restringe destinos de red. |
| `X-Content-Type-Options` | `nosniff` | Impide *MIME sniffing* del navegador. |
| `X-Frame-Options` | `DENY` | Respaldo legacy contra clickjacking junto a `frame-ancestors 'none'`. |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Coincide con `<meta name="referrer">` en `index.html` y evita filtrar rutas internas. |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=()` | Deshabilita APIs sensibles del navegador no usadas por el portal. |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | Fuerza HTTPS en producción (aplicar únicamente sobre TLS, nunca en HTTP local). |

**Notas técnicas sobre la CSP:**
- `style-src 'self' 'unsafe-inline'` es necesario porque Chakra UI v3 / Emotion inyecta etiquetas `<style>` en runtime dentro de una SPA estática. `script-src` permanece estricto en `'self'` (sin `'unsafe-inline'` ni `'unsafe-eval'`).
- Si `VITE_API_BASE_URL` apunta a un origen distinto en producción, agregar únicamente ese origen exacto en `connect-src` (por ejemplo `connect-src 'self' https://api.ejemplo.com`; nunca usar `*`) y habilitarlo en `CORS_ORIGIN` de `avi-backend`.
- En Nginx, evitar `add_header` dentro de bloques `location` hijos si ya existen headers en `server`, porque Nginx descarta la herencia al redeclarar `add_header`. La plantilla usa `expires` para control de caché preservando los headers de seguridad.

## Checklist pre-deploy y rollback

### Antes de liberar

- [ ] `npm ci` ejecutado con `package-lock.json` actualizado.
- [ ] `npm run lint`, `npm test` y `npm run build` en verde sin errores.
- [ ] `npm run preview` probado localmente sin violaciones de CSP en la consola del navegador.
- [ ] `VITE_API_BASE_URL` y `CORS_ORIGIN` (en `avi-backend`) alineados con el dominio destino.

### Smoke tests post-deploy

```bash
# 1. Verificar headers de seguridad en la raíz
curl -fsSI https://portal.ejemplo.com/

# 2. Verificar SPA rewrite en una ruta interna (debe responder 200 text/html)
curl -fsSI https://portal.ejemplo.com/stock

# 3. Verificar que /health llega al backend JSON (no a index.html)
curl -fsS https://portal.ejemplo.com/health
```

### Rollback

Si se detecta regresión tras publicar:
1. Reapuntar el enlace simbólico `/var/www/avi-group-frontend/dist` al release anterior conservado.
2. Recargar Nginx (`sudo systemctl reload nginx`) y confirmar `200 OK` en `/`, `/stock` y `/health`.
