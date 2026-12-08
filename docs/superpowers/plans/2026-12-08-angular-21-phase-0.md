# Actualización a Angular 21 — Fases 0, 0a y 0b: ramas, limpieza y suite readonly

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar `amblema-front` en Angular 11 con las ramas abiertas integradas, sin restos de GitLab CI/CD ni de `staging`, con un inventario de dependencias y con una suite Playwright `readonly` (capturas, HTML prerenderizado y PDF) tomada como referencia antes de tocar ninguna librería.

**Architecture:** Este plan cubre solo las fases 0, 0a y 0b del diseño. Las fases 1 a 6 se planifican al empezar cada una (ver «Hoja de ruta»), porque lo que rompe cada `ng update` solo se conoce al ejecutarlo; el inventario de la tarea 4 es la entrada de esos planes. La suite es un proyecto Playwright independiente en `e2e-playwright/`, copiado y adaptado del backoffice, que corre contra el backend local con `amblema_qa` y el seed ampliado con contenido web.

**Tech Stack:** Angular 11.0 / Node 14 (contenedor nuevo `amblema-front-dev-qa`), Playwright 1.52 (`e2e-playwright/`, Node del host), `pdfjs-dist` (solo en `e2e-playwright`), backend Flask + `scripts/seed_qa.py` en `amblema---backend` (rama `actualizacion-stack`).

**Spec:** `docs/superpowers/specs/2026-12-08-angular-21-upgrade-design.md`

## Global Constraints

- Rama `actualizacion-stack` en `amblema-front` y en `amblema---backend`. Nada se sube (`git push`) sin preguntar a Fidel.
- Backend siempre con `docker compose -f docker-compose.yml -f docker-compose.e2e.yml up -d` (correo bloqueado, BD `amblema_qa`). Nunca llamar a `/cron/*`.
- Los builds del E2E usan la configuración por defecto (`environment.ts`, `http://localhost:10505/`). Nunca `--configuration=production` en local: `environment.prod.ts` y `scripts/generate-sitemap.js` apuntan a `https://amblema.org/api/`.
- Ningún build del E2E escribe en `dist/` del repo: `git status --short dist/` vacío después de cada build.
- `maxDiffPixels: 50`. Las zonas no deterministas se enmascaran; la tolerancia no sube.
- Las referencias se regeneran solo a propósito y con doble verificación (`npm run verify:dist` dos veces) antes del commit.
- Datos del seed: emails `@example.invalid`, contraseñas `QaUser26` (usuarios) y `QaAdm26!` (superadmin), contenido sintético sin datos reales.
- `seed_qa.py --reset` sin opciones produce exactamente lo mismo que hoy (la suite del backoffice no cambia). El contenido web solo entra con `--with-webcontent`.
- `src/` no cambia de comportamiento en este plan.
- Dependencias de `e2e-playwright` con versión exacta (sin `^`), las mismas que el backoffice.
- Puertos: `ng serve` del front en `2007`, build servida en `2008` (el backoffice usa `2004` y `2006`, el backend `10505`).
- Sin TDD (preferencia de Fidel): primero el cambio y después la prueba que lo fija.
- RAM local de 7,8 GB: no levantar a la vez el contenedor del backoffice y el del front, ni lanzar el prerender con la suite en marcha.

## Review Focus

- **Datos vacíos en una página:** si el seed no rellena una sección (estadísticas de la ficha de escuela, testimonios, posts), la captura sale con huecos y no protege nada. Cada spec de la web pública comprueba antes de capturar que su contenido clave tiene texto (tarea 7).
- **Prerender que no pinta datos:** si el contenedor no alcanza `localhost:10505`, el prerender sale con la plantilla vacía y la referencia se toma mal. La comprobación del HTML exige que el `<body>` de `/` contenga el `aboutUsText` del seed (tarea 8).
- **Fechas del día:** el blog, el anuario y los PDF pintan fechas; se fija el reloj con `page.clock` y el normalizador del PDF enmascara la fecha de generación (tareas 7 y 9).
- **Carrusel en movimiento:** `owl.carousel` y `ngx-owl-carousel-o` rotan solos; sin parar el autoplay las capturas de inicio no son repetibles. Se enmascara o se detiene el carrusel, nunca se sube la tolerancia (tarea 7).
- **Escritura accidental:** un formulario público o un modal de PECA que se envía por error escribe en `amblema_qa`; `verify.sh` compara los recuentos antes y después y falla si cambian (tarea 6).

---

## Hoja de ruta (planes siguientes)

| Plan | Fases del diseño | Se escribe cuando |
|------|------------------|-------------------|
| Este | 0, 0a, 0b | — |
| 2 | 1 (11→12) y 2 (sustitución de librerías View Engine) | Al cerrar este plan, con el inventario |
| 3 | 3 (12→15, Node 16/18, ESLint, `sass`) | Al cerrar el plan 2 |
| 4 | 4 (15→17, fin de `ngcc`, builder `application`, `@angular/ssr`) | Al cerrar el plan 3 |
| 5 | 5 (17→21, Node 22) | Al cerrar el plan 4 |
| 6 | 6 (Docker, scripts, humo, caché, README, build de producción) | Al cerrar el plan 5 |

Cada plan termina en su punto de control y presenta a Fidel el registro de cambios visuales acumulado.

---

### Task 1: Contenedor de desarrollo en Node 14

`docker-compose.dev.yml` usa `devbinaural/angular:8.0.0` con `npm install -g`. Se sustituye por un contenedor reproducible que compila Angular 11 y alcanza el backend local (el prerender de la tarea 8 llama a `localhost:10505` desde dentro).

**Files:**
- Modify: `docker-compose.dev.yml`
- Modify: `package.json` (script `dev` sin cambios de nombre)

**Interfaces:**
- Produces: contenedor `amblema-front-dev-qa`, `working_dir: /app`, repo montado en `/app`, `node_modules` en volumen del repo, `network_mode: host`, comando `npm ci && ng serve --host 127.0.0.1 --port 2007`. Las tareas 6 y 8 ejecutan `docker exec amblema-front-dev-qa sh -c 'cd /app && ...'`.

- [ ] **Step 1:** Reescribir `docker-compose.dev.yml` con imagen `node:14.21.3-bullseye`, `container_name: amblema-front-dev-qa`, `network_mode: host` y el comando de arriba (CLI local, sin `npm install -g`). `package-lock.json` es `lockfileVersion: 1` (npm 6, el de Node 14).
- [ ] **Step 2:** Levantar: `docker compose -f docker-compose.dev.yml up -d` y esperar a que `curl -s localhost:2007 | grep -c '<app-root'` devuelva `1`. Si `node-sass` falla al compilar su binario, anotar la versión resuelta y fijar la imagen de Node que la soporte (Node 14 para `node-sass` 4.14+); no actualizar `node-sass` en este plan.
- [ ] **Step 3:** `docker exec amblema-front-dev-qa sh -c 'cd /app && ng build --aot --output-path=/tmp/e2e-check'` termina sin errores y `git status --short dist/` está vacío.
- [ ] **Step 4: Commit** `Run the Angular 11 dev server in a Node 14 container`.

### Task 2: Integrar las ramas abiertas (fase 0)

**Files:** merges, sin edición manual salvo la resolución de `dist/`.

- [ ] **Step 1 (front):** `git fetch` y en `actualizacion-stack`: `git merge --no-ff origin/ajustes-banner`, después `git merge --no-ff origin/feat/coevaluacion-docente`. En cada conflicto, comprobar que solo hay ficheros bajo `dist/` (`git diff --name-only --diff-filter=U | grep -v '^dist/'` vacío) y resolverlos con el `dist/` de `master`: `git checkout master -- dist/` y eliminar del índice los ficheros de `dist/` que no existen en `master` (`git diff --name-only --diff-filter=A master -- dist/ | xargs -r git rm -q --cached`, y borrarlos del disco). Si aparece un conflicto fuera de `dist/`, parar y avisar a Fidel.
- [ ] **Step 2 (front):** `ajustes-banner` entra sin conflictos pero trae su propio build en `dist/`. Tras los dos merges, dejar `dist/` igual que en `master` con el mismo procedimiento del step 1 y commit `Keep master's dist during the upgrade`. Comprobar: `git diff master --stat -- dist/` vacío y el build de la tarea 1, step 3, sigue pasando.
- [ ] **Step 3 (backend):** en `amblema---backend`, rama `actualizacion-stack`, sin cambios locales: `git merge --no-ff origin/feat/hero-textos-webcontent` y `git merge --no-ff origin/feat/coevaluacion-docente` (sin conflictos comprobado el 2026-12-08). Levantar el backend con el override E2E y comprobar que arranca: `curl -s -o /dev/null -w '%{http_code}' localhost:10505/webcontent` → `200`. Ejecutar los tests de integración nuevos de las ramas (`app/tests/integration/web_content_hero_test.py` y los de coevaluación) dentro del contenedor.
- [ ] **Step 4:** `seed_qa.py --reset` sigue terminando con «Seed completed» y, en `amblema-backoffice/e2e-playwright`, `npm run verify:dist` sigue en verde (las ramas no deben cambiar lo que ve el backoffice; si una captura cambia, parar y avisar: es un cambio de la rama, no de la actualización).

### Task 3: Retirar GitLab CI/CD, `staging` y ficheros basura (fase 0a)

**Files:**
- Delete: `.gitlab-ci.yml`, `.gitlab/`, `.releaserc.yml`, `build.sh`, `deploy.sh`, `et --hard`, `testdisk.log`, `.directory`, `outdated-packages.txt`, `src/environments/environment.staging.ts`
- Modify: `angular.json` (quitar las configuraciones `staging` de `build` y `serve`), `package.json` (scripts), `README.md`

**Interfaces:**
- Produces: scripts `build` = `ng build` (configuración por defecto) y sin `staging`; `build:prod`, `prerender` y los de SSR siguen como están hasta la fase 4/6.

- [ ] **Step 1:** Commit `Remove the unused GitLab CI/CD`: los cinco primeros ficheros y las secciones de `README.md` que explican `build.sh`, `deploy.sh` y el registry, sustituidas por el despliegue real del diseño (nginx `devbinaural/nginx-angular` con `docker-compose.yml`, sirve `dist/browser` versionado según `vhost-template.conf`; desplegar = commit del build de producción con el sí de Fidel; vuelta atrás = commit anterior de `dist/browser`). En el mensaje del commit, recordar que las credenciales siguen en el historial y hay que rotarlas.
- [ ] **Step 2:** Commit `Remove the unused staging configuration`: `environment.staging.ts`, configuraciones `staging` de `angular.json`, scripts `staging` y `build` (pasa a `ng build`). `grep -rn "staging\|146.190.156.102" --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=.git --exclude-dir=docs .` sin resultados.
- [ ] **Step 3:** Commit `Remove stray files`: `et --hard`, `testdisk.log`, `.directory`, `outdated-packages.txt` (lo sustituye el inventario de la tarea 4).
- [ ] **Step 4:** el build de la tarea 1, step 3, sigue pasando.

### Task 4: Inventario de dependencias y retirada de lo muerto (fase 0a)

**Files:**
- Create: `docs/superpowers/specs/2026-12-08-angular-21-dependency-inventory.md`
- Modify: `package.json`, `package-lock.json`, `angular.json` (`scripts`/`styles` si se retira algo), `tsconfig*.json`
- Delete (según la regla del step 3): `karma.conf.js`, `src/test.ts`, `tsconfig.spec.json`, `e2e/`, `src/**/*.spec.ts`

**Interfaces:**
- Produces: el inventario, entrada de los planes 2 a 5. Columnas: paquete, versión actual, ficheros de `src/` que lo importan (número y ruta de ejemplo), uso (componente, módulo, global en `angular.json`), acción prevista (actualizar en el salto N / sustituir por X en fase 2 / retirar ahora) y versión compatible con Angular 21 según context7 o el registro de npm.

- [ ] **Step 1:** Para cada dependencia de `package.json`, contar los usos reales (`grep -rln "from '<paquete>" src`, más `angular.json` `scripts`/`styles` y `require(` en `server.ts` y `scripts/`). Prestar atención a `jquery` (no está en `dependencies` pero `angular.json` carga `node_modules/jquery/dist/jquery.min.js`), `owl.carousel`, `bootstrap.native`, `popper.js`, `array-sort`, `jw-paginate`, `cldr-data`, `sessionstorage`, `postcss-loader`, `angular-spec-generator` y `@schematics/angular` 8.
- [ ] **Step 2:** Escribir el inventario. La tabla de sustituciones del diseño se contrasta aquí; si context7 muestra una alternativa mejor para `ngx-embed-video`, `@ngx-share/core` o `ng2-datepicker`, se anota como propuesta para el plan 2, no se decide aquí.
- [ ] **Step 3:** Karma y Protractor. Regla: los specs que solo comprueban `should create` se retiran. Los que tienen más de un `it(` (`home`, `about`, `sponsors`, `coordinators`, `school-detail`, `static-web-content.service`, `api-web-content.service`, `school`, `eheader`, `blog`) se leen: si alguno fija una lógica que la suite `readonly` no cubre, se anota en el inventario con lo que comprueba y se conserva para migrarlo en el plan 6; si no, se retira. Protractor (`e2e/`) se retira siempre. Se quitan los scripts `test`, `test-coverage` y `e2e` y las dependencias de Karma, Jasmine, Protractor y `angular-spec-generator` si no queda ningún spec.
- [ ] **Step 4:** Retirar las dependencias con cero usos. `npm install` dentro del contenedor para regenerar `package-lock.json` (sigue en `lockfileVersion: 1`), y el build de la tarea 1, step 3, sin errores.
- [ ] **Step 5: Commit** `Inventory the dependencies and drop the unused ones` (inventario y retirada pueden ir en dos commits).

### Task 5: Contenido web en el seed (`amblema---backend`)

**Files:**
- Modify: `scripts/seed_qa.py`
- Create: `scripts/seed_assets/webcontent/` (3 o 4 PNG pequeños, generados, sin fotos reales)

**Interfaces:**
- Produces: `seed_qa.py --reset --with-webcontent`. Nueva función `create_web_content(app: Any, projects: Dict[str, Any]) -> None`, llamada en `main()` después de `create_requests` y antes de `init_lazy_singletons`/`freeze_timestamps`, solo con `--with-webcontent`. Constantes exportables para la suite (copiadas a `e2e-playwright/tests/data.ts` en la tarea 6): `WEB_ABOUT_US_TEXT`, `WEB_POST_TITLES` (lista ordenada) y `WEB_QUILL2_POST_TITLE`.

- [ ] **Step 1:** Implementar `create_web_content` con el `ApiClient` del seed (como profesores y secciones), contra `POST /webcontent?page=<página>` y `POST /webcontent/posts`, validando con los esquemas de `app/blueprints/web_content/models/` (incluidos los campos de héroe que trae `feat/hero-textos-webcontent` y sus valores por defecto de `app/helpers/web_hero_defaults.py`):
  - `homePage`: 2 slides, `aboutUsText` (≤317 caracteres), `environmentText`, `readingText`, `mathText`, `aulaActivaText`, 2 testimonios.
  - `aboutUsPage`, `sponsorPage`, `coordinatorPage`: todos los campos obligatorios, con testimonios donde el esquema los pida.
  - Posts: 4, con fechas fijas distintas; uno (`WEB_QUILL2_POST_TITLE`) con HTML de Quill 2 que incluya `<ol><li data-list="bullet">`, `<ol><li data-list="ordered">`, un enlace, negrita y cursiva.
  - Imágenes desde `scripts/seed_assets/webcontent/` en data URI, como las sube el backoffice.
- [ ] **Step 2:** Comprobar que `GET /schoolspage` devuelve al menos una escuela del seed con PECA y que `GET /schoolspage/<id>` trae estadísticas no vacías para ella. Si no, anotar qué falta y completarlo dentro de `create_web_content` sin tocar lo que hace `--reset` solo.
- [ ] **Step 3:** Verificar:
  - `seed_qa.py --reset --with-webcontent` termina con «Seed completed», y dos ejecuciones seguidas dan los mismos documentos en las colecciones de contenido web (comparar `mongoexport` ordenado sin `_id`).
  - `seed_qa.py --reset` sin la opción deja las colecciones de contenido web como hoy, y `npm run verify:dist` del backoffice sigue en verde sin regenerar nada.
- [ ] **Step 4: Commit** (backend) `Seed the public web content behind --with-webcontent`.

### Task 6: Proyecto Playwright e infraestructura

Copiar de `amblema-backoffice/e2e-playwright/` y adaptar; no reinventar lo que ya está probado allí.

**Files:**
- Create: `e2e-playwright/package.json`, `playwright.config.ts`, `global-setup.ts`, `tsconfig.json`, `.gitignore` (`node_modules`, `.dist`, `.prerender`, `.auth`, `test-results`, `playwright-report`), `README.md`
- Create: `e2e-playwright/tests/fixtures.ts`, `tests/data.ts`, `tests/auth.setup.ts`
- Create: `e2e-playwright/tools/build-dist.sh`, `serve-dist.js`, `verify.sh`, `qa-db-counts.sh`

**Interfaces:**
- Produces:
  - `playwright.config.ts`: exporta `FRONTEND` (`serve` | `dist`), `BASE_URL` (`http://localhost:2007` o `:2008`), `API_URL` (`http://localhost:10505`). Proyectos `setup` (login) y `readonly` (paralelo, `E2E_WORKERS`, 4 por defecto). Mismas opciones de texto determinista, `locale: 'es-VE'`, `timezoneId: 'America/Caracas'`, `maxDiffPixels: 50`, `snapshotPathTemplate` del backoffice.
  - `tests/data.ts`: `COORDINATOR = { email: 'qa-coordinador1@example.invalid', password: 'QaUser26' }` y las constantes de contenido web de la tarea 5.
  - `tests/fixtures.ts`: `test` y `expect` con la fixture `page` del backoffice (lista de hosts permitidos: `localhost`, `127.0.0.1`; aborta Google Maps, reCAPTCHA, Analytics y fuentes externas; anota `api-5xx`).
  - `.auth/coordinator.json`: sesión del coordinador, escrita por `auth.setup.ts` tras el login en `/auth/login`.
  - `tools/build-dist.sh`: build AOT de la configuración por defecto en el contenedor `amblema-front-dev-qa` hacia `/tmp/e2e-dist` y copia a `e2e-playwright/.dist`. En Angular 11 el builder `browser` escribe directamente en `--output-path` (no en `/browser`); el script lo detecta (`browser/` existe o no) para que siga valiendo tras la fase 4. Mismas guardas que el backoffice (sin `amblema.org/api`, con `localhost:10505`) y además falla si `git status --short dist/` no está vacío.
  - `tools/serve-dist.js <dir> <port>`: el del backoffice, pero sirve `<ruta>/index.html` cuando existe antes de caer a `index.html` (como el `try_files` de producción), para que la tarea 8 pueda servir el prerender.
  - `tools/verify.sh`: seed `--reset --with-webcontent`, recuentos antes y después de `--project=readonly`, falla si cambian.
  - Scripts npm: `test:readonly`, `test:update-baseline`, `build:dist`, `build:prerender` (tarea 8), `verify`, `verify:dist`, `report`.

- [ ] **Step 1:** Crear los ficheros. `global-setup.ts` hace las dos comprobaciones del backoffice, con el login del coordinador en lugar del superadmin, y una tercera: `GET /webcontent?page=homePage` devuelve el `WEB_ABOUT_US_TEXT` del seed (si no, el seed se lanzó sin `--with-webcontent`).
- [ ] **Step 2:** Una prueba de humo `tests/smoke-setup.spec.ts` que abre `/` y comprueba que no hay peticiones a hosts fuera de la lista. `npm run verify:dist` en verde.
- [ ] **Step 3: Commit** `Add the Playwright readonly project for the stack upgrade`.

### Task 7: Capturas de la web pública

**Files:**
- Create: `e2e-playwright/tests/web.spec.ts` (+ `-snapshots/`)

**Interfaces:**
- Consumes: `test`/`expect` de `fixtures.ts`, constantes de `data.ts`. Sin sesión (`test.use({ storageState: { cookies: [], origins: [] } })`).

- [ ] **Step 1:** Escribir las pruebas, una por página, con reloj fijo (`page.clock.setFixedTime('2026-12-01T10:00:00-04:00')`), carrusel detenido o enmascarado y Google Maps oculto. Antes de cada captura, una aserción de contenido que demuestre que la página tiene datos:

  | Prueba | Ruta | Aserción previa |
  |---|---|---|
  | `home` (escritorio y móvil 390×844) | `/` | contiene `WEB_ABOUT_US_TEXT` |
  | `about` | `/nosotros` | texto del `aboutUsPage` del seed |
  | `sponsors` | `/padrinos` | texto del `sponsorPage` |
  | `coordinators` | `/coordinadores` | texto del `coordinatorPage` |
  | `schools` | `/escuelas` | nombre de la escuela con PECA del seed |
  | `school-detail` | `/escuelas/<slug>` (slug del `GET /schoolspage` del seed) | una cifra de estadísticas visible |
  | `blog` | `/blog` | los 4 `WEB_POST_TITLES` |
  | `post-quill2` (escritorio y móvil) | `/blog/post/<id del post Quill 2>` | dos listas visibles |
  | `not-found` | `/no-existe` | texto de la 404 |
  | `menu-mobile` | `/` en móvil con el menú abierto | menú visible |
  | `request-forms` | formularios públicos de solicitud de padrino, coordinador y escuela, abiertos y sin enviar | campos visibles |

- [ ] **Step 2:** `npm run test:update-baseline -- tests/web.spec.ts`, revisar cada captura a mano (sin huecos ni spinners) y `npm run verify:dist` dos veces en verde.
- [ ] **Step 3: Commit** `Add the public web screenshots baseline`.

### Task 8: HTML prerenderizado

**Files:**
- Modify: `angular.json` (configuraciones `e2e` en `build`, `server` y `prerender`)
- Create: `e2e-playwright/tools/build-prerender.sh`, `e2e-playwright/tests/prerender.spec.ts` (+ `-snapshots/`), `e2e-playwright/tests/prerender.ts`

**Interfaces:**
- Produces:
  - Configuración `e2e`: `build:e2e` = configuración por defecto con `aot: true` y `outputPath: /tmp/e2e-prerender/browser`; `server:e2e` = sin `fileReplacements` y `outputPath: /tmp/e2e-prerender/server`; `prerender:e2e` con `browserTarget: amblema-web:build:e2e`, `serverTarget: amblema-web:server:e2e`, `routesFile: e2e-playwright/.prerender-routes.txt`, `numProcesses: 2`.
  - `tools/build-prerender.sh`: escribe `.prerender-routes.txt` con las rutas públicas de la tarea 7 (las del seed, consultando `localhost:10505`), ejecuta `ng run amblema-web:prerender:e2e` en el contenedor, copia `/tmp/e2e-prerender/browser` a `e2e-playwright/.prerender`, comprueba las mismas guardas que `build-dist.sh` y falla si `git status --short dist/ src/sitemap.xml prerender-routes.txt` no está vacío.
  - `prerender.ts`: `normalizePrerendered(html: string): PrerenderSnapshot` con `PrerenderSnapshot = { title: string; meta: Record<string, string>; canonical: string | null; text: string }`. `meta` recoge `description`, `og:*` y `twitter:*`; `text` es el texto visible del `<body>` sin `<script>`/`<style>`, con espacios colapsados. Nada de hashes, `_ngcontent-*` ni `ng-version`.

- [ ] **Step 1:** Implementar la configuración, el script y el normalizador (parseo con el DOM de Playwright: `page.setContent(html)` y `evaluate`, sin dependencias nuevas).
- [ ] **Step 2:** `prerender.spec.ts`: una prueba por ruta que lee `.prerender/<ruta>/index.html` del disco, lo normaliza y lo compara con `expect(JSON.stringify(snapshot, null, 2)).toMatchSnapshot('<ruta>.json')`. Prueba extra `home has data`: `text` de `/` contiene `WEB_ABOUT_US_TEXT` y `title` no está vacío.
- [ ] **Step 3:** Script npm `build:prerender` y documentarlo en el README (cuándo regenerarlo: cuando cambia `src/` o el seed). Generar las referencias, revisar los JSON a mano (título y meta reales, texto con el contenido del seed) y repetir build + prueba para confirmar que salen idénticos.
- [ ] **Step 4: Commit** `Check the prerendered HTML of the public routes`.

### Task 9: Área privada y PDF

**Files:**
- Create: `e2e-playwright/tests/private.spec.ts` (+ `-snapshots/`), `e2e-playwright/tests/pdf.spec.ts` (+ `-snapshots/`), `e2e-playwright/tests/pdf.ts`

**Interfaces:**
- Consumes: sesión `.auth/coordinator.json` del proyecto `setup`.
- Produces: `pdf.ts` con `extractPdfText(buffer: Buffer): Promise<string[]>` (una entrada por página, con `pdfjs-dist`, como `exports.ts` del backoffice) y `normalizePdfText(pages: string[]): string[]` que enmascara la fecha de generación (`<date>`).

- [ ] **Step 1:** `private.spec.ts`, una captura por pantalla, con reloj fijo y aserción de contenido previa: `/seleccion-escuela`; pasos previos (`/previous-steps` y un paso con formulario); y en `/peca` del proyecto con PECA del seed: `datos-escuela`, `matricula-escolar-anterior`, `lapso/1/diagnostico-inicial` (tablas y gráficos de AmbLeMario), `lapso/1/olimpiadas-matematicas`, `lapso/1/olimpiadas-lectura`, `agenda-page` (Syncfusion), `imagenes-escuela`, `perfil-usuario`, la página de coevaluación docente y la actividad personalizada del seed (`lapso/1/actividad/<id>`). Un modal de PECA abierto y cerrado sin guardar (el de añadir estudiante o sección).
- [ ] **Step 2:** `pdf.spec.ts`: descargar el PDF de diagnóstico (`pdf-report.service.ts`) y el del anuario (`pdf-yearbook.service.ts`) desde sus botones, extraer y normalizar el texto y comparar con `toMatchSnapshot('<nombre>.json')`. Aserción previa: el texto contiene el nombre de la escuela del seed y al menos una cifra de diagnóstico. Si un PDF se abre en una pestaña nueva en lugar de descargarse, capturar el `popup` como en el backoffice.
- [ ] **Step 3:** Referencias, revisión a mano y `npm run verify:dist` dos veces en verde.
- [ ] **Step 4: Commit** `Add the private area and PDF baseline`.

### Task 10: Cierre de las fases 0, 0a y 0b

**Files:**
- Create: `docs/superpowers/specs/2026-12-08-angular-21-visual-changes.md` (registro de cambios visuales vacío, con la plantilla de entrada: fecha, fase, pantalla, captura antes/después, causa, decisión). Primera entrada: pérdida del build ES5 y de los navegadores antiguos, aceptada por Fidel el 2026-12-08.
- Modify: `e2e-playwright/README.md`, `handoff.md`

- [ ] **Step 1:** Ejecución completa desde cero: backend con el override E2E, `npm run build:dist`, `npm run build:prerender`, `npm run verify:dist` dos veces seguidas en verde, con la duración anotada en el README.
- [ ] **Step 2:** README de la suite: entorno, protecciones, uso (iterar, verificar, regenerar), qué cubre y qué no (`evaluacion-ambiente/:token`, `historical/...`, `pdf-template`, envíos de formularios).
- [ ] **Step 3:** Actualizar `handoff.md` con el estado de la rama y el siguiente paso (plan 2).
- [ ] **Step 4: Commit** `Close phases 0, 0a and 0b of the Angular upgrade`.
- [ ] **Step 5:** Presentar a Fidel el punto de control: ramas integradas, limpieza, inventario (resumen de sustituciones para el plan 2), cobertura de la suite y duración de una verificación.
