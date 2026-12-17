# Actualización a Angular 21 — Fase 6: cierre, Docker, scripts, prueba de humo y build de producción (amblema-front)

> **BORRADOR (esqueleto).** Se completa al cerrar el plan 5. No se ejecuta tal cual: antes, pasar la lista «Antes de ejecutar».
>
> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cerrar la subida en Angular 21.2: pendientes de la fase 5 resueltos, Docker y scripts de `package.json` al día, prueba de humo del build de producción con prerender servido por el nginx de producción (con la API local) y la transición de caché probada, documentación con vuelta atrás, y la suite en verde dos veces seguidas.

**Architecture:** Como el plan 6 del backoffice (`amblema-backoffice/docs/superpowers/plans/2026-12-07-angular-21-phase-6.md`), sin service worker (el front no lo tiene) y con el prerender en la prueba de humo.

**Tech Stack:** Angular 21.2, Node 22 (o 24 si Fidel lo pide como en el backoffice), nginx (`docker-compose.yml` + `vhost-template.conf`).

**Spec:** `docs/superpowers/specs/2026-12-08-angular-21-upgrade-design.md` (fase 6 y «Docker, scripts y despliegue»).

## Antes de ejecutar

- [ ] Plan 5 cerrado (rama `angular21`).
- [ ] Preguntar a Fidel: ¿Node 24 al cerrar, como el backoffice? ¿Fase 6b de ESLint sin errores también en el front?
- [ ] Lista de pendientes y minors aplazados de los ledgers de los planes 2–5.
- [ ] Copiar Global Constraints, rulings y Review Focus.

## Tareas (esqueleto)

### Task 1: Pendientes de la fase 5
Lo que quedara aplazado (avisos de compilación, `tsconfig` `module: "preserve"`, tipos de Google Maps).

### Task 2: Dependencias con avisos de seguridad
`npm audit --omit=dev`: parches y menores sin cambio de API; el resto, anotado para Fidel (`xlsx`).

### Task 3: Scripts y ficheros sin uso
`build:prod` → `ng build --configuration production`; `prerender` con `@angular/ssr`; fuera scripts SSR/webpack que queden, `prod.Dockerfile` y `nginx-site.template.conf`. `docker-compose.dev.yml` con la imagen final.

### Task 4: Prueba de humo con el nginx de producción
Build de producción con prerender **con la API sustituida por la local** (copia del repo en el contenedor y `fileReplacements` apuntando a `environment.ts`; Playwright corta cualquier petición a `amblema.org`). Servido con `docker-compose.yml` + `vhost-template.conf` en local: las 8 rutas prerenderizadas sirven su HTML y la navegación SPA arranca desde una de ellas.

### Task 5: Transición de caché
Un navegador con el bundle de Angular 11 en caché recarga una ruta prerenderizada y otra que no lo está y queda en el bundle nuevo sin errores de carga de chunks. Si hace falta tocar el vhost (`Cache-Control: no-cache` para `index.html`), se propone antes.

### Task 6: Documentación
README (despliegue real: commit del `dist/browser` con el sí de Fidel; vuelta atrás: el commit anterior del `dist/browser`), `e2e-playwright/README.md`, `e2e-playwright/SETUP.md`, inventario y `handoff.md`.

### Task 7: Punto de control y build de producción
Suite dos veces seguidas; build de producción real **solo con el sí de Fidel** (apunta a la API real); retirar `dist/server` del repo en ese commit. Recordar a Fidel lo que queda fuera: Bootstrap 4 → 5 y retirar jQuery (los modales de Bootstrap 4 a `NgbModal`).

## Riesgos

- El build de producción real consulta la API de producción (`generate-sitemap.js`): nunca en local salvo el commit final autorizado.
- Romper la caché de usuarios con el bundle viejo (vhost con 30 días para js/css).
