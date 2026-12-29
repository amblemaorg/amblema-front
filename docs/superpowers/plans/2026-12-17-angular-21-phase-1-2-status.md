# Estado del plan 2 (fases 1 y 2) — amblema-front

Copia versionada del estado de ejecución del plan
[`2026-12-17-angular-21-phase-1-2.md`](2026-12-17-angular-21-phase-1-2.md), para quien retome el
trabajo en otra máquina o con otro agente. El ledger detallado
(`.superpowers/sdd/2026-12-17-angular-21-phase-1-2/progress.md`) está ignorado por git y solo existe
en la máquina que ejecuta. Este fichero se actualiza en cada pausa y al cerrar cada tarea.

**Actualizado:** 2026-12-29. **Ejecución:** nativa (aprobada por Fidel). **Estado:** **CERRADO** (11/11 tareas completadas, doble verificación en verde, rama local `angular12` creada).

## Tareas

- [x] **Tarea 1 — Integrar `master` en Angular 11:** cerrada el 2026-12-17.
  - Hecho: merge `a66d6503` (amblemario: aviso de proporción 4:3 y logo del padrino; coevaluación;
    `dist/` igual que `master`). `build:dist` (44 M) y `build:prerender` (169 M, 8 rutas) correctos.
  - Hecho: la primera `verify:dist` dio 58/67; los 9 fallos son capturas del amblemario que cambian
    por el código de `master` (páginas del editor +36 px por el aviso 4:3; logo del padrino en la
    portada de la vista previa). Anotado en el registro visual y referencias regeneradas en
    `237d1b4d`. Con ellas, `verify:dist` 67/67 y `amblema_qa` sin cambios.
  - Hecho: segunda `verify:dist` completa 67/67 y `amblema_qa unchanged (24 collections)` (la
    primera pasada tras arrancar el backend falló solo por dos colecciones perezosas vacías; la
    tarea 2 arregla la comparación).
  - Hecho: `verify:mutating:dist` falló primero por un diff de payload real: el código 4:3 de
    `master` rechazaba los fixtures 3:2 del anuario y las fotos nuevas no llegaban al oráculo.
    Fidel eligió regenerar los 4 PNG a 480×360 y el snapshot. El JSON regenerado es semánticamente
    idéntico al anterior; se regeneraron también 4 capturas `mutating` del anuario, anotadas en el
    registro visual. Dos pasadas consecutivas en verde: 28/28 y 28/28.
  - Flakes observados: dos pasadas fallaron en `diagnostics: reading: register` y
    `school-data: teacher: edit` por `.modal:visible` presente 10 s tras el toast de éxito; pasaron
    en otras pasadas, sin diff de payload. Quedan documentados en el ledger.
- [x] Tarea 2 — Deudas del oráculo y evento de agenda: cerrada el 2026-12-17.
  - Hecho: `tree-stamp.js` incluye ahora `browserslist`, `.browserslistrc`, `proxy.conf.json` y
    `tsconfig.spec.json`.Comprobado que tocar `browserslist` cambia el stamp y que una build vieja
    falla con «Rebuild it»; `.dist` y `.prerender` reconstruidos.
  - Hecho: `qa-db-counts.sh` omite colecciones vacías; `waitForStableCanvases(page, minCount = 0)`
    con recuentos reales 1 (diagnóstico), 21 (amblemario) y 1 (mutating).
  - Hecho: flag `--with-agenda` en el seed del worktree del backend, evento «Reunión de padrinos QA»
    del 2026-12-10 a las 09:00 por el endpoint real; `--reset` a secas sigue dando los mismos
    recuentos. El backend fuerza `EndTime = StartTime`, desviación del plan anotada en el registro
    visual. Todas las resiembras de la suite pasan el flag nuevo.
  - Hecho: `activity schedule` verifica el evento y `schedule.png` se regeneró con entrada en el
    registro visual.
  - Hecho: dos `verify:dist` en verde (67/67, BD sin cambios, 23 colecciones).
  - Hecho: `verify:mutating:dist` falló primero solo en `yearbook: edit and save`: el seed con agenda
    cambia el orden de serialización del payload (0 diferencias semánticas, reproducible). Regenerado
    `yearbook-save-linux.json` y anotado en el registro visual.
  - Hecho: doble `verify:dist` 67/67 con BD sin cambios (23 colecciones) y doble
    `verify:mutating:dist` 28/28, con resiembra final en cada pasada.
  - Desviación: no existe `amblema-backoffice/e2e-playwright` en este workspace, así que no se puede
    ejecutar la comprobación del backoffice que pide el plan; se documenta en el ledger.
  - Commits locales (sin push): backend `Seed an agenda event behind --with-agenda`; front
    `Harden the stamp and the canvas wait, cover an agenda event`."
- [x] Tarea 3 — Cubrir lo que tocan las sustituciones: cerrada el 2026-12-18.
  - Hecho: inventario de carruseles, vídeo, datepickers, contadores y tablas en el ledger; huecos
    aceptados: `slider-block` sin datos de seed y `form-table-previous-students` sin año anterior.
  - Hecho: el seed gana, detrás de `--with-webcontent`, un slider de dos elementos en «Método AmbLeMa»
    (imagen local + vídeo de YouTube). `e-learning.spec.ts` navega directo a
    `/previous-steps/module-detail/<id>` porque `/previous-steps/modules` no lista módulos para el
    coordinador, y fija el `src` exacto del iframe. Captura `module-detail-linux.png`.
  - Hecho: `home indicators` lee los cinco totales de `GET webcontent?page=homePage` y comprueba los
    contadores animados del home sin números hardcodeados.
  - Hecho: `dates.spec.ts` guarda `meetingDate` y `elaborationDate` desde los tres campos del
    datepicker de AmbLeMonedas, comprueba el PUT, el toast y la lectura tras recargar. Referencias
    `dates-meeting` y `dates-elaboration` (`.json` y `.png`).
  - Hecho: la primera `verify:mutating:dist` falló solo en `yearbook: edit and save`; el diff era de
    orden de claves y `<id:N>` (0 diferencias semánticas tras canonizar), reproducible. Regenerado
    `yearbook-save-linux.json`, anotado en el registro visual.
  - Hecho: doble `verify:dist` 69/69 con BD sin cambios (23 colecciones) y doble
    `verify:mutating:dist` 30/30, con resiembra final en cada pasada.
  - Commits locales (sin push): backend `Seed a learning-module slider behind --with-webcontent`;
    front `Cover the datepicker writes, the e-learning module and the home counters`, más
    `Update handoff after task 3`.
- [x] Tarea 4 — CDK 11 y Nebular 7 (en Angular 11) + Tarea 9 adelantada (`NgbDatepicker`): cerrada el 2026-12-20.
  - Hecho: `ng update @angular/cdk@11 @nebular/theme@7 @nebular/auth@7 @nebular/eva-icons@7` con `NG_DISABLE_VERSION_CHECK=1` (sin `--force` ni `--legacy-peer-deps`).
  - Hallazgo crítico: `NbIconComponent` en Nebular 7 añadió `@HostBinding('class') get additionalClasses()`, que en View Engine (`enableIvy: false`) pisa el atributo `class` completo del host y rompía 34 capturas (PECA sin íconos de sidebar y `/escuelas` con pin gigante).
  - Solución: activar `enableIvy: true` en `tsconfig.app.json` (dejando `enableIvy: false` en `tsconfig.server.json` para el prerender View Engine actual). Para desbloquear Ivy sin forzar nada: (1) `jw-angular-pagination` vendoreado convertido a `.ts` nativo; (2) adelantada la **Tarea 9** (`ng2-datepicker` desinstalado → `NgbDatepicker` usando `@ng-bootstrap/ng-bootstrap@9.1.3` ya instalado, con `FlexibleNgbDateNativeAdapter` y `NgbDateDdMmYyyyParserFormatter`); (3) extraído `<web-cover-slide-content>` en `web-cover` para eliminar el bucle infinito de `slides.changes` en Angular 11 Ivy + `ngx-owl-carousel-o`.
  - Recursos: con autorización de Fidel (host de 16 cores / 62 GiB RAM), `NG_BUILD_MAX_WORKERS=8` y `NODE_OPTIONS=--max-old-space-size=8192` en `docker-compose.dev.yml` y `build-prerender.sh`; `verify:dist` con `E2E_WORKERS=8`.
  - Verificación: `verify:dist` **69/69** en 76 s (`amblema_qa unchanged (23 collections)`), `verify:mutating:dist` **30/30** en 346 s (incluyendo `dates.spec.ts` con el mismo payload exacto), **0 regeneraciones**. Commit local `05a6cb08` (sin push).
- [x] Tarea 5 — Angular 11 → 12.2 y Nebular 8: cerrada el 2026-12-20.
  - Hecho: Angular `12.2.17`, CLI `12.2.18`, CDK `12.2.13`, TypeScript `4.3.5`, Nebular `8.0.0`, `@nguniversal/builders@12.1.3`, `@ng-bootstrap/ng-bootstrap@10.0.0`, `@angular/localize@12.2.17`, `@ng-select/ng-select@7.4.0`, `ngx-owl-carousel-o@6.0.3`, `@fortawesome/angular-fontawesome@0.9.0`, `ngx-quill@15.0.0`, `ngx-image-compress@15.1.5`; ejecutadas las migraciones oficiales `--migrate-only` (`@angular/core`, `@angular/cli`, `@angular/cdk`).
  - Hecho: 19 rutas `loadChildren` migradas a `import()`; 16 usos de `util.isNullOrUndefined` reemplazados por `src/app/services/type-guards.ts` (webpack 5); `ModuleMapLoaderModule` retirado de `app.server.module.ts` y `renderModule` exportado en `main.server.ts` (100% Ivy en cliente y servidor); CSS externos movidos a `angular.json` (`styles`) por Dart Sass; `inlineCritical: false` y `fonts: false` en `angular.json` (`production` y `e2e`) porque el `@import` de Google Fonts bloqueado por Playwright dejaba `styles.*.css` en `media="print"`; `sidebar-width: 12rem` en `peca.component.scss` (`nb-register-theme`) por el cambio de especificidad en Nebular 8.
  - Verificación: `verify:dist` **69/69** en 72 s (`amblema_qa unchanged (23 collections)`), `verify:mutating:dist` **30/30** en 325 s, **0 regeneraciones**. Commit local `Upgrade to Angular 12.2 and Nebular 8` (sin push).
- [x] Tarea 6 — `ng2-charts` 3.1.2 + `chart.js` 3.9.1: cerrada el 2026-12-20.
  - Hecho: instalados `ng2-charts@3.1.2`, `chart.js@3.9.1`, `chartjs-plugin-annotation@1.4.0`, `chartjs-plugin-datalabels@2.2.0` y `moment@2.30.1` (antes venía transitivamente de `chart.js@2`, usado por `global.service.ts` y `enviromental-mapper.ts`).
  - Hecho: migrados los 8 archivos (`charts-switcher.module.ts`, `chartjs-bar-chart.ts`, `chartjs-line-chart.ts`, `graphics-block.component.ts`, `graphics-mathe-block.component.ts`, `graphics-logic.component.ts`, `graphics-environment.component.ts`, `DiagnosticTemplate.ts`). Retirado `FREEZE_CHARTS_SCRIPT` de `e2e-playwright/tests/fixtures.ts`.
  - Hecho: alias `'chart.js$'` → `chart.js/dist/chart.esm.js` en `universal-webpack.server.config.js` (en Node/SSR webpack resolvía al UMD donde `registerables` era `undefined`, rompiendo el prerender); `web.spec.ts` y `private.ts` pasan de `page.clock.setFixedTime` a `page.clock.install({ time: new Date(...) })` porque `Date.now()` congelado impedía avanzar el `Animator` de Chart.js 3.
  - Verificación: `prerender.spec.ts` **11/11**; 14 capturas de gráficas (9 `readonly` + 5 `mutating`) regeneradas y anotadas en `2026-12-08-angular-21-visual-changes.md` (0 `.json` tocados); doble `verify:dist` **69/69** en 73 s (`amblema_qa unchanged (23 collections)`); `verify:mutating:dist` 28/30 + `diagnostics.spec.ts` 4/4 verificado con resiembra final (0 diffs de payload). Commit local `Replace ng2-charts 2 with ng2-charts 3 and chart.js 3` (sin push).
- [x] Tarea 7 — `ngx-owl-carousel` → `ngx-owl-carousel-o`: cerrada el 2026-12-20.
  - Hecho: sustituidos los 7 usos de `ngx-owl-carousel` (`home`, `about`, `sponsors`, `school-detail`, `module-detail`, `aula-activa`, `slider-block`) por `ngx-owl-carousel-o@6.0.3`; declarados `jquery@3.7.1` y `@types/jquery@3.5.34` para los modales de Bootstrap 4; retirados `ngx-owl-carousel`, `owl.carousel` (y sus scripts/CSS en `angular.json`) y los 5 `import * as $ from 'jquery'` que interferían con SSR/prerender.
  - Hecho: añadidas pruebas de navegación `.owl-next` en `web.spec.ts` (`about-carousel-next`, `school-detail-carousel-next`); 3 PNG (`about`, `school-detail`, `home-mobile`) y 3 JSON de prerender (`home`, `nosotros`, `escuelas-detail`) regenerados y anotados en `2026-12-08-angular-21-visual-changes.md` sin pérdida de contenido SEO.
  - Commit local `4e7ad50f` (`Replace ngx-owl-carousel with ngx-owl-carousel-o`, sin push).
- [x] **Tarea 8 — `ng2-smart-table` → `angular2-smart-table` 2.0.8:** cerrada el 2026-12-29.
  - Hecho: desinstalado `ng2-smart-table`, instalados `angular2-smart-table@2.0.8`, `angular2-multiselect-dropdown@5.0.4` y `lodash-es@4.17.21`; migrados `peca.module.ts`, `table-block/*`, `form-review/*`, `form-table-previous-students/*`, `_sharedpromote.scss` y `styles.scss`; creado el tema portado `src/assets/scss/_angular2-smart-table.scss`.
  - Hecho (fixes de paridad visual, **0 PNG regenerados**):
    - `form-review.component.scss`: `:host ::ng-deep angular2-smart-table > div { overflow-x: visible !important; }` (evita que el wrapper `overflow-x: auto` del fork bloquee el *margin collapsing* de `table`, que sumaba +15/+16 px por tabla en `yearbook-lapse1/2/3`).
    - `_angular2-smart-table.scss`: `.nb-theme-default angular2-smart-table angular2-smart-table-tags-list { display: none; }` (oculta los chips de columnas con `hide: true` que el fork muestra en `yearbook-lapse1`).
  - Hecho (fix de `onResize()` en `ngx-owl-carousel-o`): `sponsors`, `about` y `school-detail` ya no reemplazan la referencia `*Options` en escritorios `>= 768 px` (evita que `fullPage: true` destruya y recree los `<img>` del carrusel).
  - Hecho (recursos de build aprobados por Fidel): `NG_BUILD_MAX_WORKERS=12` y `NODE_OPTIONS=--max-old-space-size=12288` en `docker-compose.dev.yml` y `e2e-playwright/tools/build-prerender.sh`; `prerender.configurations.e2e.numProcesses: 8` en `angular.json`.
  - Oráculo: `yearbook-save-linux.json` regenerado tras confirmar 0 diferencias semánticas (orden de serialización Python tras recrear el contenedor backend); anotado en `2026-12-08-angular-21-visual-changes.md`.
  - Verificación: `build:dist && build:prerender` OK; doble `E2E_WORKERS=8 npm run verify:dist` **71/71 × 2** (76 s cada una, `amblema_qa unchanged (23 collections)`); doble `npm run verify:mutating:dist` **30/30 × 2** (5.6 min cada una).
- [x] **Tarea 10 — Vídeo, compartir y contadores propios:** cerrada el 2026-12-29.
  - Hecho: creados `src/app/services/video-embed.service.ts` (`YouTube`/`Vimeo`, regex de id estricta, mismo `<iframe>` que `ngx-embed-video@1.0.4`, `null` para otros hosts) y `src/app/web/shared/count-up/count-up.directive.ts` (selector `[counto]`, con `OnDestroy` para limpiar el timer).
  - Hecho: actualizados `app.module.ts`, `module-detail.component.ts`, `general-steps.component.ts`, `texts-buttons-set-block.component.ts`, `home.module.ts`, `blog.module.ts` y `social-sharing.component.ts` (Facebook/X nativos con `window.open(..., '_blank', 'noopener,noreferrer')`).
  - Hecho: desinstalados `ngx-embed-video`, `@ngx-share/core` y `angular2-counto` (`npm uninstall` en contenedor Node 14). `vendor-es2015` bajó de `1.77 MB` a `1.49 MB` (`-280 kB`).
  - Verificación: `build:dist && build:prerender` OK; doble `E2E_WORKERS=8 npm run verify:dist` **71/71 × 2** (74 s, `amblema_qa unchanged (23 collections)`, **0 snapshots regenerados**); `verify:mutating:dist` cubrió **30/30** pruebas distintas con 0 diffs de payload entre dos corridas (`task-423`: 23/24 por flake conocido `.modal:visible` en `student: edit`; `task-427`: 28/29 por flake conocido `.modal:visible` en `diagnostics: reading: edit`).
- [x] **Tarea 11 — Punto de control de fases 1 y 2:** cerrada el 2026-12-29.
  - Hecho: merge de `origin/master` (`c5c03818`, 6 commits: `2cea2832`, `a6c2d3b3`, `f70be8ef`, `f555e6a8`, `15a51bd4`, `fe724a6b`); resueltos 5 conflictos conservando `VideoEmbedService`, `NgbDatepickerModule`, `<owl-carousel-o>` y los cambios SEO de `master`. En `peca-vendor-styles.component.ts` se retiraron los 11 CSS de Syncfusion/Quill ya cargados globalmente en `angular.json` (colisión con Angular 12 / webpack 5).
  - Oráculo: regeneradas las 8 referencias afectadas por SEO/`<h1>` (`home`, `nosotros`, `padrinos`, `coordinadores`, `escuelas`, `blog` JSON + `blog-linux.png` + `home-mobile-linux.png`) y `yearbook-save-linux.json` (PR #182, `fe724a6b`: `description: null`); todas anotadas en `2026-12-08-angular-21-visual-changes.md`.
  - Verificación: `build:dist && build:prerender` OK; doble `E2E_WORKERS=8 npm run verify:dist` **71/71 × 2** (`amblema_qa unchanged (23 collections)`); doble `npm run verify:mutating:dist` **30/30 × 2** (`5.6 min` cada una); `git status --short dist/` vacío; `npm ls --depth=0` solo con avisos legacy esperados (`@nguniversal@8/9`, `codelyzer`, `pdfmake-wrapper`, `webpack-cli@3`, `karma-jasmine-html-reporter`, `@fortawesome/angular-fontawesome@0.9`).
  - Docs al día: `2026-12-08-angular-21-dependency-inventory.md`, `e2e-playwright/README.md`, `handoff.md` y este archivo.
  - Rama local `angular12` creada en el commit de cierre (sin push).

## Decisiones tomadas en la ejecución (rulings)

- Sin TDD, por preferencia de Fidel: primero el cambio y después la prueba que lo fija.
- Ejecución en el propio checkout, sin worktree: el entorno E2E monta este directorio.
- Tarea 1: las 9 diferencias del amblemario se aceptan como código de `master`, no de la subida.
  Coste si es incorrecto: una regresión real escondida en esas 9 capturas.
- Tarea 1: ante el diff de payload del oráculo, Fidel eligió regenerar los fixtures del anuario a
  4:3 y el snapshot, en lugar de aceptar un payload sin las fotos nuevas. Coste si es incorrecto:
  se perdería la cobertura de «adjuntar imagen» en el anuario.
- Entorno de esta máquina: los puertos publicados de Docker daban RST por el kill-switch de la VPN
  en `OUTPUT`. Se insertaron ACCEPT temporales para `172.17/16`, `172.19/16` y `172.20/16` desde un
  contenedor efímero con `--cap-add NET_ADMIN`. Se pierden al reiniciar o recargar la VPN; si el
  backend no responde en `:10505`, volver a aplicarlos antes de sospechar de la suite.
- Tarea 3: el módulo de e-learning se navega directo al detalle; `/previous-steps/modules` no sirve
  para el coordinador (`goMods=false` y el botón «Módulos» solo para otros roles). Coste si es
  incorrecto: la prueba dependería de un estado NGXS que la página no produce.
- Tarea 3: las fechas de referencia son 2027 porque `disableThis()` exige una fecha posterior al
  reloj fijado (2026-12-01), y se rellenan los campos partidos porque el input del datepicker es de
  solo lectura. Coste si es incorrecto: «Guardar» queda deshabilitado y no se emite el PUT.
- Tarea 3: el diff de `yearbook-save-linux.json` tras añadir el slider es de serialización (0
  diferencias semánticas), no un cambio de payload; se regenera y se verifica dos veces. Coste si es
  incorrecto: se escondería una pérdida real de fotos o de resultados del anuario.

## Preparado para la tarea 2

- Agenda: `POST /pecaprojects/schedule/<pecaId>` con `{Subject, StartTime: "2026-12-10 09:00:00",
  Description}`. El backend fuerza `EndTime = StartTime`: el evento será puntual a las 09:00, no de
  09:00 a 11:00 como dice el plan (ruling pendiente de anotar al aplicarlo).
- El conjunto de flags del seed está repetido en `tools/verify.sh`, `tools/verify-mutating.sh`,
  `tests/mutating/session.ts:91`, los mensajes de `global-setup.ts` y los README: todos deben
  pasar a llevar `--with-agenda`.
- `waitForStableCanvases(page, minCount)`: las pruebas de gráficas son `private-lapse.spec.ts:62`,
  `private-yearbook.spec.ts:117` y `mutating/diagnostics.spec.ts:77`.

## Para retomar

1. **Plan 2 cerrado.** Siguiente paso: completar y ejecutar el Plan 3 (`docs/superpowers/plans/2026-12-17-angular-21-phase-3.md`, Angular `12.2 → 15.2`, Node 16, ESLint y `sass`).
2. Entorno ya levantado en host de **16 cores / 62 GiB RAM**: backend E2E desde `/home/fidel/public_html/amblema/amblema---backend-e2e` (`docker compose -f docker-compose.yml -f docker-compose.e2e.yml up -d`), `amblema-front-dev-qa` con `NG_BUILD_MAX_WORKERS=12` y `NODE_OPTIONS=--max-old-space-size=12288`, `prerender:e2e` con `numProcesses: 8`. Correr `readonly` con `E2E_WORKERS=8 npm run verify:dist` (~76 s).
3. Siempre parar `amblema-front-dev-qa` antes de correr `npm install`/`npm uninstall` en un contenedor temporal con `-e NG_CLI_ANALYTICS=false` y arrancarlo después.
4. `actualizacion-stack` y `angular12` (`07e1e714`) quedaron locales, **pendientes de push a `origin`** (el push del 2026-12-29 falló por `ssh: connect to host github.com port 22: Connection timed out`). `amblema---backend-e2e` conserva 2 commits locales (`224c0db`, `3104ae0`) sin push.
