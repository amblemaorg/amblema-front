# Actualización a Angular 21 — Fase 6: cierre, limpieza y smoke test de producción (amblema-front)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cerrar la actualización de `amblema-front` en Angular 21.2 y Node 22: migrar la cobertura útil de los 2 specs de Karma y retirar Karma/Jasmine, eliminar ficheros heredados de despliegue y bundles muertos en `src/`, actualizar `README.md` con el despliegue real y su rollback, demostrar el despliegue de producción con prerender detrás del Nginx real (`devbinaural/nginx-angular:latest` + `vhost-template.conf`, transición de caché Angular 11 → 21 y rollback 21 → 11), y cerrar con doble verificación en limpio — manteniendo `dist/` intacto hasta autorización explícita del build de producción.

**Tech Stack:** Angular `21.2.28`, CLI / `@angular-devkit/build-angular` / `@angular/ssr` `21.2.34`, Node `22.23.4-bookworm`, Playwright `1.52`, `devbinaural/nginx-angular:latest` + `vhost-template.conf`, backend Flask + `scripts/seed_qa.py`.

**Spec:** `docs/superpowers/specs/2026-12-08-angular-21-upgrade-design.md` (fase 6; «Docker, scripts y despliegue»); inventario `docs/superpowers/specs/2026-12-08-angular-21-dependency-inventory.md`; registro visual `docs/superpowers/specs/2026-12-08-angular-21-visual-changes.md`.

## Decisiones aprobadas por el Ing. Fidel (2026-12-29)

1. **Karma y 2 specs:** migrar validaciones de `form-wizard` a Playwright `readonly` + test unitario Node (`node:test`) para `updatePostsIndex`, y retirar Karma/Jasmine.
2. **Limpieza de archivos protegidos/heredados:** eliminar `prod.Dockerfile`, `nginx-site.template.conf`, los 6 bundles compilados viejos en `src/` (`src/{main,runtime,9}-es{5,2015}.*.js`) y `src/index.template.html`; mantener `vhost-template.conf` intacto y solo proponer cambios si el smoke test de producción los exige.
3. **Alcance:** solo Fase 6 (sin Fase 6b / ESLint y sin modificar `dist/` todavía).

## Global Constraints

- Rama `actualizacion-stack` en `amblema-front`. Nada se sube (`git push`) sin autorización explícita.
- Backend E2E siempre con `docker compose -f docker-compose.yml -f docker-compose.e2e.yml up -d` (correo bloqueado, BD `amblema_qa`). Nunca `/cron/*` ni la API real `amblema.org/api`.
- `dist/` no se toca en esta fase (todos los builds de verificación van a `/tmp` dentro del contenedor o a `e2e-playwright/.dist`/`.prerender`).
- Versiones exactas, prohibidos `--force` y `--legacy-peer-deps`.
- `vhost-template.conf` no se modifica sin propuesta y confirmación previa del Ing. Fidel.

## Tareas

### Task 1: Plan y archivo de estado de la Fase 6
- Escribir `docs/superpowers/plans/2026-12-29-angular-21-phase-6.md` y `docs/superpowers/plans/2026-12-29-angular-21-phase-6-status.md`.
- Commit local.

### Task 2: Migrar los 2 specs de Karma y retirar Karma/Jasmine
- Añadir `e2e-playwright/tests/form-wizard-validation.spec.ts` (`readonly`, sin enviar formularios): cubre los 8 casos de `form-wizard.component.spec.ts` sobre los formularios públicos reales (botón «Siguiente» bloqueado con campos vacíos, RIF/cédula con letras, correo inválido, nombre con caracteres especiales, apellido con números, teléfono con letras, cantidad de estudiantes negativa y campo requerido vacío, comprobando los mensajes exactos).
- Extraer la lógica pura `updatePostsIndex` a `src/app/web/pages/blog/blog-archive/posts-index.helper.ts`, reutilizarla en `blog-archive.component.ts` y cubrir sus 3 casos (crece `200 → 220`, decrece `200 → 180`, queda vacío `200 → 0`) en `tests/posts-index.test.mjs` ejecutado con `npm test` (`node --test`).
- Retirar `form-wizard.component.spec.ts`, `blog-archive.component.spec.ts`, `karma.conf.js`, `src/test.ts`, `tsconfig.spec.json`, `src/assets/tests/`, target `test` de `angular.json`, script `test-coverage`, y dependencias `karma`, `karma-chrome-launcher`, `karma-coverage-istanbul-reporter`, `karma-jasmine`, `karma-jasmine-html-reporter`, `karma-spec-reporter`, `jasmine-core`, `@types/jasmine`.
- Verificar `npm ls --depth=0`, `npm test`, `build:dist`, `build:prerender`, `E2E_WORKERS=4 npm run verify:dist`.
- Commit local.

### Task 3: Limpieza de ficheros heredados de despliegue, basura en `src/` y actualización de `README.md`
- Eliminar `prod.Dockerfile`, `nginx-site.template.conf`, `src/index.template.html` y los 6 bundles viejos versionados en `src/` (`src/{main,runtime,9}-es{5,2015}.*.js`).
- Revisar scripts de `package.json` y actualizar `README.md` con el stack actual (Angular 21.2, Node 22, `@angular/ssr`), el despliegue estático real (`npm run prerender` → commit de `dist/browser` y retiro de `dist/server`), el rollback exacto y el aviso de rotación de credenciales heredadas en el historial Git.
- Verificar `build:dist`, `build:prerender`, `E2E_WORKERS=4 npm run verify:dist`.
- Commit local.

### Task 4: Smoke test con Nginx de producción, transición de caché y rollback
- Añadir `e2e-playwright/tools/smoke-prod.sh`, `e2e-playwright/tests/smoke/prod-nginx.spec.ts`, proyecto `smoke` en `e2e-playwright/playwright.config.ts` (solo activo con `SMOKE_PROD=1`, con `--host-resolver-rules` bloqueando `amblema.org`) y script `"smoke:prod"` en `e2e-playwright/package.json`.
- El script compila `--configuration=production,prerender` en una copia `/tmp/smoke` dentro de `amblema-front-dev-qa` con la API apuntando a `http://localhost:10505/` y rutas de QA (sin tocar el repo ni `dist/`), extrae el bundle actual de Angular 11 (`HEAD:dist/browser` desde git), y levanta `devbinaural/nginx-angular:latest` con `vhost-template.conf` montado en puerto local (`SMOKE_PORT=2108`) sirviendo un symlink atómico `dist/browser` → `new/` | `old/`.
- La suite verifica:
  1. Rutas prerenderizadas (`/`, `/nosotros`, `/escuelas/<slug>`, `/blog/post/<id>`): `200`, HTML prerenderizado con `<title>`, meta SEO y contenido real, sin `amblema.org/api`.
  2. Estáticos y Content-Types (`.js`, `.css`, `.webp`, `.woff2`, `robots.txt`, `sitemap.xml`, `llms.txt`) + `404` real en estáticos inexistentes.
  3. Navegación SPA desde ruta prerenderizada y carga directa de ruta no prerenderizada (`/auth/login`).
  4. Transición de caché Angular 11 → Angular 21 en el mismo origen/Nginx (ruta prerenderizada y ruta no prerenderizada sin errores de consola ni 404 de chunks).
  5. Rollback Angular 21 → Angular 11 en el mismo origen/Nginx sin errores locales.
- Si el smoke test evidencia un problema real en `vhost-template.conf` (p. ej. cabeceras de caché o `/index.original.html`), **parar y proponer al Ing. Fidel** antes de tocarlo.
- Verificar `npm run smoke:prod` × 2 en verde.
- Commit local.

### Task 5: Punto de control final de la Fase 6
- `ng cache clean`, `npm ls --depth=0`, `npm test`, `ng lint` (anotar recuento), `build:dist`, `build:prerender`, `E2E_WORKERS=4 npm run verify:dist` × 2, `npm run verify:mutating:dist` × 2, `npm run smoke:prod` × 2, verificar `git status --short dist/` vacío.
- Actualizar `docs/superpowers/plans/2026-12-29-angular-21-phase-6-status.md`, `docs/superpowers/specs/2026-12-08-angular-21-dependency-inventory.md`, `e2e-playwright/README.md` y `handoff.md`.
- Commit local (`Close phase 6 of the Angular upgrade (deploy smoke test and cleanup)`) y entregar reporte final al Ing. Fidel.
