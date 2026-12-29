# handoff — amblema-front

Foto del estado a 2026-12-29: **plan 3 (fase 3) EN CURSO — Tareas 1 y 2 cerradas** (`angular13` en `3bb73d63`, ESLint en `ff09f93e`): **Angular 13.4.0 + Nebular 9.0.3 + `@nguniversal/*` 13.1.1 (sin `module-map-ngfactory-loader`) + ESLint 13.5.0** (recuento inicial sin corregir: **284 problemas — 264 errores, 20 warnings, 43 autofixables**; aún en Node 14 y `node-sass`). Verificación tras cada tarea: Tarea 1 `verify:dist` **71/71** (75 s, 0 regeneraciones) y `verify:mutating:dist` **30/30** (345 s, 0 diffs de payload); Tarea 2 `verify:dist` **71/71** (77 s, 0 regeneraciones); `dist/` intacto. Estado detallado: `docs/superpowers/plans/2026-12-17-angular-21-phase-3-status.md`. Plan 2 (fases 1 y 2) cerrado previamente en rama local `angular12` (`07e1e714`).

## Estado de la rama
- Rama `actualizacion-stack`, **con commits locales pendientes de push a `origin`** (Tareas 1 y 2 de fase 3 en `ec1e6400`, `3bb73d63` y `ff09f93e` + commit de cierre de sesión; el push del 2026-12-29 falló por
  `ssh: connect to host github.com port 22: Connection timed out`).
  Ramas locales `angular12` (`07e1e714`) y `angular13` (`3bb73d63`), también pendientes de push a `origin`.
  Base `0657c76b` (plan de las fases 0, 0a y 0b), con `origin/master` integrado hasta `fe724a6b` (`c5c03818`).
- El backend (`~/Projects/ROIBACK/amblema---backend`, rama `actualizacion-stack`) sí se subió a
  GitHub el 2026-12-08.
- Árbol de trabajo limpio salvo lo de este cierre; sin stash.
- `src/` no cambia de comportamiento en este plan; `dist/` intacto (versionado y desplegado).

## Qué entregaron las fases 0, 0a y 0b
- **Fase 0:** contenedor de desarrollo en Node 14 (`amblema-front-dev-qa`, `ng serve` en `:2007`);
  integradas `origin/ajustes-banner` y `origin/feat/coevaluacion-docente`; sembrado del backend con
  contenido web y anuario aprobado (`seed_qa.py --with-webcontent --with-yearbook`, `--approve-yearbook`).
- **Fase 0a (limpieza):** retirados GitLab CI/CD, configuración staging, ficheros sueltos,
  dependencias sin uso, Protractor y 43 specs de Karma. Inventario de dependencias en
  `docs/superpowers/specs/2026-12-08-angular-21-dependency-inventory.md`.
- **Fase 0b (oráculo):** suite Playwright en `e2e-playwright/` (ver su README):
  `readonly` (capturas de la web, HTML prerenderizado, área PECA, estructura de PDF) y `mutating`
  (datos de la escuela, diagnósticos, olimpíadas y anuario de punta a punta). Verificación final
  (2026-12-08): `verify:dist` 66 pruebas en verde dos veces (unos 6 min) y `verify:mutating`
  28 en verde dos veces (unos 16 min); duraciones en el README.
- Registro de cambios visuales iniciado:
  `docs/superpowers/specs/2026-12-08-angular-21-visual-changes.md` (primera entrada: pérdida del
  build ES5, aceptada el 2026-12-08).

## Hallazgos y defectos previos fijados (no se corrigen: se anotan)
Detalle en `e2e-playwright/README.md`, secciones «Defectos previos fijados» y «Notas de entorno».
- Olimpíada de matemática: quitar envía PATCH y el backend responde 405; inscribir envía un segundo
  POST vacío.
- Anuario: PATCH con doble barra, POST completo en cada guardado, estado «Pendiente» tras guardar,
  `[object Object]` en la vista previa y página vacía final en el PDF.
- `GET /webcontent` da 500 con la BD vacía; «Taller inicial» sale dos veces (por comprobar);
  Estudiantes pierde grado y sección tras alta, edición o importación.
- Hueco: `matricula-escolar-anterior` se queda en «Cargando...» (falta año escolar anterior);
  sin cobertura de `evaluacion-ambiente/:token`, `historical/...`, `pdf-template` fuera del anuario,
  envíos de formularios públicos ni flujos con correo.
- Entorno: 4 carpetas huérfanas (PDF de root) en `resources/files/school_years` del backend; Fidel decide.
- Gráficas: `settle()` espera a canvas estables (cualquier librería); `FREEZE_CHARTS_SCRIPT` es solo
  un acelerador de Chart.js 2. El PDF del
  anuario es raster: recomendable una comparación de píxeles antes de cambiar de librería de PDF.

## Próxima sesión
- [ ] **Siguiente paso concreto: ejecutar Tarea 3 del Plan 3 (`docs/superpowers/plans/2026-12-17-angular-21-phase-3.md`)** — Node `16.20.2-bullseye` y `node-sass` → `sass`, y continuar Tareas 4–6 (Angular `13.4 → 14.3 → 15.2`, RxJS 7, NGXS 3.8, `ngx-quill` 20, Nebular 11).
  - **Decisiones ya aprobadas por el Ing. Fidel (2026-12-29):** (1) modificar `docker-compose.dev.yml` de `node:14.21.3-bullseye` → `node:16.20.2-bullseye` (etiquetando antes la imagen actual como `amblema-front-node14`); (2) **Opción B** para `pdfmake-wrapper@2.1.3` con npm 8 (`overrides` en `package.json`, y resolver peers legacy de `karma-jasmine-html-reporter` / `webpack-cli@3` si npm 8 los rechaza, sin `--legacy-peer-deps` ni `--force`).
  - Estado versionado: `docs/superpowers/plans/2026-12-17-angular-21-phase-3-status.md`.
- [x] Host actual: 16 cores / 62 GiB RAM. `docker-compose.dev.yml` y `build-prerender.sh` usan
  `NG_BUILD_MAX_WORKERS=12` y `NODE_OPTIONS=--max-old-space-size=12288`; `angular.json` (`prerender:e2e`)
  usa `numProcesses: 8`; correr `readonly` con `E2E_WORKERS=8 npm run verify:dist` (~75 s).
- [ ] Ramas `actualizacion-stack`, `angular12` (`07e1e714`) y `angular13` (`3bb73d63`): locales, **pendientes de push a `origin`** (el
  push del 2026-12-29 falló por `ssh: connect to host github.com port 22: Connection timed out`).
  El backend E2E (worktree `amblema---backend-e2e`) conserva 2 commits locales (`224c0db`,
  `3104ae0`) sin push.
- [ ] Para verificar en otra máquina o con otro agente: `e2e-playwright/SETUP.md`. Un entorno admite
  una sola suite a la vez.
- [ ] Recursos: con bookcore levantado, el `build:dist` en frío llevó el contenedor a 4,3 GB; mejor
  sin bookcore durante los builds.
- [ ] Mantener `npm run verify:dist` y `npm run verify:mutating` en verde en cada salto; regenerar
  referencias solo con la entrada anotada en el registro de cambios visuales.
- [ ] **Notas para el plan 2** (cierre de fase 0, endurecimiento del oráculo):
  - Tras cada cambio del lockfile: `docker exec amblema-front-dev-qa npm ci` y
    `docker restart amblema-front-dev-qa` (el `ng serve` en marcha se queda con errores viejos).
    Después `npm run build:dist` y `npm run build:prerender`: el `.build-stamp` hace fallar
    `verify:dist` si no se reconstruyó.
  - Quitar los scripts mixtos `build:ssr`, `build:client-and-server-bundles` y
    `build:client-and-server-all-bundles` de `package.json` en el plan 6 como muy tarde (mezclan un
    build por defecto con `server:production`; `npm run build` escribe un build de desarrollo en el
    `dist/browser` versionado).
  - Roturas ruidosas **esperadas** en el plan 2 que NO se arreglan regenerando referencias: (1) Angular 12
    pasa el `build` a `production` por defecto (`build-dist.sh` ya fuerza `--configuration=e2e`; si
    aun así falla la guarda de `amblema.org/api`, es un fallo real de configuración); (2) la
    animación de chart.js 3 (la espera de canvas estables de `settle()` es la puerta; si no
    se estabiliza, es un fallo); (3) el banner de licencia de Syncfusion (la captura de la agenda ya no
    lleva máscara: la decisión es registrar la clave, no enmascarar); (4) los breakpoints del sidebar de
    Nebular; (5) el marcado de `ngx-owl-carousel-o` (la captura `home-cover-first-slide` del héroe va
    sin máscara). Cada una se decide con Fidel y se anota en el registro de cambios visuales.
  - **Antes de la primera subida de Syncfusion:** sembrar al menos un evento de la agenda en
    diciembre de 2026 detrás de un flag nuevo de `seed_qa.py` (`--reset` sin opciones no puede
    cambiar), porque hoy `schedule.png` fija solo la cuadrícula vacía del mes.
- [ ] Antes de arrancar: backend con `docker-compose.e2e.yml` y contenedor `amblema-front-dev-qa`
  levantados; el contenedor del backoffice, apagado (RAM de 7,8 GB).
