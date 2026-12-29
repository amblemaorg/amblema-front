# Estado del plan 4 (fase 4) — amblema-front

Copia versionada del estado de ejecución del plan
[`2026-12-17-angular-21-phase-4.md`](2026-12-17-angular-21-phase-4.md).

**Actualizado:** 2026-12-29. **Estado:** **EN CURSO** — Tareas 1, 2 y 3 cerradas (Node 18.20.8, calendario propio sin Syncfusion, Angular 16.2 + `angular2-smart-table@3.8.0` sin `ngcc`, rama local `angular16`); iniciando Tarea 4 (Angular `16.2 → 17.3`, builder `application` y prerender con `@angular/ssr@17.3.17`).

## Tareas

- [x] **Tarea 1 — Node 18 (`18.20.8-bookworm`) en Angular 15.2:** cerrada el 2026-12-29.
  - Hecho: imagen `node:16.20.2-bullseye` respaldada como `amblema-front-node16`; `docker-compose.dev.yml` actualizado a `node:18.20.8-bookworm` y `amblema-front-dev-qa` recreado (`v18.20.8`, npm `10.8.2`).
  - Verificación: `npm ci` limpio en Node 18 OK (sin `--legacy-peer-deps` ni `--force`); `ng serve` compilado sin errores; `build:dist && build:prerender` OK (`dist/` intacto); `E2E_WORKERS=8 npm run verify:dist` **71/71** en 78 s (`amblema_qa unchanged (23 collections)`, **0 regeneraciones**).
- [x] **Tarea 2 — Sustituir `@syncfusion/ej2-angular-schedule` por calendario propio liviano:** cerrada el 2026-12-29.
  - Hecho: reescrito `schedule-block.component.{ts,html,scss}` como calendario propio de solo lectura (`Mes` + `Listado` + navegación mensual + `HOY` + popover de detalle de evento); retirado `ScheduleModule` de `peca.module.ts`, retirados `@syncfusion/ej2-angular-schedule` y `cldr-data` (33 paquetes menos), retirados los 9 CSS globales de `@syncfusion/*` de `angular.json` y reglas `.e-*` de `peca-vendor-styles.component.scss` y `peca.component.scss`.
  - Impacto en bundle: `styles.css` bajó de `1,91 MB` a `195,91 kB` y `peca-module` de `8,33 MB` a `6,19 MB`.
  - Verificación: `build:dist && build:prerender` OK (`dist/` intacto); `verify:dist` 70/71 con diff esperado solo en `schedule-linux.png`; anotado en `docs/superpowers/specs/2026-12-08-angular-21-visual-changes.md`, regenerada `schedule-linux.png` y doble verificación `E2E_WORKERS=8 npm run verify:dist` × 2 en verde (**71/71** × 2, `amblema_qa unchanged (23 collections)`).
- [x] **Tarea 3 — Angular `15.2 → 16.2`, `angular2-smart-table@3.8.0` y fin de `ngcc`:** cerrada el 2026-12-29 (rama local `angular16`).
  - Hecho: actualización exacta a Angular `16.2.12`, CLI/build-angular `16.2.16`, CDK `16.2.14`, Nebular `12.0.0`, `angular2-smart-table@3.8.0` (retirando `ng2-completer` y `angular2-multiselect-dropdown`, fin definitivo de `ngcc`), `@ng-bootstrap/ng-bootstrap@15.1.2`, `@ng-select/ng-select@11.2.0`, `ngx-owl-carousel-o@16.0.1`, `ngx-quill@23.0.3`, `@fortawesome/angular-fontawesome@0.13.0`, `angular-svg-icon@16.0.0`, `ng-recaptcha@12.0.2`, `ngx-toastr@17.0.2`, `ng2-charts@5.0.4`, `@nguniversal/*@16.2.0`, `@angular-builders/custom-webpack@16.0.0`, `@angular-eslint/*@16.3.1`, `typescript@5.1.6` y `zone.js@0.13.3` + migraciones `--migrate-only`.
  - Adaptaciones: retirado `BrowserTransferStateModule` (eliminado en Angular 16) de los 4 módulos de `previous-steps`; adaptadas tablas a `angular2-smart-table@3.8.0` (`valuePrepareFunction` con `cell.getRow().getData()`, `componentInitFunction` con `cell.getRawValue()`, `isFilterable: false`, `filter.inputClass: "form-control"`, triángulo de orden 2.x y `display: block; width: 100%` en checkboxes multi-selección en `_angular2-smart-table.scss`).
  - Verificación: `npm ls --depth=0` limpio; `build:dist` (28M) y `build:prerender` (50M, 8 rutas) OK (`dist/` intacto); `E2E_WORKERS=8 npm run verify:dist` **71/71** (80 s, `amblema_qa unchanged (23 collections)`, **0 regeneraciones**); `npm run verify:mutating:dist` **30/30** (334 s, **0 diffs de payload**).
- [ ] **Tarea 4 — Angular `16.2 → 17.3`, builder `application` y prerender con `@angular/ssr`:** en curso.
- [ ] **Tarea 5 — Punto de control de la fase 4:** pendiente.

## Decisiones aprobadas (2026-12-29)

1. `docker-compose.dev.yml`: `node:16.20.2-bullseye` → `node:18.20.8-bookworm` (respaldando antes `amblema-front-node16`).
2. Syncfusion (Opción B): sustituir `@syncfusion/ej2-angular-schedule` por componente propio de solo lectura (`Mes` + `Listado`), retirar los 9 CSS globales y `cldr-data`, y anotar `schedule-linux.png` en el registro visual.
3. Prerender `@angular/ssr@17.3.17`: `prerender.routesFile` + retirar `TransferHttpCacheModule` sin hidratación.
