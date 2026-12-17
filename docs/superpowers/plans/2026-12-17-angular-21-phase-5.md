# Actualización a Angular 21 — Fase 5: Angular 17 → 21 y Node 22 (amblema-front)

> **BORRADOR (esqueleto).** Se completa al cerrar el plan 4. No se ejecuta tal cual: antes, pasar la lista «Antes de ejecutar».
>
> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar `amblema-front` en Angular 21.2 con Node 22, con todas las librerías en su versión para la 21 y alineadas con el backoffice (Nebular 17, NGXS 21, `ngx-quill` 30 con Quill 2, `ng2-charts` 10 con chart.js 4, `angular2-smart-table` 4.2.0, `ng-recaptcha-2`), con la suite en verde en la 21.

**Architecture:** Igual que el plan 5 del backoffice (`amblema-backoffice/docs/superpowers/plans/2026-12-07-angular-21-phase-5.md`): primero se fija el HTML del editor en Quill 1; el salto a 18 junta NGXS 18 y Quill 2 (no se pueden separar sin forzar peers); Node 22 en la 18; chart.js 4 y la tabla 4.x en tareas propias en la 18; después 19, 20 y 21, un salto por tarea.

**Tech Stack:** Angular 17.3 → 21.2, Node 18 → 22.23.5, Playwright 1.52.

**Spec:** `docs/superpowers/specs/2026-12-08-angular-21-upgrade-design.md` (fase 5).

## Antes de ejecutar

- [ ] Plan 4 cerrado (rama `angular17`, prerender con `@angular/ssr` en verde).
- [ ] Rehacer la tabla con `npm view` (la del backoffice es de 2026-12-07; puede haber parches nuevos).
- [ ] Comprobar cómo pinta el front el HTML guardado por Quill 2 (el backoffice ya escribe con Quill 2; la prueba `post quill2` de `web.spec.ts` lo cubre en la web pública).
- [ ] Copiar Global Constraints, rulings y Review Focus.

## Versiones previstas (borrador)

| Paquete | 17 (plan 4) | 18 | 19 | 20 | 21 |
|---|---|---|---|---|---|
| `@angular/*` | 17.3.12 | 18.2.14 | 19.2.25 | 20.3.36 | 21.2.27 |
| `@nebular/*` | 13.0.0 | 14.0.2 | 15.0.0 | 16.0.0 | 17.0.0 |
| `@ngxs/store` + `storage-plugin` (aquí sí se usa) | 3.8.2 | 18.1.6 | 19.0.0 | 20.1.0 | 21.0.0 |
| `ngx-quill` / `quill` | 24.0.5 / 1.3.7 | 26.0.10 / 2.0.3 | 27.1.2 | 28.0.2 | 30.1.3 |
| `ng2-charts` / `chart.js` | 3.1.2 / 3.9.1 | 7.0.0 / 4.6.3 | 8.0.0 | 9.0.0 | 10.0.0 |
| `chartjs-plugin-annotation` | 1.4.0 | 3.1.0 | | | |
| `angular2-smart-table` | 3.8.0 | 4.2.0 | 4.2.0 | 4.2.0 | 4.2.0 |
| `ng-recaptcha` | 13.2.1 | → `ng-recaptcha-2` 14.x | 15.x | 16.x | 21.0.1 |
| `@ng-bootstrap/ng-bootstrap` | 16.x | 17.x | 18.x | 19.x | 20.0.0 |
| `ngx-owl-carousel-o` | 17.0.1 | 18.0.1 | 19.0.2 | 20.1.1 | 21.0.3 |
| `ngx-toastr` | 18/19 | 19 | 19 | 19.1 | 20.0.5 |
| `@angular/ssr` | 17 | 18 | 19 | 20 | 21 |
| `typescript` | 5.4.5 | 5.5.4 | 5.8.3 | 5.9.3 | 5.9.3 |
| Node (imagen) | 18.20.8 | 22.23.5 | 22.23.5 | 22.23.5 | 22.23.5 |

## Tareas (esqueleto)

### Task 1: Fijar el HTML del editor en Quill 1 (Angular 17)
Capturar el payload de los editores de PECA que escriben HTML (bloques con `quill-editor`) antes de Quill 2.

### Task 2: Angular 17.3 → 18.2, NGXS 18 y Quill 2
`dist/quill.min.js` ya no existe en Quill 2: el script de `angular.json` pasa a `dist/quill.js`. `@Select` deprecado pero funciona. Cualquier diff de payload: parar y consultar.

### Task 3: Node 22 (en Angular 18)
Etiquetar `amblema-front-node18`; `node:22.23.5-bookworm`.

### Task 4: `ng2-charts` 7 y chart.js 4 (en Angular 18)
`NgChartsModule` desaparece: `BaseChartDirective` + `provideCharts(withDefaultRegisterables())`; `chartjs-plugin-annotation` 3.1.0 y `datalabels` 2.2.0.

### Task 5: `angular2-smart-table` 4.2.0 y `ng-recaptcha-2` (en Angular 18)
Leer el changelog 3.8 → 4.2.0 antes de tocar. `ng-recaptcha` → `ng-recaptcha-2` (cambio de paquete; mismos componentes).

### Task 6: Angular 18.2 → 19.2
Migración `standalone: false` en todo lo de `NgModule` (se acepta tal cual).

### Task 7: Angular 19.2 → 20.3

### Task 8: Angular 20.3 → 21.2
`provideZoneChangeDetection` explícito (se acepta). Zoneless no es objetivo.

### Task 9: Punto de control de la fase 5
Suite dos veces; ramas `angular18`…`angular21`; registro visual a Fidel.

## Riesgos

- Syncfusion: la versión de la agenda en la 21 (35.x según el inventario) puede cambiar mucho el aspecto y pedir licencia; decidir con Fidel la clave antes de subir.
- `xlsx` 0.17 de npm tiene vulnerabilidades conocidas (inventario): valorar el paquete del CDN de SheetJS aquí o en la fase 6.
- El PDF del amblemario es raster (`html2canvas` + jsPDF): antes de tocar librerías de PDF, añadir comparación de píxeles (handoff del plan 1).

## Trabajo que se puede adelantar en paralelo

- Changelogs de Nebular 14–17, NGXS 18–21, `angular2-smart-table` 4, `ng-recaptcha-2` y Syncfusion 2x–35, con los cambios que afectan a `src/`.
