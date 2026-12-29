# Actualización a Angular 21 — Fase 3: Angular 12 → 15, Node 16, ESLint y `sass` (amblema-front)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar `amblema-front` en Angular 15.2 con Node 16, ESLint en lugar de TSLint, `sass` en lugar de `node-sass`, RxJS 7 y sus librerías en versiones compatibles, con `readonly` (prerender incluido) y `mutating` en verde en la 15.

**Architecture:** Un salto de Angular por tarea, siguiendo la estrategia del plan 2 y del backoffice. Las tareas que cambian el toolchain (ESLint, Node, `sass`) van solas para que sus diffs no se mezclen con los de un salto.

**Tech Stack:** Angular 12.2 → 15.2, Node 14 → 16.20.2, Nebular 8 → 11, Playwright 1.52 (`e2e-playwright/`), backend Flask + `scripts/seed_qa.py` (`amblema---backend-e2e`, rama `actualizacion-stack`).

**Spec:** `docs/superpowers/specs/2026-12-08-angular-21-upgrade-design.md` (fase 3); inventario `docs/superpowers/specs/2026-12-08-angular-21-dependency-inventory.md`; registro visual `docs/superpowers/specs/2026-12-08-angular-21-visual-changes.md`.

## Antes de ejecutar

- [x] Plan 2 cerrado: rama local `angular12` (`07e1e714`), `verify:dist` 71/71 × 2 y `verify:mutating:dist` 30/30 × 2, registro visual al día.
- [x] Tabla de versiones rehecha con `npm view <pkg>@<v> version peerDependencies engines` el 2026-12-29.
- [x] Global Constraints copiadas del plan 2 y adaptadas a fase 3.
- [x] Review Focus escrito (cinco riesgos con su prueba).
- [x] `origin/master` integrado hasta `fe724a6b` (`c5c03818`).

## Global Constraints

- Rama `actualizacion-stack` en `amblema-front`. Nada se sube (`git push`) sin autorización explícita del Ing. Fidel.
- Backend E2E siempre con `docker compose -f docker-compose.yml -f docker-compose.e2e.yml up -d` (correo bloqueado, BD `amblema_qa`). Nunca `/cron/*`.
- Builds del E2E: `npm run build:dist` (configuración `e2e`) y `npm run build:prerender` desde `e2e-playwright/`. Nunca `--configuration=production`; nunca escriben en `dist/`.
- `docker-compose.dev.yml` y `build-prerender.sh` usan `NG_BUILD_MAX_WORKERS=12` y `NODE_OPTIONS=--max-old-space-size=12288`; `prerender:e2e` usa `numProcesses: 8`; correr `readonly` con `E2E_WORKERS=8 npm run verify:dist`.
- Antes de ejecutar `npm install`/`npm uninstall`/`ng update`: parar `amblema-front-dev-qa`, correr en contenedor temporal (`node:14.21.3-bullseye` en Tareas 1–2; `node:16.20.2-bullseye` en Tareas 3–6) con `--user 1000:1000 -e HOME=/tmp -e NG_CLI_ANALYTICS=false -e NODE_OPTIONS=--max-old-space-size=12288 -w /app`, y arrancar `amblema-front-dev-qa` al terminar.
- `maxDiffPixels: 50` no se toca. Las referencias se regeneran solo a propósito, con la entrada en el registro visual y doble verificación antes del commit.
- Política de diffs: diff visual legítimo de librería → se acepta, se anota y se regenera; regresión → se corrige; **diff de payload (`mutating`) o pérdida de contenido SEO en el prerender → parar y consultar al Ing. Fidel.**
- `ng update` sube un major cada vez; versiones exactas, nunca `@latest`. Prohibidos `--force` y `--legacy-peer-deps`.
- No modificar archivos protegidos (`docker-compose.dev.yml`, `prod.Dockerfile`, `.env*`, plantillas Nginx) sin explicación y confirmación previa del Ing. Fidel.
- No se moderniza el código ni se corrigen los defectos previos fijados (`e2e-playwright/README.md`): solo lo que exige cada cambio de librería o toolchain.

## Review Focus (cinco riesgos con su prueba)

1. **`@nguniversal` 13–15 + `server.ts` / `main.server.ts` sin `module-map-ngfactory-loader`:** retirar `provideModuleMap`, `LAZY_MODULE_MAP`, `AppServerModuleNgFactory` y `renderModuleFactory` puede romper el prerender o perder contenido SSR. Prueba: `prerender.spec.ts` dentro de `verify:dist` en Tareas 1, 4 y 5.
2. **`@ng-bootstrap/ng-bootstrap` 11 → 13/14 (salto a Bootstrap 5 + `@popperjs/core` sobre CSS Bootstrap 4.6):** el datepicker o los modales pueden cambiar fecha/zona horaria o estilos. Prueba: `dates.spec.ts` (`mutating`) y capturas en Tareas 1, 4 y 5.
3. **`npm 8` estricto en Node 16 (`pdfmake-wrapper@2.1.3` pide `pdfmake ^0.1.72` frente a `pdfmake ^0.2.5`, más peers legacy de `karma-*`):** `npm ci` fallará si queda un peer roto. Prueba: resolución limpia antes de recrear contenedor en Tarea 3, sin `--legacy-peer-deps`.
4. **`node-sass` → `sass` (Dart Sass) y Nebular 11 sin `~`:** incompatibilidades en divisiones `/`, `/deep/` o `@import`. Prueba: `build:dist`, `build:prerender` y capturas completas en Tareas 3 y 5.
5. **NGXS 3.8 + RxJS 7 + Typed Forms (`UntypedForm*`):** `NgxsModule.forRoot` ya está en `AppModule`; fijar `selectorOptions` si cambia comportamiento. Prueba: `verify:dist` y `verify:mutating:dist` completos en Tarea 4.

## Versiones verificadas (`npm view`, 2026-12-29)

| Paquete | 12 (plan 2) | 13 | 14 | 15 |
|---|---|---|---|---|
| `@angular/*` | 12.2.17 | 13.4.0 | 14.3.0 | 15.2.10 |
| `@angular/cli` & `@angular-devkit/build-angular` | 12.2.18 | 13.3.11 | 14.2.13 | 15.2.11 |
| `@angular/cdk` | 12.2.13 | 13.3.9 | 14.2.7 | 15.2.9 |
| `@nebular/{theme,auth,eva-icons}` | 8.0.0 | 9.0.3 | 10.0.0 | 11.0.1 |
| `@ng-bootstrap/ng-bootstrap` | 10.0.0 | 11.0.1 (BS4) | 13.1.1 (BS5 + `@popperjs/core ^2.10.2`) | 14.2.0 (BS5 + `@popperjs/core ^2.11.6`) |
| `@ng-select/ng-select` | 7.4.0 | 8.3.0 | 9.1.0 | 10.0.4 |
| `ngx-owl-carousel-o` | 6.0.3 | 7.0.5 | 14.0.2 | 15.0.2 |
| `angular2-smart-table` | 2.0.8 | 2.4.0 | 2.10.1 | 2.10.1 |
| `ngx-quill` (Quill 1) | 15.0.0 | 16.2.1 (no `17.0.0`, `minVersion` 14) | 20.0.1 | 21.0.2 |
| `@ngxs/store` + `@ngxs/storage-plugin` | 3.7.4 | 3.7.4 | 3.8.2 | 3.8.2 |
| `rxjs` | 6.6.7 | 6.6.7 | 7.8.1 | 7.8.1 |
| `@fortawesome/angular-fontawesome` | 0.9.0 | 0.10.2 | 0.11.1 | 0.12.1 |
| `angular-svg-icon` | 12.0.0 | 13.0.0 | 14.0.0 | 15.0.0 |
| `ng-recaptcha` | 8.0.1 | 9.0.0 | 10.0.0 | 11.0.0 |
| `ngx-toastr` | 13.2.1 | 14.3.0 | 15.2.2 | 16.2.0 |
| `ng2-charts` | 3.1.2 | 3.1.2 | 4.1.1 | 4.1.1 |
| `ngx-image-compress` | 15.1.5 | 15.1.5 | 18.1.7 | 18.1.7 |
| `@nguniversal/{builders,express-engine,common}` | 12.1.3 / 8.2.6 / 9.0.1 | 13.1.1 | 14.2.1 | 15.2.1 |
| `@nguniversal/module-map-ngfactory-loader` | 8.2.6 | **retirar en Tarea 1** | — | — |
| `@angular-builders/custom-webpack` | 8.1.0 | 13.1.0 | 14.1.0 | 15.0.0 |
| `@angular-eslint/schematics` | — | 13.5.0 (Tarea 2) | 14.4.0 | 15.2.1 |
| `@syncfusion/ej2-angular-schedule` | 19.4.55 | 19.4.55 (mantener salvo incompatibilidad) | 19.4.55 | 19.4.55 |
| `typescript` | 4.3.5 | 4.6.4 | 4.8.4 | 4.9.5 (o 4.8.4 según peer de Angular 15) |
| Node (imagen) | `14.21.3-bullseye` | `14.21.3-bullseye` (Tareas 1–2) | `16.20.2-bullseye` | `16.20.2-bullseye` |

## Tareas

### Task 1: Angular 12.2 → 13.4 y Nebular 9 (Node 14)
- Actualizar paquetes exactos a sus versiones 13.x; retirar `@nguniversal/module-map-ngfactory-loader`.
- Ejecutar migraciones `--migrate-only` de `@angular/core`, `@angular/cli`, `@angular/cdk`, `@nebular/theme`.
- Ajustar `src/main.server.ts` y `server.ts` (quitar `provideModuleMap`, `LAZY_MODULE_MAP`, `AppServerModuleNgFactory`, `renderModuleFactory`).
- Revisar `angular.json` (`e2e` y opciones obsoletas en Angular 13).
- Verificar con `build:dist`, `build:prerender`, `E2E_WORKERS=8 npm run verify:dist`, `npm run verify:mutating:dist`.
- Commit local y rama local `angular13`.

### Task 2: TSLint → ESLint (Node 14)
- Instalar `@angular-eslint/schematics@13.5.0` y ejecutar `convert-tslint-to-eslint amblema-web`.
- Retirar `tslint`, `codelyzer` y `tslint.json`.
- Ejecutar `npm run lint` y anotar el recuento exacto de errores y warnings (**no** corregirlos).
- Verificar con `build:dist`, `build:prerender`, `E2E_WORKERS=8 npm run verify:dist`.
- Commit local.
- **Puerta de parada:** pedir confirmación al Ing. Fidel antes de modificar `docker-compose.dev.yml` (Node 16) y decidir sobre `pdfmake-wrapper@2.1.3`.

### Task 3: Node 16 y `node-sass` → `sass`
- Etiquetar imagen actual como `amblema-front-node14`.
- Imagen `node:16.20.2-bullseye` en `docker-compose.dev.yml` *(requiere confirmación)*.
- Resolver `pdfmake-wrapper@2.1.3` vs `pdfmake@0.2.5` (migrar a `pdfmake` directo u otra decisión aprobada por Fidel) y cualquier otro peer estricto de npm 8, sin `--legacy-peer-deps`.
- Reemplazar `node-sass` por `sass` (`1.69.7`). Revisar divisiones con `/` y `/deep/` si fallan.
- Recrear el contenedor, `npm ci`, verificar suites.

### Task 4: Angular 13.4 → 14.3, RxJS 7, NGXS 3.8 y `ngx-quill` 20
- Actualizar a 14.x, `rxjs@7.8.1`, `@ngxs/*@3.8.2`, `ngx-quill@20.0.1`, `@ng-bootstrap/ng-bootstrap@13.1.1` (+ `@popperjs/core`), `ng2-charts@4.1.1`, `ngx-image-compress@18.1.7`.
- Verificar `NgxsModule.forRoot` y `selectorOptions`; aceptar `UntypedForm*` de la migración oficial.
- Verificar suites y crear rama local `angular14`.

### Task 5: Angular 14.3 → 15.2
- Actualizar a 15.x, Nebular 11 (revisar imports Sass sin `~`), `ngx-owl-carousel-o@15.0.2`, `@nguniversal/*@15.2.1`.
- Verificar `prerender.spec.ts` y suites.

### Task 6: Punto de control de la fase 3
- Build limpio, prerender, `verify:dist` × 2, `verify:mutating:dist` × 2.
- Actualizar inventario, README, `handoff.md`, status; crear rama local `angular15`; presentar registro visual al Ing. Fidel.
