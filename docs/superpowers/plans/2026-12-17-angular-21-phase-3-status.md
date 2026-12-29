# Estado del plan 3 (fase 3) — amblema-front

Copia versionada del estado de ejecución del plan
[`2026-12-17-angular-21-phase-3.md`](2026-12-17-angular-21-phase-3.md).

**Actualizado:** 2026-12-29. **Estado:** **EN CURSO — Tareas 1–4 cerradas** (`angular13` en `3bb73d63`, ESLint en `ff09f93e`, Node 16 + `sass` en `20212bd0`, `angular14` en el commit actual); lista para iniciar Tarea 5 (Angular `14.3 → 15.2`).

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
- [x] **Tarea 3 — Node 16 y `node-sass` → `sass`:** cerrada el 2026-12-29.
  - Hecho: imagen `node:14.21.3-bullseye` etiquetada como `amblema-front-node14`; `docker-compose.dev.yml` actualizado a `node:16.20.2-bullseye` y contenedor `amblema-front-dev-qa` recreado (`v16.20.2`, npm `8.19.4`).
  - Hecho: `node-sass` reemplazado por `sass@1.69.7` y purgada la entrada residual de peer opcional `node-sass@4.14.1` del lockfile (`package-lock.json` migrado a `lockfileVersion: 2`).
  - Hecho (resolución estricta de npm 8 sin `--legacy-peer-deps` ni `--force`): añadido `overrides` (`"pdfmake-wrapper": { "pdfmake": "$pdfmake" }`) y actualizados `karma@6.4.4`, `jasmine-core@3.10.1` y `webpack-cli@4.10.0`. `npm ci` limpio en Node 16 OK.
  - Hecho (Dart Sass): compilación de `build:dist`, `build:prerender` y `ng serve` sin errores ni advertencias de Sass (0 ajustes necesarios en `src/**/*.scss`).
  - Verificación: `build:dist && build:prerender` OK (8 rutas, 60M, `dist/` intacto); `E2E_WORKERS=8 npm run verify:dist` **71/71** en 75 s (`amblema_qa unchanged (23 collections)`, **0 regeneraciones**); `npm run verify:mutating:dist` **30/30** en 346 s (**0 diffs de payload**, **0 regeneraciones**).
- [x] **Tarea 4 — Angular 13.4 → 14.3, RxJS 7, NGXS 3.8 y `ngx-quill` 20:** cerrada el 2026-12-29.
  - Hecho: `@angular/*` `14.3.0`, CLI / build-angular `14.2.13`, `@angular/cdk` `14.2.7`, `typescript` `4.8.4`, `rxjs` `7.8.1`, `@ngxs/{store,storage-plugin}` `3.8.2`, `@nebular/{theme,auth,eva-icons}` `10.0.0`, `@ng-bootstrap/ng-bootstrap` `13.1.1` (+ `@popperjs/core@2.11.8`), `@ng-select/ng-select` `9.1.0`, `ngx-owl-carousel-o` `14.0.2`, `angular2-smart-table` `2.10.1`, `ngx-quill` `20.0.1`, `@fortawesome/angular-fontawesome` `0.11.1`, `angular-svg-icon` `14.0.0`, `ng-recaptcha` `10.0.0`, `ngx-toastr` `15.2.2`, `ng2-charts` `4.1.1`, `ngx-image-compress` `18.1.7`, `@nguniversal/{builders,express-engine,common}` `14.2.1`, `@angular-builders/custom-webpack` `14.1.0`, `@angular-eslint/*` `14.4.0` (`@typescript-eslint/*@^5.36.2`). Sin `--force` ni `--legacy-peer-deps`; versiones congeladas ajenas (`pdfmake@0.2.7`, Syncfusion `19.4.55`, `@fortawesome/*@6.4.0`, `@types/google.maps@3.53.4`) intactas.
  - Hecho: migraciones `--migrate-only` de `@angular/core` (Typed Forms → `UntypedForm*` en 13 archivos), `@angular/cli` (retirado `defaultProject`, `defaultCollection` → `schematicCollections`, `tsconfig.json` `target: es2020`), `@angular/cdk` y `@angular-eslint/schematics`. (`@nebular/theme@10.0.0` y `@ng-bootstrap/ng-bootstrap@13.1.1` sin migraciones; en CLI 14 usar `NG_DISABLE_VERSION_CHECK=1` para evitar descarga de CLI temporal).
  - Hecho (`ngx-quill@20.0.1`): `:host { display: inline-block }` de `ngx-quill` pisaba `::ng-deep .quill-editor--review { display: block }` en `form-review.component.scss`, desplazando el editor junto al `<label>` en 6 capturas del AmbleMario. Corregido elevando la especificidad a `:host ::ng-deep quill-editor.quill-editor--review`.
  - Hecho (NGXS 3.8): `NgxsModule.forRoot` verificado en `AppModule`; comportamiento idéntico en toda la suite sin requerir cambios de `selectorOptions`.
  - Verificación: `build:dist && build:prerender` OK (8 rutas, 65M, `dist/` intacto); `E2E_WORKERS=8 npm run verify:dist` **71/71** en 76 s (`amblema_qa unchanged (23 collections)`, **0 regeneraciones**); `npm run verify:mutating:dist` **30/30** en 345 s (**0 diffs de payload**, **0 regeneraciones**).
  - Rama local `angular14` creada en el commit de cierre (sin push).
- [ ] **Tarea 5 — Angular 14.3 → 15.2:** pendiente.
- [ ] **Tarea 6 — Punto de control de la fase 3:** pendiente.

## Para retomar

- Arrancar directo en **Tarea 5** (Angular `14.3 → 15.2`, Nebular `11.0.1`, `ngx-owl-carousel-o@15.0.2`, `@nguniversal/*@15.2.1`, `@ng-bootstrap/ng-bootstrap@14.2.0`, `ngx-quill@21.0.2`, `@angular-eslint/*@15.2.1`; revisar imports Sass sin `~`).
- Entorno en Node `16.20.2-bullseye` (npm `8.19.4`, lockfile v2) y Dart Sass `1.69.7`; respaldo local de imagen Node 14 etiquetado como `amblema-front-node14`.
- Nota CLI 14+: pasar `NG_DISABLE_VERSION_CHECK=1` al ejecutar `ng update --migrate-only` en Node 16 para evitar que descargue el último Angular CLI.
- Nota de shell no interactivo para Playwright en el host: usar Node 22 de nvm (`PATH="/home/fidel/.nvm/versions/node/v22.23.4/bin:$PATH"`) porque `/usr/bin/node` (v18) no tiene `Promise.withResolvers` para `pdfjs-dist`.
- Host: 16 cores / 62 GiB RAM, `NG_BUILD_MAX_WORKERS=12`, `NODE_OPTIONS=--max-old-space-size=12288`, `E2E_WORKERS=8`.
