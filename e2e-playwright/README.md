# E2E Playwright de amblema-front

Proyecto Playwright independiente de la cadena de herramientas de Angular (su propio
`package.json`, sin tocar el del front). Fija la línea base de solo lectura de la web
pública y del área PECA antes de la actualización Angular 11 a 21: pantallas, HTML
prerenderizado, PDF y flujos que escriben en la BD de QA. Es el oráculo de los planes 2 a 6:
cada salto de versión se da con esta suite en verde (o con el diff explicado y anotado en
`docs/superpowers/specs/2026-12-08-angular-21-visual-changes.md`).

Para montar el entorno desde cero en otra máquina (BD, backend con el correo bloqueado,
contenedor del front, Playwright, builds y verificación), ver [`SETUP.md`](SETUP.md).

## Requisitos

- Backend con el override E2E (correo bloqueado, BD `amblema_qa`), en `:10505`:
  `docker compose -f docker-compose.yml -f docker-compose.e2e.yml up -d`.
  Nunca se llama a `/cron/*`.
- Front: contenedor `amblema-front-dev-qa` (`ng serve` en `:2007`) o la build compilada
  (`npm run build:dist`, servida en `:2008`).
- Semilla con el contenido web:
  `docker exec -w /home amblema_development_back python scripts/seed_qa.py --reset --with-webcontent --with-yearbook --with-agenda`
  (`npm run verify` ya la lanza).
- Chromium de Playwright 1.52 (`npx playwright install chromium` si falta).
- RAM de 7,8 GB: no levantar a la vez el contenedor del backoffice y el del front.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run test:readonly` | Suite de solo lectura contra `ng serve` (`:2007`). |
| `npm run test:update-baseline` | Regenera las referencias que han cambiado. Solo a propósito. |
| `npm run build:dist` | Build AOT con la configuración `e2e` (sin `fileReplacements`: `environment.ts`) en el contenedor hacia `.dist/`, con `.dist/.build-stamp`. |
| `npm run build:prerender` | Prerenderiza las rutas públicas en el contenedor hacia `.prerender/` (unos 5 minutos con la caché caliente). |
| `npm run verify` | Semilla `--reset --with-webcontent --with-yearbook --with-agenda`, suite y comprobación de que la BD no cambia. |
| `npm run verify:dist` | Igual, contra la build compilada (`E2E_FRONTEND=dist`, `:2008`). |
| `npm run test:mutating` | Flujos que escriben en `amblema_qa` (proyecto `mutating`, en serie y siempre solo). |
| `npm run verify:mutating` | Igual, con la guarda de correo y una resiembra completa al terminar (`:2007`). |
| `npm run verify:mutating:dist` | Igual, contra la build compilada (`:2008`). |
| `npm run smoke:prod` | Build `--configuration=production,prerender` en `/tmp/smoke` con API local detrás de `devbinaural/nginx-angular:latest` + `vhost-template.conf` (prerender, estáticos, 404, login SPA, transición `11 → 21` y rollback `21 → 11`). |
| `npm run report` | Abre el informe HTML. |

`E2E_WORKERS` (4 por defecto), `E2E_BASE_URL` y `E2E_API_URL` ajustan la ejecución.

## Protecciones

- **Solo el stack local:** `playwright.config.ts` falla si `E2E_BASE_URL` o `E2E_API_URL` no son
  `localhost`/`127.0.0.1`; el fixture `page` aborta los hosts externos y falla ante uno desconocido.
- **`global-setup.ts`:** aborta si el bundle apunta a `amblema.org/api`, si el login QA falla
  (backend fuera de `amblema_qa`) o si falta el contenido web de la semilla.
- **Correo bloqueado:** con `docker-compose.e2e.yml` el backend responde «SMTP credenciales no
  configuradas» a `POST /test-email`; `verify:mutating` y `reseedAndLogin` lo comprueban y abortan
  sin resembrar si no es así. Nunca se llama a `/cron/*`.
- **`readonly` no escribe:** `verify.sh` compara los recuentos de `amblema_qa` antes y después.
- **`mutating` siempre solo:** `run-guard.ts` impide mezclarlo con `readonly`; resiembra antes de
  cada spec y `verify-mutating.sh` vuelve a sembrar al terminar.
- **Builds:** nunca `--configuration=production`, nunca escriben en `dist/` (los scripts fallan si
  `git status --short dist/` no queda vacío).
- **Anuario:** se aprueba con `seed_qa.py --approve-yearbook`, nunca levantando el backoffice.
- **Memoria (7,8 GB):** el backoffice y el front no se levantan a la vez, y los builds y las suites no
  se lanzan en paralelo (el prerender nunca con una suite en marcha).

## Proyectos

| Proyecto | Qué hace | Ficheros |
| --- | --- | --- |
| `setup` | Login del coordinador QA (`.auth/coordinator.json`). | `tests/auth.setup.ts` |
| `readonly` | Solo navegación, en paralelo (4 workers). Capturas de la web pública, validaciones cliente de formularios públicos, HTML prerenderizado, área PECA y estructura de los PDF. | `tests/web.spec.ts`, `form-wizard-validation.spec.ts`, `prerender.spec.ts`, `private-lapse.spec.ts`, `private-school-data.spec.ts`, `private-yearbook.spec.ts`, `pdf.spec.ts`, `smoke-setup.spec.ts` |
| `mutating` | Flujos con escrituras reales en `amblema_qa`, en serie, con oráculo de escrituras y capturas. | `tests/mutating/` (ver su README) |
| `smoke` *(solo `SMOKE_PROD=1`)* | Producción con prerender detrás de `devbinaural/nginx-angular:latest` + `vhost-template.conf`, transición de caché Angular `11 → 21` y rollback `21 → 11` (excluye `amblema.org` vía `--host-resolver-rules`). | `tests/smoke/prod-nginx.spec.ts` (`tools/smoke-prod.sh`) |

## Uso

- **Iterar:** `npm run test:readonly` (o `npx playwright test --project=readonly <fichero>`)
  contra `ng serve` en `:2007`; con `npm run test:mutating` para los flujos que escriben.
- **Verificar:** `npm run verify:dist` (semilla completa, suite contra la build AOT en `:2008` y
  comprobación de que la BD no cambia) y `npm run verify:mutating`. Antes de dar por bueno un
  cambio, dos veces seguidas en verde. `verify:dist` exige `npm run build:dist` y
  `npm run build:prerender` previos. Ambos escriben un `.build-stamp` (hash del árbol de `src/`,
  `angular.json`, `package*.json`…, versión de `@angular/core` y HEAD); `global-setup.ts` (lo lee
  por HTTP del servidor de `:2008`, así que también caza un servidor viejo reutilizado) y
  `prerender.spec.ts` fallan con un mensaje «Rebuild it» si no coincide con el árbol actual.
  Los `verify*` pasan `--update-snapshots=none`: una referencia que falta es un fallo, nunca se
  escribe sola. El proyecto `readonly` falla además ante cualquier POST/PUT/PATCH/DELETE a la
  API (`READONLY_ALLOWED_WRITES` en `tests/fixtures.ts`, vacío).
- **Regenerar referencias:** solo a propósito, con la causa anotada en el registro de cambios
  visuales: `npm run test:update-baseline` para `readonly`, y
  `npx playwright test --project=mutating --workers=1 --update-snapshots=changed` para `mutating`.
  Después, doble verificación antes del commit.

## Duración de una verificación completa

Medido el 2026-12-29 en el host de 16 cores / 62 GiB RAM (Angular 21.2.28, builder `application` / esbuild, `@angular/ssr@21.2.34`, Node 22.23.4, Dart Sass `1.69.7`, `NG_BUILD_MAX_WORKERS=12`, `NODE_OPTIONS=--max-old-space-size=12288`, `E2E_WORKERS=4`):

| Paso | Duración (reloj) | Resultado |
| --- | --- | --- |
| `npm run build:dist` + `npm run build:prerender` (caché limpio) | ~29 s + ~40 s (~1 min 09 s total) | `.dist/` (23M) y `.prerender/` (51M, 8 rutas), `dist/` intacto |
| `E2E_WORKERS=4 npm run verify:dist` | ~1 min 55 s – 1 min 57 s | 73 pruebas en verde, `amblema_qa` sin cambios |
| `npm run verify:mutating:dist` | ~8 min 04 s – 8 min 09 s | 31 pruebas en verde (incluida `quill-editor.spec.ts`) |
| `npm run smoke:prod` | ~1 min 12 s (~40 s build + ~11 s suite) | 3 pruebas en verde detrás de Nginx real, `dist/` intacto |

Referencia histórica: Angular 17.3.12 / Node 18 (`build:dist + build:prerender` ~33 s + ~45 s, `.dist/` 23M, `.prerender/` 52M, `verify:dist` ~1 min 33 s – 1 min 45 s con 71 pruebas, `verify:mutating:dist` ~6 min 19 s – 6 min 22 s con 30 pruebas); Angular 15.2.10 / Node 16 (`build:dist + build:prerender` ~2 min 26 s caliente / ~5 min frío, `.dist/` 28M, `.prerender/` 63M, `verify:dist` ~1 min 17 s, `verify:mutating:dist` ~5 min 47 s); Angular 12.2.17 / Node 14 (`build:dist + build:prerender` ~4 min 30 s – 6 min, `verify:dist` ~1 min 16 s, `verify:mutating:dist` ~5 min 35 s); Angular 11 en máquina de 7,8 GB de RAM / 4 workers (2026-12-08: `build:dist` 2 min 47 s, `build:prerender` 5 min 14 s, `verify:dist` ~6 min con 66 pruebas, `verify:mutating` ~16 min con 28 pruebas).

## Qué cubre y qué no

Cubre: 15 capturas de la web pública (inicio en escritorio y móvil, menú móvil, nosotros,
padrinos, coordinadores, escuelas y detalle, blog, el post Quill 2 en escritorio y móvil, tres
formularios de solicitud y la 404); HTML prerenderizado de 8 rutas públicas; el área PECA del coordinador (lapsos, diagnósticos,
olimpíadas, actividades, datos de la escuela, anuario y su vista previa); estructura del PDF del
anuario y del informe de diagnóstico; y, en `mutating`, altas, ediciones y borrados de docentes,
secciones y estudiantes, importación de estudiantes, formulario de la escuela, diagnóstico
inicial de lectura y matemática, olimpíadas y el anuario de punta a punta hasta el PDF.

**No cubre (huecos conocidos):**

- `evaluacion-ambiente/:token` (evaluación ambiental por enlace) y las rutas `historical/...`.
- `pdf-template` fuera del anuario.
- Envíos de los formularios públicos de solicitud (se capturan, no se envían).
- Los flujos que envían correo: evaluadores del diagnóstico ambiental y envío o enlace de la
  coevaluación docente.
- `matricula-escolar-anterior` se queda en «Cargando...» con la semilla (el API responde 400: hace
  falta un año escolar anterior); solo se captura ese estado.
- El PDF del anuario es raster (html2canvas + jsPDF): se fija por estructura (páginas y tamaños) y por
  el texto de la vista previa. Para la fase que cambie las librerías de PDF conviene añadir una
  comparación de píxeles.

## Defectos previos fijados en la línea base (no se corrigen aquí)

Las referencias reproducen estos fallos del front o del backend; si un salto los arregla, el diff es
esperado y se anota en el registro de cambios visuales.

- Olimpíada de matemática, quitar un estudiante: el front envía `PATCH /pecaprojects/olympics/<peca>/1`,
  el backend responde 405 (solo GET y POST). Toast de error, la fila desaparece y el total sigue en 8
  (`math-remove`).
- Olimpíada de matemática, inscribir: envía un segundo POST vacío (201 y luego 200, `math-enroll`).
- Anuario: el PATCH de `printoptions` va a `//pecaprojects/<id>/printoptions` (doble barra, funciona);
  cada «Guardar cambios» envía el anuario completo (4 POST en el flujo) y la etiqueta de estado
  tras guardar es «Pendiente».
- Vista previa del anuario: `[object Object]` en las páginas de diagnóstico; página final vacía en el PDF.
- `GET /webcontent` responde 500 con la BD vacía (sin documento WebContent): la semilla
  `--with-webcontent` lo crea.
- «Taller inicial» aparece dos veces en la lista pública de actividades de la escuela (por comprobar).
- Pestaña Estudiantes: tras agregar, editar o importar pierde el grado y la sección elegidos.

## Notas de entorno

- Carpetas huérfanas en `resources/files/school_years` del backend (4, con PDF de root, creadas el
  08-12 entre las 13:44 y las 13:48): anteriores a la limpieza de la tarea 9, sin tocar; Fidel decide.
- Gráficas: `settle()` espera a que todos los `<canvas>` visibles dejen de cambiar (`toDataURL`
  idéntico en 6 fotogramas seguidos, falla si no se estabilizan), sea cual sea la librería.
  `FREEZE_CHARTS_SCRIPT` (`tests/fixtures.ts`, solo Chart.js 2) queda como acelerador; con chart.js 3+
  no hace nada y no pasa nada: la espera es la puerta.
- Los builds del contenedor usan `NG_BUILD_MAX_WORKERS=2` y `NODE_OPTIONS=--max-old-space-size=3072`
  (sin ellos hay OOM con `ng serve` en marcha); los scripts ya los pasan.

## Estructura

- `playwright.config.ts`: exporta `FRONTEND`, `BASE_URL`, `API_URL` y `COORDINATOR_STATE`.
  Proyectos `setup` (login), `readonly` (en paralelo) y `mutating` (en serie).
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
- `tests/prerender.ts` y `tests/prerender.spec.ts`: leen `.prerender/<ruta>/index.html` del
  disco, lo reducen a `{ title, meta, canonical, text }` (sin hashes ni `_ngcontent-*`) y
  lo comparan con `tests/prerender.spec.ts-snapshots/<ruta>.json`. Si falta `.prerender/`
  la prueba falla ("run npm run build:prerender"): no se salta, para no ocultar que falta
  el oráculo. Por eso `npm run verify:dist` exige un `npm run build:prerender` previo.
- `tests/mutating/`: proyecto `mutating` (escrituras reales en la BD de QA, con oráculo de
  escrituras y capturas). Ver `tests/mutating/README.md`. Nunca se ejecuta junto con `readonly`
  (`run-guard.ts` lo impide) y `readonly` lo ignora (`testIgnore`). `playwright.config.ts`
  exporta también `MUTATING_STATE`.
- `tools/`: `make-student-fixtures.js` (regenera `tests/mutating/files/*.xlsx`), `build-dist.sh`, `build-prerender.sh`, `serve-dist.js`, `verify.sh`,
  `verify-mutating.sh`, `qa-db-counts.sh`.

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
  script detecta ambos casos. Con Angular 11 (webpack AOT) tarda unos 3 minutos con la caché caliente y hasta unos 9 en frío.
- `build-prerender.sh` escribe `.prerender-routes.txt` (rutas públicas; el slug de la escuela
  y el id del post Quill 2 se consultan en `localhost:10505`, así que el backend debe estar
  levantado con la semilla `--with-webcontent`), ejecuta `ng build --configuration=e2e,e2e-prerender --output-path=/tmp/e2e-prerender`
  en el contenedor (builder `application` con `@angular/ssr`, AOT, sin `fileReplacements`, rutas desde
  `e2e-playwright/.prerender-routes.txt`, `discoverRoutes: false`, `ssr: false`) y copia `/tmp/e2e-prerender/browser`
  a `.prerender/`. Regenerarlo cuando cambie `src/` o la semilla. Aplica las mismas guardas que `build-dist.sh`
  y además falla si cambia `dist/`, `src/sitemap.xml` o `prerender-routes.txt`.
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
