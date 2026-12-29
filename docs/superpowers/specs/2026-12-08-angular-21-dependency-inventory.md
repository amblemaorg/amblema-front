# Inventario de dependencias para la subida a Angular 21 (amblema-front)

Datos tomados el 2026-12-08 de `package.json`, `angular.json`, `server.ts`, `scripts/` y los
ficheros versionados de `src/` (sin contar `*.spec.ts` ni los bundles compilados que hay
sueltos en `src/`), y de las `peerDependencies` publicadas en el registro de npm. Es la
entrada de los planes 2 a 5 (una versión mayor de Angular por salto; las librerías View
Engine, sustituidas antes de la 16). Las versiones compatibles con Angular 21 de las
librerías compartidas con el backoffice (ya en 21.2) se copian de su inventario.

Método: `git grep` de `"<paquete>`, `'<paquete>` y `<paquete>/` en `src/` (la columna
«Ficheros» cuenta ficheros de `src/` que no son specs; entre paréntesis, los specs), más
`angular.json` (`scripts`, `styles`, `allowedCommonJsDependencies`) y `require`/`import` en
`server.ts`, `src/main.server.ts`, `src/server-polyfills.ts`, `webpack.server.config.js` y
`scripts/`. context7 no estaba disponible: las versiones salen del registro (`npm view`).

## Hallazgos que cambian el diseño

1. **jQuery no se puede retirar con `ngx-owl-carousel`.** El diseño asume que jQuery solo lo
   usa `owl.carousel`. En realidad 10 ficheros de `src/app` llaman a `$(...)` (`.modal('show' |
   'hide')` de Bootstrap 4 en `form-block`, `modal-block`, `table-block`,
   `teacher-coevaluation-modal`, `initial-diagnostic-page`, `general-steps`,
   `form-wizard`…; `removeClass` en `profile-page`, `charts-switcher`, `global.service`) y 11
   plantillas usan `data-toggle`/`data-dismiss`/`data-target` de Bootstrap 4. Mientras haya
   modales de Bootstrap 4 por JS, jQuery + `popper.js` + `bootstrap.min.js` siguen en
   `angular.json`. Retirarlos exige migrar esos modales (a `@ng-bootstrap` `NgbModal`, que ya
   está en el proyecto) y es trabajo propio, fuera de «sustituir `ngx-owl-carousel`».
2. **`jquery` y `owl.carousel` no están en `package.json`.** Entran como dependencias de
   `ngx-owl-carousel` (jquery 3.7.0 y owl.carousel 2.3.4 en `node_modules`), y `angular.json`
   carga `node_modules/jquery/dist/jquery.min.js` y `node_modules/owl.carousel/dist/...`.
   Quitar `ngx-owl-carousel` sin declarar `jquery` rompe el build y los modales. El plan 2
   debe declarar `jquery` (con `@types/jquery`) en cuanto retire `ngx-owl-carousel`;
   `owl.carousel` sí se va con él (lo usa solo `ngx-owl-carousel`; el script de
   `angular.json` también).
3. **`ng2-completer` sigue siendo necesaria.** Ningún fichero de `src/` la usa, pero
   `ng2-smart-table` 1.7.2 la importa (peer y `import` en su `fesm2015`): quitarla rompe el
   build (comprobado). Se va con `ng2-smart-table` en la fase 2 (`angular2-smart-table`).
4. **`@types/google.maps` sin `import`, pero necesaria**: `steps-forms.component.ts` usa los
   tipos globales `google.maps.*` (y `tsconfig.spec.json` lo lista en `types`).
5. **Hay bundles compilados versionados en `src/`** (`main-es5.*.js`, `main-es2015.*.js`,
   `runtime-*.js`, `9-*.js`) que no son código fuente. No se tocan aquí; confunden
   cualquier `grep` sobre `src/` y conviene retirarlos aparte.
6. `pdfmake-wrapper` declara peer `pdfmake@^0.1.72` y el proyecto instala `pdfmake` 0.2.x
   (aviso de npm preexistente; la comprobación de PDF de la suite readonly lo protege).

## Retirado ahora (fase 0a)

Cero usos en `src/`, `angular.json`, `server.ts` ni `scripts/`, y ningún otro paquete las
exige:

| Paquete | Versión | Motivo |
|---|---|---|
| `bootstrap.native` | ^4.2.0 | 0 usos (Bootstrap va por jQuery + `bootstrap.min.js`) |
| `html-to-pdfmake` | ^2.4.4 | 0 usos (el PDF va con `pdfmake-wrapper`) |
| `html2pdf.js` | ^0.14.0 | 0 usos como paquete: el front lleva su copia en `src/assets/js/html2pdf.bundle.min.js` |
| `postcss-loader` | ^7.1.0 | 0 usos; el build usa el de `@angular-devkit/build-angular` |
| `@types/xlsx` | 0.0.36 | stub obsoleto: `xlsx` 0.17 trae sus tipos |
| `@schematics/angular` | ~8.3.25 | 0 usos; el CLI 11 trae el suyo |
| `protractor`, `@types/jasminewd2`, `jasmine-spec-reporter`, `ts-node` | | solo los usaba `e2e/` (Protractor), que se retira siempre |
| `angular-spec-generator` | ^1.1.0 | generador de specs, 0 usos |

También se retira `e2e/` (Protractor), el target `e2e` de `angular.json`, la entrada
`e2e/tsconfig.json` del target `lint` y el script `e2e`.

## Karma: specs retirados y conservados

Había 45 specs. Karma **no se ha podido ejecutar** en esta sesión (el contenedor de Node 14
no lleva Chrome), así que ningún spec se ha lanzado antes de decidir; la decisión sale de
leerlos.

- **Retirados (43):** los que solo comprueban `should create` (todos los de una prueba) y
  los de varias pruebas que solo comprueban texto de `h1`/`h2`, meta tags y orden de
  elementos (`home`, `about`, `sponsors`, `coordinators`, `school`, `school-detail` (casi
  todo comentado), `eheader`, `blog`, `steps`, `modules-list`, `module-detail` (todo
  comentado), `tabs-block`, `accordion-block`, `peca-page`): lo cubre la captura y el HTML
  prerenderizado de la suite `readonly`. `static-web-content.service.spec` y
  `api-web-content.service.spec` solo comprueban que el servicio devuelve lo que se le da
  (`expect` dentro de `subscribe`, sin lógica propia).
- **Conservados (2), para migrar en el plan 6:**
  - `src/app/web/shared/forms/form-wizard/form-wizard.component.spec.ts`: 9 pruebas. Fija
    los **mensajes de validación** de los formularios públicos (RIF, email, nombre, apellido,
    teléfono, nº de estudiantes, campo requerido) y que el botón «siguiente» no avanza con un
    campo requerido vacío. La suite `readonly` no escribe en formularios, así que nada más
    lo cubre.
  - `src/app/web/pages/blog/blog-archive/blog-archive.component.spec.ts`: 6 pruebas. Fija
    `updatePostsIndex` (el índice de paginación crece, decrece y queda vacío con 0 posts),
    lógica que una captura con datos fijos no recorre. Trae también los meta tags de la
    página, que ya cubre `readonly`; la parte útil son las tres de `updatePostsIndex`.
  - Por ellos se conservan `karma.conf.js`, `src/test.ts`, `tsconfig.spec.json`, los
    ficheros de apoyo `src/assets/tests/*`, los scripts `test` y `test-coverage` y estas
    dependencias: `karma`, `karma-jasmine`, `karma-chrome-launcher`,
    `karma-jasmine-html-reporter`, `karma-coverage-istanbul-reporter`,
    `karma-spec-reporter`, `jasmine-core`, `@types/jasmine`. Karma 5 y Jasmine 3 no
    sobreviven a Angular 21 (el builder `karma` de 21 pide Karma 6): en el plan 6 se migran
    las dos a Playwright o a Vitest y se retira todo ello.

## Lo que el prerender (SSR) sigue necesitando hasta la fase 4

No se toca nada de esto (`server.ts`, `src/main.server.ts`, `app.server.module.ts`,
`webpack.server.config.js`, `universal-webpack.server.config.js`, `scripts/generate-sitemap.js`):

| Paquete | Usado en |
|---|---|
| `@nguniversal/express-engine` | `src/main.server.ts` |
| `@nguniversal/module-map-ngfactory-loader` | `src/app/app.server.module.ts` (+ `main.server.ts`) |
| `@nguniversal/common` | 4 módulos de `src/app` (`TransferHttpCacheModule`) |
| `@nguniversal/builders` | builder `prerender` de `angular.json` |
| `@angular/platform-server` | `app.server.module.ts`, `main.server.ts` |
| `@angular-builders/custom-webpack` | builder `server` de `angular.json` |
| `domino` | `server.ts` y `src/server-polyfills.ts` |
| `localstorage-polyfill`, `sessionstorage` | `server.ts` |
| `express` (+ `@types/express`, `@types/express-serve-static-core`) | `server.ts`, `main.server.ts`, `webpack.server.config.js` |
| `webpack-node-externals`, `ts-loader`, `webpack-cli` | `webpack.server.config.js` / script `compile:server` |

`scripts/generate-sitemap.js` usa solo módulos de Node (`https`, `fs`, `path`).

## Inventario completo

Columnas: «Ficheros» = ficheros de `src/` (entre paréntesis, specs que quedaban antes de
retirarlos); «Angular 21» = versión compatible según `peerDependencies` (backoffice = la que
ya funciona allí con 21.2). Acciones: **salto N** = actualizar en el salto a Angular N;
**fase 2** = sustituir por X antes de la 16.  Las versiones intermedias de cada salto son orientativas (peers por majors): el plan de cada salto las confirma con `npm view` antes de instalar.

### Angular y tooling

| Paquete | Actual | Ficheros / uso | Acción | Angular 21 |
|---|---|---|---|---|
| `@angular/core`, `common`, `forms`, `router`, `platform-browser`, `platform-browser-dynamic`, `compiler`, `compiler-cli`, `language-service` | ~11.0.5 | 188 / 79 / 21 / 64 / 17 / 2 (`core`, `common`, `forms`, `router`, `platform-browser`, `-dynamic`) | `ng update` en cada salto (11 → 21) | 21.2.27 |
| `@angular/animations` | ~11.0.5 | 0 imports; lo exigen Nebular, ngx-toastr y `BrowserAnimationsModule` | `ng update` | 21.2.27 |
| `@angular/platform-server` | ~11.0.5 | 2 (`app.server.module.ts`, `main.server.ts`) | `ng update`; se retira en fase 4 si el builder `application` no lo pide (con `@angular/ssr` sigue como peer) | 21.2.27 |
| `@angular/cdk` | ^10.2.7 | 0 imports; dependencia de Nebular y `ng-select` | `ng update`; ojo: en el backoffice queda en 21.0.6 por Nebular 17 | 21.0.6 (backoffice) |
| `@angular/cli`, `@angular-devkit/build-angular` | ~11.0.5 / ~0.1100.5 | `angular.json` | `ng update`; el builder pasa a `application` en fase 4 | 21.2.32 |
| `typescript` | 4.0.8 | todo | cada salto (la versión que pida Angular) | 5.9.3 |
| `rxjs` | ^6.6.7 | 71 (4) | 7.x en el salto 12 (`rxjs-compat` no hace falta) | 7.8.1 |
| `zone.js` | ^0.11.6 | 5 (+ `server.ts`, `main.server.ts`) | cada salto | 0.15.1 |
| `tslib` | ^2.4.0 | implícito de TypeScript | se queda | ^2.4.0 |
| `@types/node` | ^14.18.21 | tipos | con Node: 16 (salto 13-15), 18, 22 | 22.x (backoffice 24.19.4) |
| `tslint`, `codelyzer` | ~6.1.3 / ^5.2.2 | script `lint`, `tslint.json` | TSLint → ESLint (`@angular-eslint/*` 21.4.0, ESLint 8.57.1) en fase 3; codelyzer se retira | `@angular-eslint` 21.4.0 |
| `node-sass` | ^4.13.1 | SCSS del proyecto | `node-sass` → `sass` en fase 3 | `sass` (la que traiga build-angular 21) |
| `ts-loader`, `webpack-cli`, `webpack-node-externals` | ^5.2.0 / ^3.1.0 / ^3.0.0 | `webpack.server.config.js` | retirar en fase 4 (con `@angular/ssr`) | — |
| `@types/express`, `@types/express-serve-static-core`, `express` | 4.17.12 / 4.17.18 / ^4.18.1 | `server.ts`, `main.server.ts`, `webpack.server.config.js` | retirar en fase 4 | — |
| `pdfmake-font-generator` | ^1.0.1 | 0 usos en código; herramienta manual que genera `src/app/peca/peca-page/pdf-fonts/custom-fonts.js` | se queda (herramienta); revisar en fase 5 | n/a |

### Karma (conservado por los dos specs)

`karma` ~5.1.1, `karma-chrome-launcher` ~2.2.0, `karma-coverage-istanbul-reporter` ~2.0.1,
`karma-jasmine` ~2.0.1, `karma-jasmine-html-reporter` ^1.7.0, `karma-spec-reporter` 0.0.32,
`jasmine-core` ~3.4.0, `@types/jasmine` ~3.3.8: 0 imports en `src/` (los usan `karma.conf.js` y
`src/test.ts`). Acción: migrar los dos specs y retirarlos en el plan 6.

### Librerías con dependencia de Angular

| Paquete | Actual | Ficheros / uso | Acción | Angular 21 |
|---|---|---|---|---|
| `@nebular/theme`, `auth`, `eva-icons` | ^6.2.2 | `theme` 9 (9 specs), `auth` 15, `eva-icons` 3; estilos en 2 SCSS | actualizar en cada salto (`ng update @nebular/theme`): 8.0.0 (12), 9.0.3 (13), 10.0.0 (14), 11.0.1 (15), 12.0.0 (16), 13.0.0 (17), 14.0.2 (18), 15.0.0 (19), 16.0.0 (20), 17.0.0 (21). Como en el backoffice | 17.0.0 |
| `eva-icons` | ^1.1.3 | 3 (`auth.module.ts`) | se queda | ^1.1.3 |
| `@ngxs/store` | 3.7.4 | 68 (24) | 3.8.2 hasta Angular 15; 18.1.6 en 16-17 (mismo orden que el backoffice: 3.8.2 sirve hasta la 17); 19.0.0, 20.1.0, 21.0.0. Fijar los valores de `selectorOptions` de la 3.8 | 21.0.0 |
| `@ngxs/storage-plugin` | 3.7.4 | 1 (`app.module.ts`) | acompaña a `@ngxs/store` (misma versión). El backoffice lo desinstaló por sin uso; aquí **sí se usa** | 21.0.0 (peer `>=21 <22`) |
| `@ng-select/ng-select` | ^6.1.0 | 3 (12) | 7.4.0 (12), 10.0.4 (13-15), 11.2.0 (16), 12.0.7 (17), 13.9.1 (18), 14.9.0 (19), 20.7.0 (20), 21.8.2 (21) | 21.8.2 |
| `@ng-bootstrap/ng-bootstrap` | ^9.1.3 | 3 (1) (`app.module.ts`, `modal.service.ts`…) | un salto por Angular (10 → 20); exige `@angular/localize` y `@popperjs/core` como peers desde las versiones nuevas | 20.0.0 (peer `^21`; la 21.0.0 pide Angular 22) |
| `@fortawesome/angular-fontawesome` (+ `fontawesome-svg-core`, `free-solid`, `free-regular`, `free-brands`) | ^0.8.2 / ^6.1.1 | 8 (7); `svg-core` 2, `solid` 11, `brands` 3, `regular` 1 | angular-fontawesome 0.9 (12), 0.10 (13), 0.11-0.12 (14-15), 0.13 (16), 0.14 (17), 0.15 (18), 1.0 (19), 2.0/3.0 (20), 4.0.0 (21) (peer `^N`: una por salto) | 4.0.0 |
| `angular-svg-icon` | ^12.0.0 | 10 (2) | 13 (13), … una por major hasta 19.1.1 (peer `>=19`: sirve en 19-21); versiones intermedias con peer `^N` | 19.1.1 |
| `ng-recaptcha` | ^8.0.1 | 2 (1) (`form-wizard`, `web.module.ts`) | `ng-recaptcha` 9-13.2.1 hasta Angular 17 (peer `^17` la última); desde la 18 pasa a **`ng-recaptcha-2`** (15.x para 19, 16.x para 20, 21.0.1 para 21). Salto 17 → 18: cambiar de paquete | `ng-recaptcha-2` 21.0.1 |
| `ngx-toastr` | ^13.2.1 | 22 (6) | 14 (12), 15-16 (13-15), 17-19.1 (peer `>=16`) hasta 20; 20.0.5 en 21 (peer `^21`) | 20.0.5 |
| `ngx-owl-carousel-o` | **6.0.3** (instalada) | 14 (6); estilos prebuilt en `angular.json` | 6.0.3 (12), 7.0.5 (13), 14.0.2 (14), 15.0.2 (15), 16.0.1 (16), 17.0.1 (17), 18.0.1, 19.0.2, 20.1.1, 21.0.3 (backoffice). Llega a 21, no se sustituye. `onResize()` acotado a `<768px` (tarea 8) | 21.0.3 |
| `ngx-owl-carousel` | **retirada (fase 2, tarea 7)** | — | sustituida por `ngx-owl-carousel-o@6.0.3`; declarados `jquery@3.7.1` y `@types/jquery@3.5.34` | — |
| `ngx-quill` + `quill` | **15.0.0** / ^1.3.7 | 1 (`peca.module.ts`); `quill` 1 (SCSS) | 15.0.0 (12), 17.0.0 (13), 20.0.1 (14), 21.0.2 (15), 23.0.3 (16); desde la 25 exige Quill 2 (Angular 17): 25.3.3 (17), 26.0.10 (18), 27.1.2, 28.0.2, 30.1.3 (21). El front pinta el HTML guardado: con la suite de contenido Quill 2 delante | 30.1.3 + Quill 2.0.3 |
| `ng2-charts` + `chart.js` | **3.1.2 / 3.9.1** (fase 2, tarea 6) | 6 (1) / 6; `chart.js` 3 ficheros directos | migrada (`scales.x/y`, `plugins.legend`, alias ESM en webpack SSR); luego 4.1.1 (14), 5.0.4 (16), 6.0.1 (17), 7.0.0 + chart.js 4.6.3 (18), 8.0.0, 9.0.0, 10.0.0 (21) | 10.0.0 + chart.js 4.6.3 |
| `chartjs-plugin-annotation` | **1.4.0** | 2; `allowedCommonJsDependencies` en `angular.json` | con `chart.js` 3 → 1.4.0; con `chart.js` 4 → 3.1.0 (peer `chart.js >=4`) | 3.1.0 |
| `chartjs-plugin-datalabels` | **2.2.0** | 1 (`graphics-block`) | con `chart.js` 3-4 → 2.2.0 (peer `>=3`) | 2.2.0 |
| `ng2-smart-table` → `angular2-smart-table` | **2.0.8** (fase 2, tarea 8) | 5 (2) | sustituida por `angular2-smart-table@2.0.8` (+ `angular2-multiselect-dropdown@5.0.4`, `lodash-es@4.17.21`); tema Nebular portado en `_angular2-smart-table.scss`. **Sigue usando `ngcc` (View Engine) hasta fase 4** (`angular2-smart-table` 3.8.0) | 4.2.0 |
| `ng2-completer` | ^9.0.1 | 0 en `src/`; peer/import de `angular2-smart-table@2.0.8` | **sigue en View Engine (`ngcc`) hasta fase 4** (se retira al subir `angular2-smart-table` a 3.x) | — |
| `ng2-datepicker` | **retirada (fase 2, tarea 4/9)** | — | sustituida por `NgbDatepicker` (`@ng-bootstrap/ng-bootstrap@10.0.0`, con `FlexibleNgbDateNativeAdapter` y `NgbDateDdMmYyyyParserFormatter`) | `ng-bootstrap` 20.0.0 |
| `ngx-embed-video` | **retirada (fase 2, tarea 10)** | — | sustituida por `src/app/services/video-embed.service.ts` (YouTube/Vimeo con regex estricta y `DomSanitizer`) | — |
| `@ngx-share/core` | **retirada (fase 2, tarea 10)** | — | sustituida por `window.open` nativo (`noopener,noreferrer`) en `social-sharing.component.ts` | — |
| `angular2-counto` | **retirada (fase 2, tarea 10)** | — | sustituida por `src/app/web/shared/count-up/count-up.directive.ts` (`[counto]`, con `OnDestroy`) | — |
| `@syncfusion/ej2-angular-schedule` | ^19.4.55 | 3 (1) + `@import` en `src/styles.scss` | cada salto: la versión que declare compatible su `peerDependencies`/docs; no declara peer de Angular. 35.2.17 es la última (depende de `ej2-base` ~35.2.15). Comprobar con la agenda de la suite | 35.2.17 (por validar) |
| `ngx-image-compress` | ^11.0.3 | 1 (`peca.module.ts`) | peer `x.x.x`: manda el `minVersion` Ivy. 15.1.5 (12-13), 18.1.7 (14-21) como el backoffice | 18.1.7 |
| `@nguniversal/*`, `@angular/platform-server` | ver tabla del prerender | | retirar en fase 4 (`@angular/ssr` 21) | — |

### Librerías sin dependencia de Angular

| Paquete | Actual | Ficheros / uso | Acción |
|---|---|---|---|
| `bootstrap` | ^4.6.2 | 2 SCSS (`_responsive.scss`…) + `src/styles.scss` + script `bootstrap.min.js` en `angular.json` + `server.ts` (mock de jQuery) | se queda en 4.6.x (Bootstrap 5 queda fuera); ver hallazgo 1 |
| `popper.js` | ^1.16.1 | 0 imports; script `popper.min.js` en `angular.json` (2 veces: `build` y `test`) | se queda mientras `bootstrap.min.js` 4 use sus modales (Bootstrap 4 lo exige) |
| `jquery` (sin declarar), `owl.carousel` (sin declarar) | 3.7.0 / 2.3.4 (en `node_modules`) | scripts de `angular.json`; `$(...)` en 10 ficheros | ver hallazgos 1 y 2 |
| `body-scroll-lock` | ^3.1.5 | 3 (`header.component.ts`, `web.component.ts`…) | se queda; última estable 3.1.5 (la 4 es beta) |
| `array-sort` | ^1.0.0 | 1 (`table-block.component.ts`, `import * as ArraySort`) | se queda; candidata a sustituir por `Array.sort` en un plan de limpieza |
| `jw-paginate` | ^1.0.4 | 2 (la copia local `src/app/web/shared/jw-angular-pagination/lib/jw-pagination.component.js` y su `package.json`) | se queda; es de lo que depende la paginación local |
| `cldr-data` | ^36.0.1 | 1 (`schedule-block.component.ts`: 4 JSON de `cldr-data` para Syncfusion) | se queda; solo datos |
| `file-saver` (+ `@types/file-saver`) | ^2.0.5 | 3 | se queda |
| `xlsx` | ^0.17.5 | 3 (`form-block.component.ts`, `table-block`…) | se queda; la 0.17 de npm tiene vulnerabilidades conocidas (la oficial está en el CDN de SheetJS): valorar en el plan 5 |
| `pdfmake`, `pdfmake-wrapper` | ^0.2.5 / ^2.1.3 | 2 / 2 (`pdf-report.service.ts`, `pdf-yearbook.service.ts`) | se quedan; la suite readonly compara el texto de los PDF. Ver hallazgo 6 |
| `lodash-es` | ^4.17.21 | 1 (`implemented-forms.component.ts`) | se queda (4.18.1 en el backoffice) |
| `domino`, `localstorage-polyfill`, `sessionstorage`, `express`, `webpack-node-externals` | | solo servidor | retirar en fase 4 |
| `@types/google.maps` | ^3.50.5 | 0 imports; tipos globales `google.maps.*` en `steps-forms.component.ts` | se queda (hallazgo 4); 3.67.1 en el backoffice |

## Estado tras cierre de fases 1 y 2 (Angular 12.2.17, 2026-12-29)

- **Versiones base actuales:** `@angular/*` `12.2.17`, CLI / build-angular `12.2.18`, `@angular/cdk` `12.2.13`, `typescript` `4.3.5`, `@nebular/*` `8.0.0`, `@ng-bootstrap/ng-bootstrap` `10.0.0`, `@ng-select/ng-select` `7.4.0`, `@fortawesome/angular-fontawesome` `0.9.0`, `@nguniversal/builders` `12.1.3`, `ngx-image-compress` `15.1.5`, `moment` `2.30.1`, `jquery` `3.7.1`, `@types/jquery` `3.5.34`, `zone.js` `0.11.8`.
- **View Engine / `ngcc` restante hasta fase 4:** `angular2-smart-table@2.0.8` y `ng2-completer@9.0.1` siguen requiriendo `ngcc` hasta subir a Angular 16 (`angular2-smart-table@3.8.0`).
- **Avisos de peers legacy esperados en `npm ls --depth=0`:** `@nguniversal/{common,express-engine,module-map-ngfactory-loader}@8/9` (retirados en fase 4), `codelyzer@5.2.2` (fase 3), `webpack-cli@3.3.12` (fase 4), `karma-jasmine-html-reporter@1.7.0` (plan 6), `pdfmake-wrapper@2.1.3` (`pdfmake` 0.2), `@fortawesome/angular-fontawesome@0.9.0` (`svg-core` 6.x).

## Estado tras cierre de fase 3 (Angular 15.2.10, 2026-12-29)

- **Versiones base actuales:** `@angular/*` `15.2.10`, CLI / build-angular `15.2.11`, `@angular/cdk` `15.2.9`, `typescript` `4.9.5`, `rxjs` `7.8.1`, `@ngxs/{store,storage-plugin}` `3.8.2`, `@nebular/{theme,auth,eva-icons}` `11.0.1`, `@ng-bootstrap/ng-bootstrap` `14.2.0` (+ `@popperjs/core@2.11.8`), `@ng-select/ng-select` `10.0.4`, `ngx-owl-carousel-o` `15.0.2`, `angular2-smart-table` `2.10.1`, `ngx-quill` `21.0.2` (Quill `1.3.7`), `@fortawesome/angular-fontawesome` `0.12.1`, `angular-svg-icon` `15.0.0`, `ng-recaptcha` `11.0.0`, `ngx-toastr` `16.2.0`, `ng2-charts` `4.1.1` (`chart.js@3.9.1`), `ngx-image-compress` `18.1.7`, `@nguniversal/{builders,express-engine,common}` `15.2.1`, `@angular-builders/custom-webpack` `15.0.0`, `@angular-eslint/*` `15.2.1`, `sass` `1.69.7`, `karma` `6.4.4`, `jasmine-core` `3.10.1`, `webpack-cli` `4.10.0`, Node `16.20.2-bullseye` (npm `8.19.4`, `lockfileVersion: 2`).
- **Retirado en fase 3:** `@nguniversal/module-map-ngfactory-loader`, `tslint`, `codelyzer`, `tslint.json`, `node-sass` (purgado también como peer opcional del lockfile).
- **Overrides en `package.json`:** `"pdfmake-wrapper": { "pdfmake": "$pdfmake" }` (Opción B aprobada por el Ing. Fidel; `pdfmake` sigue congelado en `0.2.7`). `npm ls --depth=0` sin errores de peers (0 `invalid`/`missing`/`unmet`, sin `--legacy-peer-deps` ni `--force`).
- **View Engine / `ngcc` a retirar antes de Angular 16 (fase 4):** `angular2-smart-table@2.10.1`, `ng2-completer@9.0.1`, `angular2-multiselect-dropdown@5.0.4` y `@syncfusion/ej2-angular-schedule@19.4.55` (Angular 16 retira `ngcc`).

## Estado tras cierre de fase 4 (Angular 17.3.12, 2026-12-29)

- **Versiones base actuales:** `@angular/*` `17.3.12`, CLI / `@angular-devkit/build-angular` / `@angular/ssr` `17.3.17`, `@angular/cdk` `17.3.10`, `typescript` `5.4.5`, `zone.js` `0.14.10`, `rxjs` `7.8.1`, `@ngxs/{store,storage-plugin}` `3.8.2`, `@nebular/{theme,auth,eva-icons}` `13.0.0`, `@ng-bootstrap/ng-bootstrap` `16.0.0` (+ `@popperjs/core@2.11.8`), `@ng-select/ng-select` `12.0.7`, `ngx-owl-carousel-o` `17.0.1`, `angular2-smart-table` `3.8.0`, `ngx-quill` `24.0.5` (Quill `1.3.7`), `@fortawesome/angular-fontawesome` `0.14.1`, `angular-svg-icon` `17.0.0`, `ng-recaptcha` `13.2.1`, `ngx-toastr` `18.0.0`, `ng2-charts` `6.0.1` (`chart.js@3.9.1`, migrado a `BaseChartDirective` + `provideCharts(withDefaultRegisterables())`), `ngx-image-compress` `18.1.7`, `@angular-eslint/*` `17.5.2` (`@typescript-eslint/*` `7.18.0`, `eslint` `8.57.1`), `sass` `1.69.7`, Node `18.20.8-bookworm` (npm `10.8.2`).
- **Retirado en fase 4:** `@syncfusion/ej2-angular-schedule`, `cldr-data`, los 9 CSS de Syncfusion de `angular.json` (sustituidos por calendario propio de solo lectura en `schedule-block.component.*`); `ng2-completer`, `angular2-multiselect-dropdown` (**0 librerías View Engine / `ngcc` restantes**); `@nguniversal/*`, `@angular-builders/custom-webpack`, `domino`, `localstorage-polyfill`, `sessionstorage`, `express`, `@types/express*`, `webpack-node-externals`, `ts-loader`, `webpack-cli` y los 5 ficheros SSR legados (`server.ts`, `webpack.server.config.js`, `universal-webpack.server.config.js`, `tsconfig.server.json`, `src/server-polyfills.ts`).
- **Builder y prerender:** `angular.json` usa `@angular-devkit/build-angular:application` (esbuild) con `outputPath: "dist"` (`dist/browser`) y configuraciones `prerender` / `e2e-prerender` (`prerender.routesFile`, `discoverRoutes: false`, `ssr: false`).
- **Higiene npm:** `npm ls --depth=0` limpio sin `--legacy-peer-deps` ni `--force` (se mantiene `"overrides": { "pdfmake-wrapper": { "pdfmake": "$pdfmake" } }` con `pdfmake@0.2.7`).
- **Pendiente para fase 5 (Angular 17 → 21, Node 22):** subir a Node 22; migrar `ng-recaptcha` → `ng-recaptcha-2` (desde Angular 18); migrar `@ngxs/{store,storage-plugin}` `3.8.2 → 18 → 19 → 20 → 21`; subir `chart.js@4` + `chartjs-plugin-annotation@3` + `ng2-charts@7–10`; subir `ngx-quill@25–30` + Quill 2; subir `angular2-smart-table@4.2.0`; revisar `@types/node` y `xlsx`.

## Estado tras cierre de fase 5 (Angular 21.2.28, 2026-12-29)

- **Versiones base actuales:** `@angular/*` `21.2.28`, CLI / `@angular-devkit/build-angular` / `@angular/ssr` `21.2.34`, `@angular/cdk` `21.0.6` (fijado por Nebular 17, que importa `_VIEW_REPEATER_STRATEGY` retirado en CDK `21.1+`), `typescript` `5.9.3`, `zone.js` `0.15.1` (`provideZoneChangeDetection()` en `src/main.ts` y `src/app/app.server.module.ts`), `rxjs` `7.8.2`, `@ngxs/{store,storage-plugin}` `21.0.0` (`selectorOptions` explícitos + `keys`), `@nebular/{theme,auth,eva-icons}` `17.0.0`, `@ng-bootstrap/ng-bootstrap` `20.0.0` (`ngb-modal-window.modal { z-index: 1060; }` por compatibilidad con `bootstrap@4.6.2`), `@ng-select/ng-select` `21.8.2` (`fixedPlaceholder = true`), `ngx-owl-carousel-o` `21.0.3` (9 SCSS adaptados al nuevo DOM `.owl-carousel-inner`), `angular2-smart-table` `4.2.0` + `lodash-es` `4.18.1`, `ngx-quill` `30.1.3` + `quill` `2.0.3` (`quillHtmlValueGetter` + `cdr.markForCheck()` en `form-review`), `ng2-charts` `10.0.0` + `chart.js` `4.6.4` + `chartjs-plugin-annotation` `3.1.0` + `chartjs-plugin-datalabels` `2.2.0`, `ng-recaptcha-2` `21.0.1` (sustituye a `ng-recaptcha`), `@fortawesome/angular-fontawesome` `4.0.0` + `@fortawesome/fontawesome-svg-core` `7.3.1` (`--fa-width: auto`), `angular-svg-icon` `19.1.1`, `ngx-toastr` `20.0.5`, `ngx-image-compress` `18.1.7`, `@angular-eslint/*` `21.4.0` (`eslint` `8.57.1`), `sass` `1.69.7`, `@types/node` `22.20.7`, Node `22.23.4-bookworm` (npm `10.9.9`).
- **Retirado en fase 5:** `ng-recaptcha` (sustituido por `ng-recaptcha-2@21.0.1`).
- **Higiene npm:** `npm ls --depth=0` limpio sin `--legacy-peer-deps` ni `--force` (se mantiene `"overrides": { "pdfmake-wrapper": { "pdfmake": "$pdfmake" } }` con `pdfmake@0.2.7`).
- **Pendiente para fase 6 (cierre, despliegue y limpieza):** `prod.Dockerfile` / `vhost-template.conf` (decisión sobre `/index.original.html` con builder `application`), smoke test con Nginx, transición de caché, migración/retiro de Karma y los 2 specs restantes (`form-wizard.component.spec.ts`, `blog-archive.component.spec.ts`), revisión de `xlsx` y build final de producción.

## Estado tras cierre de fase 6 (cierre del stack y smoke test de producción, 2026-12-29)

- **Retirado en fase 6:**
  - Karma/Jasmine completo (`karma`, `karma-chrome-launcher`, `karma-coverage-istanbul-reporter`, `karma-jasmine`, `karma-jasmine-html-reporter`, `karma-spec-reporter`, `jasmine-core`, `@types/jasmine`; `-40` paquetes en `node_modules`), `karma.conf.js`, `src/test.ts`, `tsconfig.spec.json`, `src/assets/tests/`, target `test` de `angular.json` y script `test-coverage`. La cobertura útil migró a `e2e-playwright/tests/form-wizard-validation.spec.ts` (`readonly`, 2 pruebas / 8 casos) y `tests/posts-index.test.mjs` (`npm test` con Node 22 `node:test`, 3 pruebas sobre `posts-index.helper.ts`).
  - Ficheros heredados sin uso: `prod.Dockerfile`, `nginx-site.template.conf`, `src/index.template.html` y los 6 bundles compilados viejos en `src/` (`src/{main,runtime,9}-es{5,2015}.*.js`, ~19,7 MB).
- **Smoke test de producción (`e2e-playwright/tools/smoke-prod.sh` + `tests/smoke/prod-nginx.spec.ts`):** probado `3/3 × 2` con `--configuration=production,prerender` detrás de `devbinaural/nginx-angular:latest` y `vhost-template.conf` intacto (HTML prerenderizado + SEO + Content-Types + 404 real, hidratación SPA + login `/auth/login → /peca`, transición de caché Angular `11 → 21` y rollback `21 → 11` en el mismo origen con 0 errores locales y 0 chunks 404).
- **Pendiente opcional / despliegue:** build final de producción en `dist/browser` (y retiro de `dist/server`) previa autorización del Ing. Fidel; posible fase 6b futura para limpieza de ESLint (`1489` problemas con `@angular-eslint@21.4.0`, principalmente `prefer-standalone` y `prefer-inject`) y revisión de `xlsx@0.17.5`.

## Entradas globales de `angular.json`

- `scripts` (`build` y `test`): `jquery.min.js`, `popper.min.js`, `bootstrap.min.js`, `owl.carousel.min.js`.
- `styles` (`build`): los dos CSS prebuilt de `ngx-owl-carousel-o` y `src/styles.scss`
  (que importa Bootstrap, Syncfusion, `ngx-toastr` y Quill).
- `allowedCommonJsDependencies`: `chartjs-plugin-annotation`.
- Configuración del builder `server` y `prerender`: ver «Prerender».
