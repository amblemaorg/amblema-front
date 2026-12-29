# Estado del plan 5 (fase 5) — amblema-front

Copia versionada del estado de ejecución del plan
[`2026-12-17-angular-21-phase-5.md`](2026-12-17-angular-21-phase-5.md).

**Actualizado:** 2026-12-29. **Estado:** **EN CURSO** — Tarea 1 cerrada (HTML formateado de Quill 1 fijado); ejecutando Tarea 2 (Angular `17.3 → 18.2`, Nebular 14, NGXS 18, Quill 2 y `ng-recaptcha-2`).

## Tareas

- [x] **Tarea 1 — Fijar el HTML formateado del editor en Quill 1 (Angular 17.3):** cerrada el 2026-12-29.
  - Hecho: añadida prueba `e2e-playwright/tests/mutating/quill-editor.spec.ts` (+ referencia `quill-formatted-linux.json` y entrada en `e2e-playwright/tests/mutating/README.md`) que fija `<strong>`, `<em>`, `<u>`, doble espacio, `<p><br></p>`, `<ul>`, `<ol>` y contador de caracteres en vivo en `form-review` (Quill 1).
  - Verificación: `quill-editor.spec.ts` en verde × 2 (`9.7 s`, `10.8 s`, `--update-snapshots=none`).
- [ ] **Tarea 2 — Angular `17.3 → 18.2`, Nebular 14, NGXS 18, Quill 2 y `ng-recaptcha-2`:** en curso.
- [ ] **Tarea 3 — Node 22 (`22.23.4-bookworm`) en Angular 18.2:** pendiente *(aprobado el 2026-12-29)*.
- [ ] **Tarea 4 — `ng2-charts@7.0.0`, `chart.js@4.6.4` y `chartjs-plugin-annotation@3.1.0`:** pendiente.
- [ ] **Tarea 5 — `angular2-smart-table@4.1.1` y rama local `angular18`:** pendiente.
- [ ] **Tarea 6 — Angular `18.2 → 19.2`, Nebular 15, NGXS 19 y rama local `angular19`:** pendiente.
- [ ] **Tarea 7 — Angular `19.2 → 20.3`, Nebular 16, NGXS 20 y rama local `angular20`:** pendiente.
- [ ] **Tarea 8 — Angular `20.3 → 21.2`, Nebular 17, NGXS 21 y `angular2-smart-table@4.2.0`:** pendiente.
- [ ] **Tarea 9 — Punto de control de la fase 5 y rama local `angular21`:** pendiente.

## Decisiones aprobadas (2026-12-29)

1. Autorizada la actualización de `docker-compose.dev.yml` de `node:18.20.8-bookworm` → `node:22.23.4-bookworm` (respaldando antes `amblema-front-node18`).
