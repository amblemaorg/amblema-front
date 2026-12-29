# Estado del plan 3 (fase 3) — amblema-front

Copia versionada del estado de ejecución del plan
[`2026-12-17-angular-21-phase-3.md`](2026-12-17-angular-21-phase-3.md).

**Actualizado:** 2026-12-29. **Estado:** **EN CURSO (cierre de sesión tras Tarea 2)** — Tareas 1 y 2 cerradas (`angular13` en `3bb73d63`, ESLint en `ff09f93e`); Tarea 3 **desbloqueada** (aprobaciones recibidas del Ing. Fidel).

## Tareas

- [x] **Tarea 1 — Angular 12.2 → 13.4 y Nebular 9 (Node 14):** cerrada el 2026-12-29.
  - Hecho: `@angular/*` `13.4.0`, CLI / build-angular `13.3.11`, `@angular/cdk` `13.3.9`, `typescript` `4.6.4`, `@nebular/{theme,auth,eva-icons}` `9.0.3`, `@ng-bootstrap/ng-bootstrap` `11.0.1`, `@ng-select/ng-select` `8.3.0`, `ngx-owl-carousel-o` `7.0.5`, `angular2-smart-table` `2.4.0`, `ngx-quill` `16.2.1`, `@fortawesome/angular-fontawesome` `0.10.2`, `angular-svg-icon` `13.0.0`, `ng-recaptcha` `9.0.0`, `ngx-toastr` `14.3.0`, `@nguniversal/{builders,express-engine,common}` `13.1.1`, `@angular-builders/custom-webpack` `13.1.0`; retirado `@nguniversal/module-map-ngfactory-loader`. Sin `--force` ni `--legacy-peer-deps`.
  - Hecho: migraciones `--migrate-only` de `@angular/core`, `@angular/cli` y `@angular/cdk` (`entryComponents` retirado de `peca.module.ts` y `charts-switcher.module.ts`, `extractCss` y target `lint` TSLint retirados de `angular.json`, polyfills IE quitados de `src/polyfills.ts`, `teardown: { destroyAfterEach: false }` en `src/test.ts`, `/.angular/cache` en `.gitignore`). `@nebular/theme@9.0.3` no provee migraciones.
  - Hecho: SSR actualizado (`src/main.server.ts`, `server.ts` sin `provideModuleMap`, `LAZY_MODULE_MAP`, `AppServerModuleNgFactory` ni `renderModuleFactory`); imports muertos de `ClassGetter` eliminados (`format-block.component.ts`, `profile-block.component.ts`).
  - Hecho (Nebular 9 `exports` + `@use`): retirado `@import "~@nebular/theme/styles/prebuilt/default"` en `auth.component.scss` y `peca.component.scss`; inlined `:host` de `@nebular/auth/components/auth.component.scss` en `auth.component.scss`; migrados ambos archivos a `@use '@nebular/theme/styles/theming' as nb` con `nb.$nb-themes: nb.nb-register-theme(...)`.
  - Oráculo: en Nebular 9 `NbTabComponent` proyecta `<ng-content>` de inmediato en todas las pestañas (ocultando inactivas con `display: none`); ajustados `studentRow` (`nb-tab.content-active tr` en `private-lapse.spec.ts`) y `pickOption` (`ng-select:visible` en `private.ts`).
  - Verificación: `build:dist && build:prerender` OK (8 rutas, 60M, `dist/` intacto); `E2E_WORKERS=8 npm run verify:dist` **71/71** en 75 s (`amblema_qa unchanged (23 collections)`, **0 regeneraciones**); `npm run verify:mutating:dist` **30/30** en 345 s (**0 diffs de payload**).
  - Rama local `angular13` creada en el commit de cierre (sin push).
- [x] **Tarea 2 — TSLint → ESLint (Node 14):** cerrada el 2026-12-29.
  - Hecho: instalado `@angular-eslint/schematics@13.5.0` con `ng add --skip-confirmation` (generó `.eslintrc.json`, añadió el target `lint` con `@angular-eslint/builder:lint` en `angular.json` y fijó `defaultCollection: "@angular-eslint/schematics"`).
  - Hecho: desinstalados `tslint` y `codelyzer`; eliminado `tslint.json`.
  - Recuento inicial de ESLint (`npm run lint`, sin corregir errores según el plan): **284 problemas (264 errores, 20 warnings; 43 errores autofixables con `--fix`)**.
  - Verificación: `build:dist && build:prerender` OK; `E2E_WORKERS=8 npm run verify:dist` **71/71** en 77 s (`amblema_qa unchanged (23 collections)`, **0 regeneraciones**).
- [ ] **Tarea 3 — Node 16 y `node-sass` → `sass`:** pendiente (**aprobada por el Ing. Fidel el 2026-12-29**):
  1. Autorizado modificar `docker-compose.dev.yml` de `node:14.21.3-bullseye` → `node:16.20.2-bullseye` (etiquetando antes la imagen actual como `amblema-front-node14`).
  2. **Opción B aprobada** para `pdfmake-wrapper@2.1.3` con npm 8: usar `overrides` en `package.json` (`"pdfmake-wrapper": { "pdfmake": "$pdfmake" }`), y resolver de igual forma o subiendo `jasmine-core@3.10.1` los peers legacy menores de `karma-jasmine-html-reporter@1.7.0` y `webpack-cli@3.3.12` si npm 8 los rechaza (sin `--legacy-peer-deps` ni `--force`).
- [ ] **Tarea 4 — Angular 13.4 → 14.3, RxJS 7, NGXS 3.8 y `ngx-quill` 20:** pendiente.
- [ ] **Tarea 5 — Angular 14.3 → 15.2:** pendiente.
- [ ] **Tarea 6 — Punto de control de la fase 3:** pendiente.

## Para retomar

- Arrancar directo en **Tarea 3** (Node `16.20.2-bullseye` + `node-sass` → `sass` + `overrides` en `package.json`), ambas autorizaciones ya aprobadas por el Ing. Fidel el 2026-12-29.
- Base actual: rama `actualizacion-stack` en `ff09f93e` (ESLint) y rama local `angular13` en `3bb73d63` (Angular `13.4.0` + Nebular `9.0.3`, ambas locales sin push).
- Recordar: tras el cierre de la Tarea 2, `amblema-front-dev-qa` quedó corriendo con Node 14; antes de instalar `sass` / `overrides` y recrear el contenedor en Node 16, etiquetar primero la imagen `node:14.21.3-bullseye` como `amblema-front-node14`.
- Host: 16 cores / 62 GiB RAM, `NG_BUILD_MAX_WORKERS=12`, `NODE_OPTIONS=--max-old-space-size=12288`, `E2E_WORKERS=8`.
