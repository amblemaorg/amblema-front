# Estado del plan 6 (fase 6) — amblema-front

Copia versionada del estado de ejecución del plan
[`2026-12-29-angular-21-phase-6.md`](2026-12-29-angular-21-phase-6.md).

**Actualizado:** 2026-12-29. **Estado:** **EN CURSO** — Tareas 1–4 cerradas; ejecutando Tarea 5 (punto de control final de la Fase 6).

## Tareas

- [x] **Tarea 1 — Plan y archivo de estado de la Fase 6:** cerrada el 2026-12-29.
- [x] **Tarea 2 — Migrar los 2 specs de Karma y retirar Karma/Jasmine:** cerrada el 2026-12-29.
  - Hecho: migradas las validaciones de `form-wizard` a `e2e-playwright/tests/form-wizard-validation.spec.ts` (`readonly`, sin envíos); extraído `updatePostsIndex` a `src/app/web/pages/blog/blog-archive/posts-index.helper.ts` con prueba unitaria Node (`tests/posts-index.test.mjs`, `npm test`); retirados `karma.conf.js`, `src/test.ts`, `tsconfig.spec.json`, `src/assets/tests/`, los 2 `.spec.ts`, target `test` de `angular.json`, script `test-coverage` y los 8 paquetes de Karma/Jasmine (`-40` paquetes en `node_modules`).
  - Verificación: `npm ls --depth=0` limpio; `npm test` **3/3** (`162 ms`); `build:dist`, `build:prerender` y `E2E_WORKERS=4 npm run verify:dist` **73/73** (`117 s`, `amblema_qa unchanged (23 collections)`).
- [x] **Tarea 3 — Limpieza de ficheros heredados de despliegue, basura en `src/` y `README.md`:** cerrada el 2026-12-29.
  - Hecho: eliminados `prod.Dockerfile`, `nginx-site.template.conf`, `src/index.template.html` y los 6 bundles compilados heredados en `src/` (`src/{main,runtime,9}-es{5,2015}.*.js`, ~19,7 MB); actualizado `README.md` con el stack Angular 21.2 / Node 22, el flujo real de despliegue con `@angular/ssr`, el rollback exacto y el aviso de rotación de credenciales del historial Git.
  - Verificación: `build:dist`, `build:prerender` y `E2E_WORKERS=4 npm run verify:dist` **73/73** (`117 s`, `amblema_qa unchanged (23 collections)`), `dist/` intacto.
- [x] **Tarea 4 — Smoke test con Nginx de producción, transición de caché y rollback:** cerrada el 2026-12-29.
  - Hecho: añadidos `e2e-playwright/tools/smoke-prod.sh`, `e2e-playwright/tests/smoke/prod-nginx.spec.ts`, proyecto `smoke` condicional (`SMOKE_PROD=1`) en `e2e-playwright/playwright.config.ts` (con `--host-resolver-rules` bloqueando `amblema.org` y excluido de `readonly`/`mutating`) y script `"smoke:prod"` en `e2e-playwright/package.json`. Compila `--configuration=production,prerender` en `/tmp/smoke` con la API local (`localhost:10505`), extrae `HEAD:dist/browser` (Angular 11) y levanta `devbinaural/nginx-angular:latest` con `vhost-template.conf` intacto en `:2108`.
  - Verificación: `npm run smoke:prod` **3/3 × 2** (HTML prerenderizado + SEO + Content-Types + 404 real, hidratación SPA + login `/auth/login → /peca`, transición de caché Angular `11 → 21` y rollback `21 → 11` en el mismo origen con **0 chunks 404, 0 errores locales y 0 fugas a `amblema.org`**). Confirmado que `vhost-template.conf` no requiere modificaciones.
- [ ] **Tarea 5 — Punto de control final de la Fase 6:** en curso.

## Decisiones aprobadas (2026-12-29)

1. Migrar validaciones de `form-wizard` a Playwright `readonly` + test unitario Node para `updatePostsIndex`, y retirar Karma/Jasmine.
2. Eliminar `prod.Dockerfile`, `nginx-site.template.conf`, 6 bundles viejos en `src/` y `src/index.template.html`; mantener `vhost-template.conf` intacto salvo que el smoke test exija ajustes (en cuyo caso se propone antes).
3. Alcance de la Fase 6 sin Fase 6b (ESLint/control flow) y sin tocar `dist/` todavía.
