# Estado del plan 4 (fase 4) — amblema-front

Copia versionada del estado de ejecución del plan
[`2026-12-17-angular-21-phase-4.md`](2026-12-17-angular-21-phase-4.md).

**Actualizado:** 2026-12-29. **Estado:** **EN CURSO** — Plan 4 finalizado con aprobaciones del Ing. Fidel; iniciando Tarea 1 (Node 18).

## Tareas

- [ ] **Tarea 1 — Node 18 (`18.20.8-bookworm`) en Angular 15.2:** en curso.
- [ ] **Tarea 2 — Sustituir `@syncfusion/ej2-angular-schedule` por calendario propio liviano:** pendiente.
- [ ] **Tarea 3 — Angular `15.2 → 16.2`, `angular2-smart-table@3.8.0` y fin de `ngcc`:** pendiente.
- [ ] **Tarea 4 — Angular `16.2 → 17.3`, builder `application` y prerender con `@angular/ssr`:** pendiente.
- [ ] **Tarea 5 — Punto de control de la fase 4:** pendiente.

## Decisiones aprobadas (2026-12-29)

1. `docker-compose.dev.yml`: `node:16.20.2-bullseye` → `node:18.20.8-bookworm` (respaldando antes `amblema-front-node16`).
2. Syncfusion (Opción B): sustituir `@syncfusion/ej2-angular-schedule` por componente propio de solo lectura (`Mes` + `Listado`), retirar los 9 CSS globales y `cldr-data`, y anotar `schedule-linux.png` en el registro visual.
3. Prerender `@angular/ssr@17.3.17`: `prerender.routesFile` + retirar `TransferHttpCacheModule` sin hidratación.
