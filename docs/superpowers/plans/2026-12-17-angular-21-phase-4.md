# Actualización a Angular 21 — Fase 4: Angular 15 → 17, Node 18, fin de `ngcc`, builder `application` y prerender con `@angular/ssr` (amblema-front)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar `amblema-front` en Angular 17.3 con Node 18, sin ninguna librería View Engine (`ngcc` desaparece en la 16), con el builder `application` (esbuild) y el prerender estático con `@angular/ssr` en lugar de `@nguniversal` + `server.ts` + webpack, con `readonly` (prerender incluido) y `mutating` en verde en la 17.

**Architecture:** Primero se actualiza el runtime a Node 18 y se sustituye `@syncfusion/ej2-angular-schedule` (View Engine) por un componente propio liviano (aún en Angular 15.2) para aislar su diff visual. Luego se salta a Angular 16.2 con `angular2-smart-table@3.8.0` (retirando `ng2-completer` y `angular2-multiselect-dropdown`, fin definitivo de `ngcc`). Por último, como `@nguniversal/*` termina en la 16.2.0, el salto a Angular 17.3 incorpora directamente `@angular/ssr@17.3.17` y el builder `application` (esbuild) con prerender estático vía `prerender.routesFile`.

**Tech Stack:** Angular 15.2 → 16.2 → 17.3, Node 16.20.2 → 18.20.8 (npm 10), Nebular 11 → 12 → 13, `@angular/ssr` 17.3.17, Playwright 1.52 (`e2e-playwright/`), backend Flask + `scripts/seed_qa.py` (`amblema---backend-e2e`, rama `actualizacion-stack`).

**Spec:** `docs/superpowers/specs/2026-12-08-angular-21-upgrade-design.md` (fase 4 y sección «Prerender»); inventario `docs/superpowers/specs/2026-12-08-angular-21-dependency-inventory.md`; registro visual `docs/superpowers/specs/2026-12-08-angular-21-visual-changes.md`.

## Antes de ejecutar

- [x] Plan 3 cerrado (rama local `angular15` en `9ae6273d`, `verify:dist` 71/71 × 2 y `verify:mutating:dist` 30/30 × 2, 0 regeneraciones).
- [x] Tabla de versiones verificada con `npm view <pkg>@<v> version peerDependencies engines` el 2026-12-29.
- [x] Inventario de librerías View Engine (`__ivy_ngcc__`) confirmado: solo 3 (`angular2-multiselect-dropdown@5.0.4`, `ng2-completer@9.0.1`, `@syncfusion/ej2-angular-schedule@19.4.55`).
- [x] Inventario de accesos a `window`/`document`/`localStorage`/`sessionStorage`/`navigator` en rutas SSR realizado (`sponsors.component.ts:28`, `about.component.ts`, `bg-heading.component.ts`, `global.service.ts`, `header.component.ts`, `aula-activa.component.ts`, `charts-switcher.component.ts`, `app-routing.module.ts`).
- [x] Decisiones aprobadas por el Ing. Fidel (2026-12-29):
  1. Autorizado actualizar `docker-compose.dev.yml` de `node:16.20.2-bullseye` → `node:18.20.8-bookworm` (etiquetando antes `node:16.20.2-bullseye` como `amblema-front-node16`).
  2. **Opción B** para `@syncfusion/ej2-angular-schedule@19.4.55`: sustituir por un componente propio liviano sin licencia (solo lectura, vistas `Mes` y `Listado`, navegación mensual + `Hoy` + detalle de evento), retirar los 9 CSS globales de Syncfusion y `cldr-data`, y anotar `schedule-linux.png` en el registro visual.
  3. Prerender `@angular/ssr@17.3.17`: usar `prerender.routesFile` (reutilizando `prerender-routes.txt` y `e2e-playwright/.prerender-routes.txt`, sin tocar `scripts/generate-sitemap.js`) y retirar `TransferHttpCacheModule` + `BrowserTransferStateModule` de los 4 módulos privados de `previous-steps` sin activar hidratación (`provideClientHydration`).
- [x] Global Constraints y Review Focus documentados.

## Global Constraints

- Rama `actualizacion-stack` en `amblema-front`. Nada se sube (`git push`) sin autorización explícita del Ing. Fidel.
- Backend E2E siempre con `docker compose -f docker-compose.yml -f docker-compose.e2e.yml up -d` (correo bloqueado, BD `amblema_qa`). Nunca `/cron/*`.
- Builds del E2E: `npm run build:dist` (configuración `e2e`) y `npm run build:prerender` desde `e2e-playwright/`. Nunca `--configuration=production`; nunca escriben en `dist/`.
- `docker-compose.dev.yml` y `build-prerender.sh` usan `NG_BUILD_MAX_WORKERS=12` y `NODE_OPTIONS=--max-old-space-size=12288`; correr `readonly` con `E2E_WORKERS=8 npm run verify:dist` (usando Node 22 de nvm en el host: `PATH="/home/fidel/.nvm/versions/node/v22.23.4/bin:$PATH"`).
- Antes de ejecutar `npm install`/`npm uninstall`/`ng update`: parar `amblema-front-dev-qa`, correr en contenedor temporal (`node:18.20.8-bookworm` desde Tarea 1) con `--user 1000:1000 -e HOME=/tmp -e NG_CLI_ANALYTICS=false -e NG_DISABLE_VERSION_CHECK=1 -e NODE_OPTIONS=--max-old-space-size=12288 -w /app`, y arrancar `amblema-front-dev-qa` al terminar.
- `maxDiffPixels: 50` no se toca. Las referencias se regeneran solo a propósito, con entrada en el registro visual y doble verificación antes del commit.
- Política de diffs: diff visual legítimo de librería o sustitución aprobada → se acepta, se anota y se regenera con doble verificación; regresión → se corrige; **diff de payload (`mutating`) o pérdida de contenido SEO en el prerender → parar y consultar al Ing. Fidel.**
- Versiones exactas, nunca `@latest`. Prohibidos `--force` y `--legacy-peer-deps`.
- No modificar archivos protegidos (`docker-compose.dev.yml`, `vhost-template.conf`, `prod.Dockerfile`, `.env*`, plantillas Nginx) sin confirmación previa del Ing. Fidel.
- No se moderniza el código ni se corrigen los defectos previos fijados (`e2e-playwright/README.md`) ni los 284 avisos de ESLint: solo lo que exige cada salto o sustitución.

## Review Focus (cinco riesgos con su prueba)

1. **Sustitución de Syncfusion (`schedule-block.component.*`):** retirar `@syncfusion/ej2-angular-schedule`, los 9 CSS de `angular.json` y `cldr-data` puede afectar estilos globales o el calendario de `/peca/agenda-page`. Prueba: `build:dist`, `verify:dist` completo (`schedule-linux.png` revisada visualmente, anotada y regenerada con doble verificación; el resto 70/70 sin diffs).
2. **Fin de `ngcc` y `angular2-smart-table@3.8.0` en Angular 16:** cambia `valuePrepareFunction(value, cell)` (la fila es `cell.getRow().getData()`), `onComponentInitFunction` → `componentInitFunction`, desaparece `ViewCell` y cambian clases CSS internas; se retiran `ng2-completer` y `angular2-multiselect-dropdown`. Prueba: todas las tablas en `verify:dist` y `verify:mutating:dist` (`school-data`, `diagnostics`, `olympics`, `yearbook`).
3. **Prerender con `@angular/ssr@17.3.17` y builder `application` (sin `domino` ni `localstorage-polyfill`):** accesos no protegidos a `window`/`document`/`localStorage`/`$` en rutas públicas pueden romper el prerender o vaciar HTML SEO. Prueba: `prerender.spec.ts` en las 8 rutas públicas sin pérdida de `<title>`, metas, canonical ni texto visible.
4. **esbuild + CommonJS / assets / scripts globales:** `xlsx`, `pdfmake`, `pdfmake-wrapper`, `html2pdf.bundle.min.js`, `jquery` + `bootstrap.min.js` y `url("~src/assets/...")` en `module-detail.component.scss`. Prueba: `build:dist`, `build:prerender`, `verify:dist` (PDF + web + PECA) y `verify:mutating:dist`.
5. **Salida `dist/browser` + `index.csr.html` vs `vhost-template.conf`:** revisar qué archivos genera el builder `application` (`index.html`, `index.csr.html`, `<ruta>/index.html`, `prerendered-routes.json`) y proponer al Ing. Fidel cualquier ajuste en `vhost-template.conf` antes de tocarlo.

## Versiones verificadas (`npm view`, 2026-12-29)

| Paquete | 15 (plan 3) | 16 | 17 |
|---|---|---|---|
| `@angular/*` | 15.2.10 | 16.2.12 | 17.3.12 |
| `@angular/cli` & `@angular-devkit/build-angular` | 15.2.11 | 16.2.16 | 17.3.17 |
| `@angular/cdk` | 15.2.9 | 16.2.14 | 17.3.10 |
| `@angular/ssr` | — | — | 17.3.17 |
| `@nebular/{theme,auth,eva-icons}` | 11.0.1 | 12.0.0 | 13.0.0 (peer `^17.1.0`) |
| `@ng-bootstrap/ng-bootstrap` | 14.2.0 | 15.1.2 | 16.0.0 (`@popperjs/core@2.11.8`) |
| `@ng-select/ng-select` | 10.0.4 | 11.2.0 | 12.0.7 |
| `ngx-owl-carousel-o` | 15.0.2 | 16.0.1 | 17.0.1 |
| `angular2-smart-table` | 2.10.1 | 3.8.0 (retira `ng2-completer` y `angular2-multiselect-dropdown`) | 3.8.0 |
| `ngx-quill` (Quill 1.3.7) | 21.0.2 | 23.0.3 | 24.0.5 |
| `@ngxs/{store,storage-plugin}` | 3.8.2 | 3.8.2 | 3.8.2 (peer `<18`) |
| `@fortawesome/angular-fontawesome` | 0.12.1 | 0.13.0 | 0.14.1 |
| `angular-svg-icon` | 15.0.0 | 16.0.0 | 17.0.0 |
| `ng-recaptcha` | 11.0.0 | 12.0.2 | 13.2.1 |
| `ngx-toastr` | 16.2.0 | 17.0.2 | 18.0.0 |
| `ng2-charts` (`chart.js@3.9.1`) | 4.1.1 | 5.0.4 | 6.0.1 |
| `ngx-image-compress` | 18.1.7 | 18.1.7 | 18.1.7 |
| `@nguniversal/{builders,express-engine,common}` | 15.2.1 | 16.2.0 | **retirar en Tarea 4** (`@angular/ssr`) |
| `@angular-builders/custom-webpack` | 15.0.0 | 16.0.0 | **retirar en Tarea 4** (builder `application`) |
| `@angular-eslint/*` | 15.2.1 | 16.3.1 | 17.5.2 |
| `@syncfusion/ej2-angular-schedule` + `cldr-data` | 19.4.55 / ^36.0.1 | **retirar en Tarea 2** (componente propio) | — |
| `typescript` | 4.9.5 | 5.1.6 | 5.4.5 |
| `zone.js` | ~0.11.4 | 0.13.3 | 0.14.10 |
| Node (imagen) | `16.20.2-bullseye` | `18.20.8-bookworm` (desde Tarea 1) | `18.20.8-bookworm` |

## Tareas

### Task 1: Node 18 (en Angular 15.2)
- Etiquetar `node:16.20.2-bullseye` como `amblema-front-node16`.
- Actualizar `docker-compose.dev.yml` a `node:18.20.8-bookworm` *(autorizado el 2026-12-29)*.
- Recrear `amblema-front-dev-qa`, verificar `npm ci` limpio en Node 18 (npm 10) sin `--legacy-peer-deps` ni `--force`, `build:dist`, `build:prerender` y `E2E_WORKERS=8 npm run verify:dist`.
- Commit local.

### Task 2: Sustituir `@syncfusion/ej2-angular-schedule` por calendario propio liviano (aún en Angular 15.2)
- Reescribir `schedule-block.component.{ts,html,scss}` como calendario propio de solo lectura con el mismo diseño visual limpio (cabecera con `<`, `>`, selector de mes/año en español, `HOY`, pestañas `MES` y `LISTADO`, cuadrícula mensual 7 columnas con día actual marcado y chips de eventos con detalle al hacer clic, vista `LISTADO` con hora y título).
- Retirar `ScheduleModule` de `peca.module.ts`, retirar `@syncfusion/ej2-angular-schedule` y `cldr-data` de `package.json` y `package-lock.json`, y retirar los 9 CSS de `@syncfusion/*` de `angular.json`.
- Verificar `build:dist`, `build:prerender`, `verify:dist` (confirmar que solo cambia `schedule-linux.png`), revisar captura visualmente, anotar en `docs/superpowers/specs/2026-12-08-angular-21-visual-changes.md`, regenerar `schedule-linux.png` y verificar `verify:dist` × 2.
- Commit local.

### Task 3: Angular `15.2 → 16.2`, `angular2-smart-table@3.8.0` y fin de `ngcc`
- Actualizar paquetes exactos a sus versiones 16.x (`angular2-smart-table@3.8.0`, `typescript@5.1.6`, `zone.js@0.13.3`, `@nebular/*@12.0.0`, `@nguniversal/*@16.2.0`, etc.); desinstalar `ng2-completer` y `angular2-multiselect-dropdown`.
- Ejecutar migraciones `--migrate-only` de `@angular/core`, `@angular/cli`, `@angular/cdk`, `@angular-eslint/schematics`.
- Adaptar el código a `angular2-smart-table@3.8.0` (`valuePrepareFunction(value, cell)` → `cell.getRow().getData()`, `onComponentInitFunction` → `componentInitFunction`, sin `ViewCell`, revisar selectores en `_angular2-smart-table.scss` y `form-review.component.scss`).
- Verificar `build:dist`, `build:prerender`, `E2E_WORKERS=8 npm run verify:dist`, `npm run verify:mutating:dist`.
- Commit local y rama local `angular16`.

### Task 4: Angular `16.2 → 17.3`, builder `application` (esbuild) y prerender con `@angular/ssr`
- Actualizar paquetes exactos a sus versiones 17.x (`@angular/*@17.3.12`, `@angular/ssr@17.3.17`, `@nebular/*@13.0.0`, `typescript@5.4.5`, `zone.js@0.14.10`, etc.).
- Retirar `@nguniversal/*`, `@angular-builders/custom-webpack`, `domino`, `localstorage-polyfill`, `sessionstorage`, `express`, `@types/express`, `@types/express-serve-static-core`, `webpack-node-externals`, `ts-loader`, `webpack-cli`; eliminar `server.ts`, `webpack.server.config.js`, `universal-webpack.server.config.js`, `tsconfig.server.json`, `src/server-polyfills.ts` y los scripts SSR mixtos obsoletos en `package.json`.
- Ejecutar migraciones `--migrate-only` de `@angular/core`, `@angular/cli`, `@angular/cdk`, `@angular-eslint/schematics` (sin control flow).
- Migrar `angular.json` al builder `@angular-devkit/build-angular:application` con `browser`, `server: "src/main.server.ts"`, `prerender: { routesFile: ... }` (configuración `e2e` apuntando a `e2e-playwright/.prerender-routes.txt` y `outputPath: "/tmp/e2e-prerender"`), y ajustar `src/main.server.ts` + `src/app/app.server.module.ts`.
- Retirar `TransferHttpCacheModule` y `BrowserTransferStateModule` de los 4 módulos de `previous-steps` (sin hidratación).
- Proteger accesos a `window`/`document`/`localStorage`/`navigator`/`$` en rutas SSR y corregir `url("~src/assets/...")` si esbuild lo rechaza.
- Adaptar `e2e-playwright/tools/build-dist.sh` y `e2e-playwright/tools/build-prerender.sh` al builder `application` (sin escribir jamás en `dist/`).
- Revisar los archivos generados frente a `vhost-template.conf` (proponer cambios al Ing. Fidel antes de tocarlo).
- **Puerta:** `prerender.spec.ts` en verde en las 8 rutas sin pérdida de contenido SEO; `verify:dist` y `verify:mutating:dist` en verde.
- Commit local.

### Task 5: Punto de control de la fase 4
- Build limpio, prerender, `E2E_WORKERS=8 npm run verify:dist` × 2, `npm run verify:mutating:dist` × 2.
- Verificar `npm ls --depth=0` limpio y anotar recuento de ESLint.
- Actualizar inventario, `e2e-playwright/README.md`, `handoff.md`, `2026-12-17-angular-21-phase-4-status.md`; crear rama local `angular17`; presentar registro visual y hallazgos de `vhost-template.conf` al Ing. Fidel.
