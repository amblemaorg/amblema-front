# Estado del plan 5 (fase 5) — amblema-front

Copia versionada del estado de ejecución del plan
[`2026-12-17-angular-21-phase-5.md`](2026-12-17-angular-21-phase-5.md).

**Actualizado:** 2026-12-29. **Estado:** **EN CURSO** — Tareas 1–5 cerradas (rama local `angular18` con Angular 18.2, Node 22.23.4, NGXS 18, Quill 2, `chart.js@4`, `angular2-smart-table@4.1.1`, `ng-recaptcha-2`); ejecutando Tarea 6 (Angular `18.2 → 19.2`).

## Tareas

- [x] **Tarea 1 — Fijar el HTML formateado del editor en Quill 1 (Angular 17.3):** cerrada el 2026-12-29.
  - Hecho: añadida prueba `e2e-playwright/tests/mutating/quill-editor.spec.ts` (+ referencia `quill-formatted-linux.json` y entrada en `e2e-playwright/tests/mutating/README.md`) que fija `<strong>`, `<em>`, `<u>`, doble espacio, `<p><br></p>`, `<ul>`, `<ol>` y contador de caracteres en vivo en `form-review` (Quill 1).
  - Verificación: `quill-editor.spec.ts` en verde × 2 (`9.7 s`, `10.8 s`, `--update-snapshots=none`).
- [x] **Tarea 2 — Angular `17.3 → 18.2`, Nebular 14, NGXS 18, Quill 2 y `ng-recaptcha-2`:** cerrada el 2026-12-29.
  - Hecho: actualización exacta a Angular `18.2.14`, CLI/`build-angular`/`@angular/ssr` `18.2.21`, CDK `18.2.14`, Nebular `14.0.2`, `@ngxs/{store,storage-plugin}@18.1.6`, `ngx-quill@26.0.10`, `quill@2.0.3`, `ng-recaptcha-2@14.0.0`, `@ng-bootstrap/ng-bootstrap@17.0.1`, `@ng-select/ng-select@13.9.1`, `ngx-owl-carousel-o@18.0.1`, `@fortawesome/angular-fontawesome@0.15.0`, `angular-svg-icon@18.0.3`, `ngx-toastr@19.1.0`, `@angular-eslint/*@18.4.3`, `typescript@5.5.4` + migraciones `--migrate-only` (`provideHttpClient(withInterceptorsFromDi())`); `selectorOptions` explícitos y `keys` en NGXS 18; `quillHtmlValueGetter` en `form-review` (Quill 2 conserva exactamente el HTML de Quill 1); `ng-recaptcha` → `ng-recaptcha-2`; `jsonc-parser@3.3.1` elevado a raíz de `node_modules` para `proxy.conf.json`.
  - Verificación: `npm ls --depth=0` limpio; `ng serve` OK; `build:dist` (28 s, 23M) y `build:prerender` (45 s, 52M, 8 rutas) OK (`dist/` intacto); `E2E_WORKERS=8 npm run verify:dist` **71/71** (75 s, **0 regeneraciones**, 10/10 prerender SEO exacto); `npm run verify:mutating:dist` **31/31** (374 s, incluido `quill-editor.spec.ts`, **0 diffs de payload**).
- [x] **Tarea 3 — Node 22 (`22.23.4-bookworm`) en Angular 18.2:** cerrada el 2026-12-29.
  - Hecho: imagen `node:18.20.8-bookworm` respaldada como `amblema-front-node18`; `docker-compose.dev.yml` actualizado a `node:22.23.4-bookworm` (autorizado) y `@types/node` actualizado a `22.20.7`; `amblema-front-dev-qa` recreado (`v22.23.4`, npm `10.9.9`).
  - Verificación: `npm ci` limpio en Node 22 (12 s, `npm ls --depth=0` limpio); `build:dist`, `build:prerender` y `E2E_WORKERS=8 npm run verify:dist` **71/71** (82 s, `amblema_qa unchanged (23 collections)`, **0 regeneraciones**).
- [x] **Tarea 4 — `ng2-charts@7.0.0`, `chart.js@4.6.4` y `chartjs-plugin-annotation@3.1.0`:** cerrada el 2026-12-29.
  - Hecho: actualización a `ng2-charts@7.0.0`, `chart.js@4.6.4` y `chartjs-plugin-annotation@3.1.0` (`label.enabled` → `label.display` en `chartjs-bar-chart.ts` y `chartjs-line-chart.ts`).
  - Verificación: `npm ls --depth=0` limpio; `build:dist` y `build:prerender` OK (`dist/` intacto); todas las gráficas PECA y PDF pasaron con 0 diffs; 3 capturas públicas (`home-desktop`, `home-mobile`, `school-detail`) mostraron ajuste legítimo de 1–2 px en el eje inferior y anotación de Chart.js 4, anotado en `docs/superpowers/specs/2026-12-08-angular-21-visual-changes.md` y regeneradas con doble verificación: `verify:dist` **71/71 × 2** (`amblema_qa unchanged (23 collections)`), `verify:mutating:dist` **31/31** (446 s, **0 diffs de payload**).
- [x] **Tarea 5 — `angular2-smart-table@4.1.1` y rama local `angular18`:** cerrada el 2026-12-29 (rama local `angular18`).
  - Hecho: actualización a `angular2-smart-table@4.1.1` (`4.2.0` reservada para Angular 21) y adaptación de los dos selectores renombrados en `_angular2-smart-table.scss` (`angular2-st-tbody-save-cancel`, `angular2-st-thead-create-cancel`).
  - Verificación: `npm ls --depth=0` limpio; `build:dist` y `build:prerender` OK (`dist/` intacto); `verify:dist` **71/71** (`amblema_qa unchanged (23 collections)`, **0 regeneraciones**); `verify:mutating:dist` **31/31** (436 s, **0 diffs de payload**).
- [ ] **Tarea 6 — Angular `18.2 → 19.2`, Nebular 15, NGXS 19 y rama local `angular19`:** en curso.
- [ ] **Tarea 7 — Angular `19.2 → 20.3`, Nebular 16, NGXS 20 y rama local `angular20`:** pendiente.
- [ ] **Tarea 8 — Angular `20.3 → 21.2`, Nebular 17, NGXS 21 y `angular2-smart-table@4.2.0`:** pendiente.
- [ ] **Tarea 9 — Punto de control de la fase 5 y rama local `angular21`:** pendiente.

## Decisiones aprobadas (2026-12-29)

1. Autorizada la actualización de `docker-compose.dev.yml` de `node:18.20.8-bookworm` → `node:22.23.4-bookworm` (respaldando antes `amblema-front-node18`).
