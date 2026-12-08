# E2E Playwright de amblema-front

Proyecto Playwright independiente de la cadena de herramientas de Angular (su propio
`package.json`, sin tocar el del front). Fija la línea base de solo lectura de la web
pública y del área PECA antes de la actualización Angular 11 a 21: pantallas, HTML
prerenderizado y PDF (tareas 7 a 9 del plan de la fase 0). Esta carpeta contiene solo la
infraestructura.

## Requisitos

- Backend con el override E2E (correo bloqueado, BD `amblema_qa`), en `:10505`:
  `docker compose -f docker-compose.yml -f docker-compose.e2e.yml up -d`.
  Nunca se llama a `/cron/*`.
- Front: contenedor `amblema-front-dev-qa` (`ng serve` en `:2007`) o la build compilada
  (`npm run build:dist`, servida en `:2008`).
- Semilla con el contenido web:
  `docker exec -w /home amblema_development_back python scripts/seed_qa.py --reset --with-webcontent`
  (`npm run verify` ya la lanza).
- Chromium de Playwright 1.52 (`npx playwright install chromium` si falta).
- RAM de 7,8 GB: no levantar a la vez el contenedor del backoffice y el del front.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run test:readonly` | Suite de solo lectura contra `ng serve` (`:2007`). |
| `npm run test:update-baseline` | Regenera las referencias que han cambiado. Solo a propósito. |
| `npm run build:dist` | Build AOT de la configuración por defecto en el contenedor hacia `.dist/`. |
| `npm run build:prerender` | Prerender (tarea 8). |
| `npm run verify` | Semilla `--reset --with-webcontent`, suite y comprobación de que la BD no cambia. |
| `npm run verify:dist` | Igual, contra la build compilada (`E2E_FRONTEND=dist`, `:2008`). |
| `npm run report` | Abre el informe HTML. |

`E2E_WORKERS` (4 por defecto), `E2E_BASE_URL` y `E2E_API_URL` ajustan la ejecución.

## Estructura

- `playwright.config.ts`: exporta `FRONTEND`, `BASE_URL`, `API_URL` y `COORDINATOR_STATE`.
  Proyectos `setup` (login) y `readonly` (en paralelo).
- `global-setup.ts`: aborta la ejecución si (1) el bundle servido apunta a `amblema.org/api`
  o no usa el API local, (2) el login del coordinador QA falla (el backend no apunta a
  `amblema_qa`) o (3) `GET /webcontent?page=homePage` no devuelve el texto de la semilla
  (se lanzó sin `--with-webcontent`).
- `tests/data.ts`: coordinador QA y constantes del contenido web de la semilla
  (`WEB_ABOUT_US_TEXT`, `WEB_POST_TITLES`, `WEB_QUILL2_POST_TITLE`, `SCHOOL_SLUG`). Se copian
  de `scripts/seed_qa.py` del backend: se cambian a la vez. El id del post Quill 2 cambia
  en cada semilla: se busca por título, nunca se fija.
- `tests/auth.setup.ts`: login en `/auth/login` y sesión en `.auth/coordinator.json`.
- `tests/fixtures.ts`: fixture `page` que solo permite `localhost` y `127.0.0.1`, aborta los
  hosts externos conocidos y falla ante cualquier otro; anota las respuestas 5xx del API
  como `api-5xx`. Incluye `settle()` para esperar a que la página se estabilice antes de
  una captura.
- `tools/`: `build-dist.sh`, `serve-dist.js`, `verify.sh`, `qa-db-counts.sh`.

## Hosts externos abortados

Nunca se llega a Google ni a otros servicios. Se abortan: `www.googletagmanager.com`,
`www.google-analytics.com`, `analytics.google.com`, `stats.g.doubleclick.net` (Analytics y
GTM); `fonts.googleapis.com`, `fonts.gstatic.com` (fuentes); `www.google.com`,
`www.gstatic.com` (reCAPTCHA); `maps.googleapis.com`, `maps.gstatic.com` (mapas);
`www.youtube.com`, `img.youtube.com`, `nominatim.openstreetmap.org`,
`st.depositphotos.com`, `image.freepik.com`, `us.123rf.com`, `amblema.org`,
`www.amblema.org` y `157.245.131.248` (contenido y producción). Las fuentes caen al tipo
de letra de reserva, igual en cada ejecución. Un host que no esté en la lista también se
aborta y hace fallar la prueba: hay que añadirlo a `ABORTED_HOSTS` si es legítimo.

## Builds

- Siempre la configuración por defecto (`environment.ts`, `http://localhost:10505/`). Nunca
  `--configuration=production`: `environment.prod.ts` y `scripts/generate-sitemap.js`
  apuntan a `https://amblema.org/api/`.
- `build-dist.sh` compila en `/tmp/e2e-dist` dentro del contenedor y copia a `.dist/`. Nunca
  escribe en `dist/` del repositorio (versionado y desplegado): el script falla si
  `git status --short dist/` no queda vacío. Con Angular 11 el builder escribe directamente
  en `--output-path`; con el application builder (Angular 17+) lo hace en `browser/`. El
  script detecta ambos casos. Tarda unos 9 minutos con Angular 11 (webpack AOT).
- `serve-dist.js <dir> <puerto>` sirve el fichero, o `<ruta>/index.html` si existe, o el
  `index.html` raíz (como el `try_files` de producción), para poder servir también el
  prerender.

## Estabilidad

Chromium se lanza con `--disable-font-subpixel-positioning --disable-lcd-text
--font-render-hinting=none`, `locale: 'es-VE'`, `timezoneId: 'America/Caracas'`,
viewport 1366x800 y `maxDiffPixels: 50` (la tolerancia no sube: las zonas no deterministas
se enmascaran). Las referencias se regeneran solo a propósito y con doble verificación
(`npm run verify:dist` dos veces) antes del commit.

Si `ng serve` se queda con un error de compilación antiguo (por ejemplo, un `ENOENT` de
`node_modules` tras un `npm ci` con el servidor en marcha), el login falla porque el
overlay de webpack intercepta los clics: `docker restart amblema-front-dev-qa`.
