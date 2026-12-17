# Actualización a Angular 21 — Fase 3: Angular 12 → 15, Node 16, ESLint y `sass` (amblema-front)

> **BORRADOR (esqueleto).** Se completa al cerrar el plan 2 (`2026-12-17-angular-21-phase-1-2.md`), con lo que haya destapado su punto de control. No se ejecuta tal cual: antes, pasar la lista «Antes de ejecutar».
>
> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar `amblema-front` en Angular 15.2 con Node 16, ESLint en lugar de TSLint, `sass` en lugar de `node-sass`, RxJS 7 y sus librerías en versiones compatibles, con `readonly` (prerender incluido) y `mutating` en verde en la 15.

**Architecture:** Un salto de Angular por tarea, como el plan 3 del backoffice (`amblema-backoffice/docs/superpowers/plans/2026-12-02-angular-21-phase-3.md`), que resolvió casi los mismos paquetes. Las tareas que cambian el toolchain (ESLint, Node, `sass`) van solas para que sus diffs no se mezclen con los de un salto.

**Tech Stack:** Angular 12.2 → 15.2, Node 14 → 16.20.2, Nebular 8 → 11, Playwright 1.52.

**Spec:** `docs/superpowers/specs/2026-12-08-angular-21-upgrade-design.md` (fase 3); inventario `docs/superpowers/specs/2026-12-08-angular-21-dependency-inventory.md`.

## Antes de ejecutar

- [ ] Plan 2 cerrado: rama `angular12`, suite verde dos veces, registro visual presentado a Fidel.
- [ ] Rehacer la tabla de versiones con `npm view <pkg>@<v> peerDependencies` y `minVersion` Ivy (la de abajo viene del inventario y del backoffice, sin comprobar en el front).
- [ ] Copiar las Global Constraints del plan 2 (no cambian) y añadir las rulings que salgan de la tabla.
- [ ] Escribir la Review Focus (cinco riesgos con su prueba en la tarea dueña).
- [ ] Integrar `master` si trae algo.

## Versiones previstas (borrador)

| Paquete | 12 (plan 2) | 13 | 14 | 15 |
|---|---|---|---|---|
| `@angular/*` | 12.2.x | 13.4.0 | 14.3.0 | 15.2.10 |
| `@nebular/*` | 8.0.0 | 9.0.3 | 10.0.0 | 11.0.1 |
| `@ng-bootstrap/ng-bootstrap` | 10.0.0 | 11.x | 13.x | 14.x |
| `@ng-select/ng-select` | 7.4.0 | 8.3.0 | 9.1.0 | 10.0.4 |
| `ngx-owl-carousel-o` | 6.0.3 | 7.0.5 | 14.0.2 | 15.0.2 |
| `angular2-smart-table` | 2.0.8 | 2.4.0 | 2.10.1 | 2.10.1 |
| `ngx-quill` (Quill 1) | 15.0.0 | 16.2.1 (la 17 lleva `minVersion` 14) | 20.0.1 | 21.0.2 |
| `@ngxs/store` + `storage-plugin` | 3.7.4 | 3.7.4 | 3.8.2 | 3.8.2 |
| `rxjs` | 6.6.7 | 6.6.7 | 7.8.1 | 7.8.1 |
| `@fortawesome/angular-fontawesome` | 0.9.0 | 0.10 | 0.11 | 0.12 |
| `angular-svg-icon` | 12.0.0 | 13 | 14 | 15 |
| `ng-recaptcha` | 8.0.1 | 9 | 10 | 11 |
| `ngx-toastr` | 13.2.1 | 14/15 | 15 | 16 |
| `@syncfusion/ej2-angular-schedule` | 19.4.55 | según su documentación por versión de Angular | | |
| `typescript` | 4.3 | 4.6.4 | 4.8.4 | 4.8.4 |
| Node (imagen) | 14.21.3 | 16.20.2 | 16.20.2 | 16.20.2 |

## Tareas (esqueleto)

### Task 1: Angular 12.2 → 13.4
`ng update` de core/cli/cdk y Nebular 9; librerías con peer `^13`. Angular 13 quita IE11 y el build diferencial (el registro visual ya lo tiene). Probar a quitar pines de Babel heredados del ES5 si los hay.

### Task 2: TSLint → ESLint
Esquema `convert-tslint-to-eslint` de `@angular-eslint` 13.x; fuera `tslint`, `codelyzer`, `tslint.json`. No se arreglan errores: se anota el recuento (la corrección es una fase propia al final, como la 6b del backoffice; pendiente de que Fidel la apruebe también para el front).

### Task 3: Node 16 y `node-sass` → `sass`
Antes de cambiar la imagen: etiquetar la actual como `amblema-front-node14` (builds urgentes de `master`). Imagen `node:16.20.2-bullseye` en `docker-compose.dev.yml`; npm 8 es estricto con los peers: resolver antes los bloqueos (`pdfmake-wrapper` pide `pdfmake ^0.1`: decidir si se retira como en el backoffice o se fija). `node-sass` → `sass` (el builder ya lo admite); revisar `/deep/` y divisiones con `/` en SCSS. Recrear el contenedor y `npm ci`.

### Task 4: Angular 13.4 → 14.3, RxJS 7, NGXS 3.8 y `ngx-quill` 20
Lección del backoffice: NGXS 3.8 obligó a mover `NgxsModule.forRoot` al `AppModule` y `forFeature` a los módulos de rutas; fijar `selectorOptions`. `toPromise` deprecado (no se toca). Formularios tipados: la migración pone `UntypedFormGroup`, se acepta.

### Task 5: Angular 14.3 → 15.2
Nebular 11: imports de Sass sin `~`. `ngx-owl-carousel-o` 15. Comprobar que el prerender (aún `@nguniversal`) sigue generando las 8 rutas: `@nguniversal` 15 en este salto.

### Task 6: Punto de control de la fase 3
Build limpio, prerender, `verify:dist` x2, `verify:mutating:dist` x2; inventario, README, `handoff.md`; ramas locales `angular13`, `angular14`, `angular15`; registro visual a Fidel.

## Riesgos ya vistos en el backoffice

- `ngx-bootstrap` 8 movió la fecha a medianoche local (diff de payload aceptado por Fidel). Aquí el datepicker es `NgbDatepicker` (plan 2): vigilar `dates.spec.ts` en cada salto de ng-bootstrap.
- `ngx-quill` 17 declara peer `>=13` pero no compila en la 13 (`minVersion` 14).
- npm 8 con peers estrictos rompe `npm ci` si queda un peer desfasado: resolverlo antes de cambiar Node, nunca con `--legacy-peer-deps`.

## Riesgos propios del front

- `@nguniversal` 12 → 15 y el `server.ts` con `domino`: el prerender es la parte del front que el backoffice no tenía. `prerender.spec.ts` en cada salto.
- `ng-recaptcha` en los formularios públicos (no hay envío en la suite: comprobar a mano que el widget se pinta).
- Syncfusion: banner de licencia al subir de versión; la decisión es registrar la clave, no enmascarar (handoff del plan 1).

## Trabajo que se puede adelantar en paralelo (sin ejecutar suites)

- Comprobar peers y `minVersion` de toda la tabla (un agente con `npm view` y los tarballs).
- Leer los changelogs de Nebular 9–11, `ngx-owl-carousel-o` 7–15, NGXS 3.8 y `@nguniversal` 13–15 y anotar los cambios que afecten a `src/`.
