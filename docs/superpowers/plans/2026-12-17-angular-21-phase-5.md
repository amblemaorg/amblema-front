# Actualización a Angular 21 — Fase 5: Angular 17 → 21 y Node 22 (amblema-front)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar `amblema-front` en Angular 21.2 con Node 22 (`22.23.4-bookworm`), con todas las librerías en su versión para Angular 21 y alineadas con `amblema-backoffice` (Nebular 17, NGXS 21 + `storage-plugin` 21, `ngx-quill` 30 + Quill 2.0.3, `ng2-charts` 10 + `chart.js` 4.6.4 + `chartjs-plugin-annotation` 3.1.0, `angular2-smart-table` 4.2.0, `ng-recaptcha-2` 21.0.1, `@ng-bootstrap/ng-bootstrap` 20.0.0, `ngx-owl-carousel-o` 21.0.3, `@angular/ssr` 21.2.34), con `verify:dist` (incluyendo prerender) y `verify:mutating:dist` en verde en la 21.

**Architecture:** Sigue el orden probado del plan 5 de `amblema-backoffice`, adaptado a las particularidades del portal público/PECA (`@angular/ssr`, `@ngxs/storage-plugin`, `ng-recaptcha-2`, `@ng-bootstrap/ng-bootstrap`, `angular-svg-icon`, `ngx-toastr`):
1. Primero se fija el HTML formateado del editor `<quill-editor>` (`form-review`) en Quill 1 (aún en Angular 17.3).
2. En Angular 18.2 se suben a la vez NGXS 18 (`selectorOptions` explícitos + `storage-plugin` 18) y Quill 2 (`ngx-quill@26.0.10` + `quill@2.0.3` + `quillHtmlValueGetter`), que no pueden separarse sin forzar peers; `ng-recaptcha` pasa a `ng-recaptcha-2@14.0.0` (el paquete original termina en Angular 17).
3. En Angular 18.2 se sube el contenedor a Node 22 (`22.23.4-bookworm`, ya presente localmente como `node:22`), se migra `chart.js@4.6.4` + `chartjs-plugin-annotation@3.1.0` + `ng2-charts@7.0.0`, y se sube `angular2-smart-table@4.1.1` (se reserva `4.2.0` + `lodash-es@4.18.1` para Angular 21 por `ChangeDetectionStrategy.Eager` en el linker).
4. Finalmente se ejecutan los saltos uno por tarea: Angular 19.2 (`standalone: false`, retiro de `BrowserModule.withServerTransition`), Angular 20.3 (`moduleResolution: bundler`, `DOCUMENT` desde `@angular/core`) y Angular 21.2 (`provideZoneChangeDetection`, `angular2-smart-table@4.2.0`, sin migración de control flow), cerrando con punto de control y ramas locales `angular18`…`angular21`.

**Tech Stack:** Angular 17.3 → 18.2 → 19.2 → 20.3 → 21.2, Node 18.20.8 → 22.23.4, Playwright 1.52 (`e2e-playwright/`), backend Flask + `scripts/seed_qa.py` (`amblema---backend-e2e`, rama `actualizacion-stack`).

**Spec:** `docs/superpowers/specs/2026-12-08-angular-21-upgrade-design.md` (fase 5); inventario `docs/superpowers/specs/2026-12-08-angular-21-dependency-inventory.md`; registro visual `docs/superpowers/specs/2026-12-08-angular-21-visual-changes.md`.

## Antes de ejecutar

- [x] Plan 4 cerrado (`44fd43c2`, rama local `angular17`, `verify:dist` 71/71 × 2, `verify:mutating:dist` 30/30 × 2, prerender con `@angular/ssr@17.3.17` 10/10 sin pérdida SEO).
- [x] Tabla de versiones 18–21 verificada con `npm view <pkg>@<v> version peerDependencies engines` el 2026-12-29.
- [x] Auditoría previa de usos en `src/`:
  - `<quill-editor>`: único componente `src/app/peca/peca-page/blocks/franklin-dev-component/form-review/form-review.component.{ts,html}` (`QuillModule.forRoot` en `peca.module.ts`, CSS `quill.core.css`/`quill.snow.css` en `angular.json`; no usa `quill.min.js`). La suite `mutating` (`yearbook.spec.ts`) ya edita 3 campos Quill; en Tarea 1 se añade cobertura de formato (negrita/cursiva/listas/línea vacía) en Quill 1.
  - `@ngxs/store` + `@ngxs/storage-plugin`: 62 `@Select(...)` (sigue soportado hasta NGXS 21, confirmado en `amblema-backoffice` con 97 usos en `@ngxs/store@21.0.0`), 7 states; en NGXS 18 fijar `selectorOptions: { injectContainerState: true, suppressErrors: true }` y adaptar `key` → `keys` en `NgxsStoragePluginModule.forRoot(...)`. `@ngxs/storage-plugin@18–21` declara peer `ts-morph@21.0.1` (auto-instalable sin conflictos en npm 10).
  - `ng-recaptcha`: 2 archivos de app (`web.module.ts`, `form-wizard.component.ts`, más `form-wizard.component.spec.ts`), usando solo `RecaptchaV3Module`, `ReCaptchaV3Service` y `RECAPTCHA_V3_SITE_KEY` → cambio limpio a `ng-recaptcha-2`.
  - `chart.js`: `ChartsSwitcherModule` ya migró a `BaseChartDirective` + `provideCharts(withDefaultRegisterables())` en Fase 4; `chartjs-line-chart.ts` y `chartjs-bar-chart.ts` usan `chartjs-plugin-annotation` (revisar `label.enabled` → `label.display` en v3.1.0); 4 bloques PECA usan `Chart` directo (`graphics-block` con `chartjs-plugin-datalabels@2.2.0`).
  - Syncfusion: ya retirado en Fase 4 (calendario propio).
  - Imagen local `node:22`: ya descargada (`v22.23.4`, npm `10.9.9`, Debian 12 bookworm).
- [x] **Decisión aprobada por el Ing. Fidel (2026-12-29):** autorizada la actualización del archivo protegido `docker-compose.dev.yml` de `node:18.20.8-bookworm` → `node:22.23.4-bookworm` en la Tarea 3 (respaldando antes `node:18.20.8-bookworm` como `amblema-front-node18` y etiquetando la imagen local `node:22` `v22.23.4` como `node:22.23.4-bookworm`).

## Global Constraints

- Rama `actualizacion-stack` en `amblema-front`. Nada se sube (`git push`) sin autorización explícita del Ing. Fidel.
- Backend E2E siempre con `docker compose -f docker-compose.yml -f docker-compose.e2e.yml up -d` (correo bloqueado, BD `amblema_qa`). Nunca `/cron/*`.
- Builds del E2E: `npm run build:dist` y `npm run build:prerender` desde `e2e-playwright/`. Nunca `--configuration=production`; nunca escriben en `dist/`.
- `docker-compose.dev.yml` y `build-prerender.sh` usan `NG_BUILD_MAX_WORKERS=12` y `NODE_OPTIONS=--max-old-space-size=12288`; correr `readonly` con `E2E_WORKERS=8 npm run verify:dist` (con `PATH="/home/fidel/.nvm/versions/node/v22.23.4/bin:$PATH"` en el host).
- Antes de ejecutar `npm install`/`npm uninstall`/`ng update`: parar `amblema-front-dev-qa`, correr en contenedor temporal (`node:18.20.8-bookworm` en Tareas 1–2; `node:22.23.4-bookworm` desde Tarea 3) con `--user 1000:1000 -e HOME=/tmp -e NG_CLI_ANALYTICS=false -e NG_DISABLE_VERSION_CHECK=1 -e NODE_OPTIONS=--max-old-space-size=12288 -w /app`, y arrancar `amblema-front-dev-qa` al terminar.
- `maxDiffPixels: 50` no se toca. Las referencias se regeneran solo a propósito, con entrada en el registro visual y doble verificación antes del commit.
- Política de diffs: diff visual legítimo de librería → se acepta, se anota y se regenera con doble verificación; regresión → se corrige; **diff de payload (`mutating`) o pérdida de contenido SEO en el prerender → parar y consultar al Ing. Fidel.**
- Versiones exactas, nunca `@latest`. Prohibidos `--force` y `--legacy-peer-deps`.
- No modificar archivos protegidos (`docker-compose.dev.yml`, `vhost-template.conf`, `prod.Dockerfile`, `.env*`, plantillas Nginx) sin confirmación previa del Ing. Fidel.
- No se migra a control flow (`@if`/`@for`) ni a zoneless ni se corrigen defectos previos fijados (`e2e-playwright/README.md`) ni los avisos de ESLint en esta fase: solo lo que exige cada salto.

## Review Focus (cinco riesgos con su prueba)

1. **Quill 2 (`ngx-quill@26–30` + `quill@2.0.3`):** `getSemanticHTML()` convierte espacios en `&nbsp;` y líneas vacías en `<p></p>`; en `ngx-quill@30`, `valueChanges` deja de correr dentro de `NgZone` (puede congelar el contador de caracteres en `form-review`). Prueba: nuevo test de formato en Quill 1 (Tarea 1) + `yearbook.spec.ts` (`mutating`) + `post quill2` (`web.spec.ts`) con 0 diffs de payload.
2. **NGXS `3.8.2 → 18 → 21` + `@ngxs/storage-plugin`:** cambio de defaults de `selectorOptions` (`injectContainerState` / `suppressErrors`), cambio `key` → `keys` en `storage-plugin` y tipado de `store.dispatch()` (`Observable<void>`). Prueba: login, persistencia de sesión/PECA, `verify:dist` y `verify:mutating:dist` completos.
3. **`chart.js@4.6.4` + `chartjs-plugin-annotation@3.1.0` + `ng2-charts@7–10`:** cambio `label.enabled` → `label.display` en anotaciones («Meta esperada»), posibles diffs de 1–2 px en canvas o leyendas en web pública y PECA (diagnósticos y anuario). Prueba: `home`, `school-detail`, `diagnostic-reading-chart`, `yearbook` y `pdf.spec.ts`.
4. **`angular2-smart-table@4.1.1 → 4.2.0` y `ng-recaptcha-2`:** selectores renombrados en 4.0 (`angular2-st-tbody-create-cancel` → `angular2-st-tbody-save-cancel`, `angular2-st-actions` → `angular2-st-thead-create-cancel`); `4.2.0` exige linker Angular `>= 21.2`; `ng-recaptcha-2` cambia el nombre del paquete. Prueba: todas las tablas de `readonly` y `mutating`, y formularios públicos de solicitud (`request-form-*`).
5. **`@angular/ssr` 18–21 y Angular 19–21 (`BrowserModule.withServerTransition`, `this.x` en templates, CLDR `es-VE` en 21, `standalone: false`, `provideZoneChangeDetection`):** cualquier ruptura del prerender o cambio de renderizado/fechas. Prueba: `prerender.spec.ts` 10/10 sin pérdida SEO + `verify:dist` y `verify:mutating:dist` en cada salto.

## Versiones verificadas (`npm view`, 2026-12-29)

| Paquete | 17 (plan 4) | 18 | 19 | 20 | 21 |
|---|---|---|---|---|---|
| `@angular/*` | 17.3.12 | 18.2.14 | 19.2.25 | 20.3.36 | 21.2.28 |
| `@angular/cli`, `build-angular`, `@angular/ssr` | 17.3.17 | 18.2.21 | 19.2.27 | 20.3.43 | 21.2.34 |
| `@angular/cdk` | 17.3.10 | 18.2.14 | 19.2.19 | 20.2.14 | 21.0.6 *(o 21.2.14; verificar con Nebular 17)* |
| `@nebular/{theme,auth,eva-icons}` | 13.0.0 | 14.0.2 | 15.0.0 | 16.0.0 | 17.0.0 |
| `@ngxs/{store,storage-plugin}` | 3.8.2 | 18.1.6 | 19.0.0 | 20.1.0 | 21.0.0 |
| `ngx-quill` / `quill` | 24.0.5 / ^1.3.7 | 26.0.10 / 2.0.3 | 27.1.2 / 2.0.3 | 28.0.2 / 2.0.3 | 30.1.3 / 2.0.3 |
| `ng2-charts` / `chart.js` | 6.0.1 / 3.9.1 | 7.0.0 / 4.6.4 | 8.0.0 / 4.6.4 | 9.0.0 / 4.6.4 | 10.0.0 / 4.6.4 |
| `chartjs-plugin-annotation` | 1.4.0 | 3.1.0 | 3.1.0 | 3.1.0 | 3.1.0 |
| `chartjs-plugin-datalabels` | 2.2.0 | 2.2.0 | 2.2.0 | 2.2.0 | 2.2.0 |
| `angular2-smart-table` / `lodash-es` | 3.8.0 / 4.17.21 | 4.1.1 / 4.17.21 | 4.1.1 / 4.17.21 | 4.1.1 / 4.17.21 | 4.2.0 / 4.18.1 |
| `ng-recaptcha` → `ng-recaptcha-2` | `ng-recaptcha` 13.2.1 | `ng-recaptcha-2` 14.0.0 | 15.0.3 | 16.0.1 | 21.0.1 |
| `@ng-bootstrap/ng-bootstrap` | 16.0.0 | 17.0.1 | 18.0.0 | 19.0.1 | 20.0.0 |
| `@ng-select/ng-select` | 12.0.7 | 13.9.1 | 14.9.0 | 20.7.0 | 21.8.2 |
| `ngx-owl-carousel-o` | 17.0.1 | 18.0.1 | 19.0.2 | 20.1.1 | 21.0.3 |
| `@fortawesome/angular-fontawesome` | 0.14.1 | 0.15.0 | 1.0.0 | 3.0.0 | 4.0.0 |
| `angular-svg-icon` | 17.0.0 | 18.0.3 | 19.1.1 | 19.1.1 | 19.1.1 |
| `ngx-toastr` | 18.0.0 | 19.1.0 | 19.1.0 | 19.1.0 | 20.0.5 |
| `ngx-image-compress` | 18.1.7 | 18.1.7 | 18.1.7 | 18.1.7 | 18.1.7 |
| `@angular-eslint/*` | 17.5.2 | 18.4.3 | 19.8.1 | 20.7.0 | 21.4.0 |
| `typescript` | 5.4.5 | 5.5.4 | 5.8.3 | 5.9.3 | 5.9.3 |
| `zone.js` | 0.14.10 | 0.14.10 | 0.15.1 | 0.15.1 | 0.15.1 |
| `@types/node` | ^14.18.21 | 22.20.7 *(en Tarea 3 con Node 22)* | 22.20.7 | 22.20.7 | 22.20.7 |
| Node (imagen) | `18.20.8-bookworm` | `22.23.4-bookworm` *(desde Tarea 3)* | `22.23.4-bookworm` | `22.23.4-bookworm` | `22.23.4-bookworm` |

## Tareas

### Task 1: Fijar el HTML formateado del editor en Quill 1 (aún en Angular 17.3)
- Añadir en `e2e-playwright/tests/mutating/` una prueba que edite un campo `<quill-editor>` del amblemario (`form-review`) aplicando formato desde la barra de Quill (negrita, cursiva, lista con viñetas, lista numerada y línea vacía) y fije el payload HTML exacto enviado en Quill 1 (`yearbook-formatted-linux.json`), antes de subir a Quill 2.
- Verificar `npm run verify:mutating:dist` dos veces en verde.
- Commit local.

### Task 2: Angular `17.3 → 18.2`, Nebular 14, NGXS 18, Quill 2 y `ng-recaptcha-2`
- Actualizar en `package.json` a la columna `18` (excepto `chart.js`/`ng2-charts`/`chartjs-plugin-annotation` y `angular2-smart-table`, que se aíslan en Tareas 4 y 5): `@angular/*@18.2.14`, CLI/`build-angular`/`@angular/ssr` `18.2.21`, CDK `18.2.14`, Nebular `14.0.2`, `@ngxs/{store,storage-plugin}@18.1.6`, `ngx-quill@26.0.10`, `quill@2.0.3`, `ng-recaptcha` → `ng-recaptcha-2@14.0.0`, `@ng-bootstrap/ng-bootstrap@17.0.1`, `@ng-select/ng-select@13.9.1`, `ngx-owl-carousel-o@18.0.1`, `@fortawesome/angular-fontawesome@0.15.0`, `angular-svg-icon@18.0.3`, `ngx-toastr@19.1.0`, `@angular-eslint/*@18.4.3`, `typescript@5.5.4`.
- Ejecutar migraciones `--migrate-only` (`@angular/core`, `@angular/cli`, `@angular/cdk`, `@angular-eslint/schematics`) con `NG_DISABLE_VERSION_CHECK=1`.
- Adaptar:
  - NGXS 18: fijar `selectorOptions: { injectContainerState: true, suppressErrors: true }` en `app.module.ts`, actualizar `NgxsStoragePluginModule.forRoot({ keys: [...] })` y cualquier tipado de `store.dispatch()`.
  - Quill 2: añadir `quillHtmlValueGetter` (restaura espacios planos y `<p><br></p>`) y enlazar `[valueGetter]` en `form-review.component.{html,ts}`.
  - `ng-recaptcha-2`: actualizar imports de `"ng-recaptcha"` → `"ng-recaptcha-2"` en `web.module.ts`, `form-wizard.component.ts` y `form-wizard.component.spec.ts`.
- Verificar `build:dist`, `build:prerender`, `E2E_WORKERS=8 npm run verify:dist`, `npm run verify:mutating:dist` (0 diffs de payload; ante cualquier diff de payload, parar y consultar al Ing. Fidel).
- Commit local.

### Task 3: Node 22 (`22.23.4-bookworm`) en Angular 18.2
- *(Requiere autorización previa del Ing. Fidel para modificar `docker-compose.dev.yml`.)*
- Respaldar `node:18.20.8-bookworm` como `amblema-front-node18` y etiquetar la imagen local `node:22` (`v22.23.4-bookworm`) como `node:22.23.4-bookworm`.
- Actualizar `docker-compose.dev.yml` a `node:22.23.4-bookworm` y `@types/node` a `22.20.7` en `package.json`; recrear `amblema-front-dev-qa` y ejecutar `npm ci` limpio en Node 22.
- Verificar `ng serve`, `build:dist`, `build:prerender`, `E2E_WORKERS=8 npm run verify:dist`.
- Commit local.

### Task 4: `ng2-charts@7.0.0`, `chart.js@4.6.4` y `chartjs-plugin-annotation@3.1.0` (en Angular 18.2)
- Actualizar `ng2-charts@7.0.0`, `chart.js@4.6.4` y `chartjs-plugin-annotation@3.1.0` (`chartjs-plugin-datalabels` sigue en `2.2.0`).
- Actualizar `label.enabled` → `label.display` en `chartjs-line-chart.ts` y `chartjs-bar-chart.ts` (API v3 de `chartjs-plugin-annotation`), y revisar opciones de Chart.js 4 en los 4 bloques PECA.
- Verificar `build:dist`, `build:prerender`, `E2E_WORKERS=8 npm run verify:dist`, `npm run verify:mutating:dist` (si hay diffs legítimos de 1–2 px de Chart.js 4, revisar visualmente, anotar en el registro visual y regenerar con doble verificación).
- Commit local.

### Task 5: `angular2-smart-table@4.1.1` (en Angular 18.2) y rama local `angular18`
- Actualizar `angular2-smart-table` `3.8.0 → 4.1.1` (`4.2.0` se difiere a Angular 21 por `ChangeDetectionStrategy.Eager`).
- Actualizar en `src/assets/scss/_angular2-smart-table.scss` los dos selectores renombrados en 4.0 (`angular2-st-tbody-create-cancel` → `angular2-st-tbody-save-cancel`, `angular2-st-actions` → `angular2-st-thead-create-cancel`).
- Verificar `build:dist`, `build:prerender`, `E2E_WORKERS=8 npm run verify:dist`, `npm run verify:mutating:dist`.
- Commit local y crear rama local `angular18` (sin push).

### Task 6: Angular `18.2 → 19.2`, Nebular 15, NGXS 19 y rama local `angular19`
- Actualizar a la columna `19` (`@angular/*@19.2.25`, CLI/`build-angular`/`@angular/ssr` `19.2.27`, CDK `19.2.19`, Nebular `15.0.0`, `@ngxs/{store,storage-plugin}@19.0.0`, `ngx-quill@27.1.2`, `ng2-charts@8.0.0`, `ng-recaptcha-2@15.0.3`, `@ng-bootstrap/ng-bootstrap@18.0.0`, `@ng-select/ng-select@14.9.0`, `ngx-owl-carousel-o@19.0.2`, `@fortawesome/angular-fontawesome@1.0.0`, `angular-svg-icon@19.1.1`, `@angular-eslint/*@19.8.1`, `typescript@5.8.3`, `zone.js@0.15.1`).
- Ejecutar migraciones `--migrate-only` (aceptar `standalone: false` en componentes/directivas/pipes de `NgModule`).
- Retirar `BrowserModule.withServerTransition({ appId: 'serverApp' })` → `BrowserModule` + `{ provide: APP_ID, useValue: 'serverApp' }` en `app.module.ts`; corregir cualquier `this.x` en plantillas o error TS 5.8.
- Verificar `build:dist`, `build:prerender`, `E2E_WORKERS=8 npm run verify:dist`, `npm run verify:mutating:dist`.
- Commit local y crear rama local `angular19` (sin push).

### Task 7: Angular `19.2 → 20.3`, Nebular 16, NGXS 20 y rama local `angular20`
- Actualizar a la columna `20` (`@angular/*@20.3.36`, CLI/`build-angular`/`@angular/ssr` `20.3.43`, CDK `20.2.14`, Nebular `16.0.0`, `@ngxs/{store,storage-plugin}@20.1.0`, `ngx-quill@28.0.2`, `ng2-charts@9.0.0`, `ng-recaptcha-2@16.0.1`, `@ng-bootstrap/ng-bootstrap@19.0.1`, `@ng-select/ng-select@20.7.0`, `ngx-owl-carousel-o@20.1.1`, `@fortawesome/angular-fontawesome@3.0.0`, `@angular-eslint/*@20.7.0`, `typescript@5.9.3`).
- Ejecutar migraciones `--migrate-only` (`moduleResolution: bundler`, `DOCUMENT` desde `@angular/core`, sin migraciones opcionales de control flow).
- Verificar `build:dist`, `build:prerender`, `E2E_WORKERS=8 npm run verify:dist`, `npm run verify:mutating:dist`.
- Commit local y crear rama local `angular20` (sin push).

### Task 8: Angular `20.3 → 21.2`, Nebular 17, NGXS 21 y `angular2-smart-table@4.2.0`
- Actualizar a la columna `21` (`@angular/*@21.2.28`, CLI/`build-angular`/`@angular/ssr` `21.2.34`, CDK `21.0.6` o `21.2.14` según peer de Nebular 17, Nebular `17.0.0`, `@ngxs/{store,storage-plugin}@21.0.0`, `ngx-quill@30.1.3`, `ng2-charts@10.0.0`, `angular2-smart-table@4.2.0` + `lodash-es@4.18.1`, `ng-recaptcha-2@21.0.1`, `@ng-bootstrap/ng-bootstrap@20.0.0`, `@ng-select/ng-select@21.8.2`, `ngx-owl-carousel-o@21.0.3`, `@fortawesome/angular-fontawesome@4.0.0`, `ngx-toastr@20.0.5`, `@angular-eslint/*@21.4.0`).
- Ejecutar migraciones `--migrate-only` (aceptar `provideZoneChangeDetection()` en `main.ts`; revertir la migración automática de control flow si la dispara `@angular/core` v21 para mantener el alcance acordado).
- En `form-review.component.ts`: asegurar `markForCheck()` al cambiar el valor de Quill (`ngx-quill@30` deja de envolver `valueChanges` en `NgZone`).
- Revisar posibles diffs de formato horario CLDR `es-VE` (`a.m.` vs `a. m.`) en capturas; anotar y regenerar con doble verificación si aplica.
- Verificar `build:dist`, `build:prerender`, `E2E_WORKERS=8 npm run verify:dist`, `npm run verify:mutating:dist`.
- Commit local.

### Task 9: Punto de control de la fase 5
- `ng cache clean`, `npm ls --depth=0`, `ng lint` (anotar recuento), `build:dist`, `build:prerender`, `E2E_WORKERS=8 npm run verify:dist` × 2, `npm run verify:mutating:dist` × 2.
- Actualizar `docs/superpowers/specs/2026-12-08-angular-21-dependency-inventory.md`, `e2e-playwright/README.md`, `handoff.md` y `docs/superpowers/plans/2026-12-17-angular-21-phase-5-status.md`.
- Commit local (`Close phase 5 of the Angular upgrade (Angular 21.2)`), crear rama local `angular21` (sin push) y presentar resumen + registro visual al Ing. Fidel.
