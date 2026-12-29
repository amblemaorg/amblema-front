# Estado del plan 3 (fase 3) — amblema-front

Copia versionada del estado de ejecución del plan
[`2026-12-17-angular-21-phase-3.md`](2026-12-17-angular-21-phase-3.md).

**Actualizado:** 2026-12-29. **Estado:** **EN CURSO** (Tareas 1 y 2 planificadas en esta corrida; Tareas 3–6 pendientes de confirmación para Node 16 / `pdfmake-wrapper`).

## Tareas

- [ ] **Tarea 1 — Angular 12.2 → 13.4 y Nebular 9 (Node 14):** en progreso.
- [ ] **Tarea 2 — TSLint → ESLint (Node 14):** pendiente.
- [ ] **Tarea 3 — Node 16 y `node-sass` → `sass`:** bloqueada por confirmación de `docker-compose.dev.yml` y decisión sobre `pdfmake-wrapper`.
- [ ] **Tarea 4 — Angular 13.4 → 14.3, RxJS 7, NGXS 3.8 y `ngx-quill` 20:** pendiente.
- [ ] **Tarea 5 — Angular 14.3 → 15.2:** pendiente.
- [ ] **Tarea 6 — Punto de control de la fase 3:** pendiente.

## Para retomar

- Base: rama `actualizacion-stack` (cierre del plan 2 en `angular12`, `07e1e714`).
- Host: 16 cores / 62 GiB RAM, `NG_BUILD_MAX_WORKERS=12`, `NODE_OPTIONS=--max-old-space-size=12288`, `E2E_WORKERS=8`.
