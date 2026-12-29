# Estado del plan 6 (fase 6) — amblema-front

Copia versionada del estado de ejecución del plan
[`2026-12-29-angular-21-phase-6.md`](2026-12-29-angular-21-phase-6.md).

**Actualizado:** 2026-12-29. **Estado:** **EN CURSO** — Tarea 1 cerrada; iniciando Tarea 2 (migración de los 2 specs de Karma y retiro de Karma/Jasmine).

## Tareas

- [x] **Tarea 1 — Plan y archivo de estado de la Fase 6:** cerrada el 2026-12-29.
- [ ] **Tarea 2 — Migrar los 2 specs de Karma y retirar Karma/Jasmine:** en curso.
- [ ] **Tarea 3 — Limpieza de ficheros heredados de despliegue, basura en `src/` y `README.md`:** pendiente.
- [ ] **Tarea 4 — Smoke test con Nginx de producción, transición de caché y rollback:** pendiente.
- [ ] **Tarea 5 — Punto de control final de la Fase 6:** pendiente.

## Decisiones aprobadas (2026-12-29)

1. Migrar validaciones de `form-wizard` a Playwright `readonly` + test unitario Node para `updatePostsIndex`, y retirar Karma/Jasmine.
2. Eliminar `prod.Dockerfile`, `nginx-site.template.conf`, 6 bundles viejos en `src/` y `src/index.template.html`; mantener `vhost-template.conf` intacto salvo que el smoke test exija ajustes (en cuyo caso se propone antes).
3. Alcance de la Fase 6 sin Fase 6b (ESLint/control flow) y sin tocar `dist/` todavía.
