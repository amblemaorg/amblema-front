# Actualización a Angular 21 — Fase 4: Angular 15 → 17, fin de `ngcc`, builder `application` y prerender con `@angular/ssr` (amblema-front)

> **BORRADOR (esqueleto).** Se completa al cerrar el plan 3. No se ejecuta tal cual: antes, pasar la lista «Antes de ejecutar».
>
> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar `amblema-front` en Angular 17.3 con Node 18, sin ninguna librería View Engine, con el builder `application` (esbuild) y el prerender estático con `@angular/ssr` en lugar de `@nguniversal` + `server.ts` + webpack, con `readonly` (prerender incluido) y `mutating` en verde en la 17.

**Architecture:** Igual que el plan 4 del backoffice (`amblema-backoffice/docs/superpowers/plans/2026-12-06-angular-21-phase-4.md`) para Node, el salto a 16 y 17 y el builder; añade la tarea del prerender, que el backoffice no tenía y es el mayor riesgo de todo el proyecto (contenido SEO).

**Tech Stack:** Angular 15.2 → 17.3, Node 16 → 18.20.8, `@angular/ssr` 17, Playwright 1.52.

**Spec:** `docs/superpowers/specs/2026-12-08-angular-21-upgrade-design.md` (fase 4 y sección «Prerender»).

## Antes de ejecutar

- [ ] Plan 3 cerrado (rama `angular15`, suite verde dos veces).
- [ ] Rehacer la tabla con `npm view` y `minVersion`.
- [ ] Decidir `prerender.routesFile` (con `prerender-routes.txt`) frente a `getPrerenderParams` (lo deja abierto el diseño). Recomendación previa: `routesFile`, porque la lista ya existe y la genera `scripts/generate-sitemap.js`.
- [ ] Inventario de código que toca `window`, `document`, `localStorage` o jQuery fuera de `isPlatformBrowser` (lo cubrían `domino` y `localstorage-polyfill`): un agente puede hacerlo antes.
- [ ] Copiar Global Constraints, escribir rulings y Review Focus.

## Versiones previstas (borrador)

| Paquete | 15 (plan 3) | 16 | 17 |
|---|---|---|---|
| `@angular/*` | 15.2.10 | 16.2.12 | 17.3.12 |
| `@nebular/*` | 11.0.1 | 12.0.0 | 13.0.0 |
| `angular2-smart-table` | 2.10.1 | 3.8.0 (sin `ng2-completer` ni multiselect) | 3.8.0 |
| `ngx-owl-carousel-o` | 15.0.2 | 16.0.1 | 17.0.1 |
| `ngx-quill` (Quill 1) | 21.0.2 | 23.0.3 | 24.0.5 |
| `@ng-select/ng-select` | 10.0.4 | 11.2.0 | 12.0.7 |
| `@ngxs/*` | 3.8.2 | 3.8.2 | 3.8.2 (peer `<18`) |
| `ng2-charts` / `chart.js` | 3.1.2 / 3.9.1 | igual | igual (chart.js 4 en la fase 5) |
| `@nguniversal/*` | 15 | 16 | → `@angular/ssr` 17 |
| `typescript` | 4.8.4 | 5.1.6 | 5.4.5 |
| `zone.js` | 0.11 | 0.13.3 | 0.14.10 |
| Node (imagen) | 16.20.2 | 18.20.8 (en la 15, antes del salto) | 18.20.8 |

## Tareas (esqueleto)

### Task 1: Node 18 (en Angular 15)
Etiquetar la imagen de Node 16 (`amblema-front-node16`); `node:18.20.8-bookworm`; recrear el contenedor.

### Task 2: Angular 15.2 → 16.2, `angular2-smart-table` 3 y fuera `ngcc`
Lecciones del backoffice: `valuePrepareFunction(value, cell)` recibe la celda (fila con `cell.getRow().getData()`), `onComponentInitFunction` → `componentInitFunction`, desaparece `ViewCell`; los `ServerDataSource` propios recorren `filterConf`; guards de clase deprecados (la migración los cambia). Quitar el `postinstall` de `ngcc`.

### Task 3: Angular 16.2 → 17.3
Nebular 13 (peer `^17.1`). `@nguniversal` 16 sigue en este salto si el builder clásico se mantiene hasta la tarea 4.

### Task 4: Builder `application` y prerender con `@angular/ssr`
`ng update @angular/cli --name use-application-builder` o configuración a mano: `outputMode: "static"`, `prerender.routesFile`, `server` con `main.server.ts`; se borran `server.ts`, `webpack.server.config.js`, `universal-webpack.server.config.js`, `tsconfig.server.json`, `@nguniversal/*`, `@angular-builders/custom-webpack`, `domino`, `localstorage-polyfill`, `sessionstorage`, `express`, `webpack-node-externals`, `ts-loader`, `webpack-cli` y los scripts SSR mixtos. `TransferHttpCacheModule` → `provideClientHydration(withHttpTransferCache())` o equivalente sin hidratación (decidir; la hidratación cambia el comportamiento del arranque y no es objetivo). Salida `dist/browser/<ruta>/index.html`: revisar `vhost-template.conf` (cambios se proponen antes). Adaptar `build-dist.sh` (ya admite `<out>/browser`) y `build-prerender.sh`.
**Puerta:** `prerender.spec.ts` sin pérdida de contenido en las 8 rutas; cualquier pérdida SEO, parar y consultar a Fidel.

### Task 5: Punto de control de la fase 4
Suite completa dos veces con prerender; ramas `angular16`, `angular17`; registro visual a Fidel.

## Riesgos

- El prerender nuevo puede dejar de ejecutar código que hoy depende de `domino` (jQuery, `window`), o ejecutarlo y fallar: comparar HTML ruta a ruta con `prerender.spec.ts`, no solo que compile.
- `index.original.html` desaparece y aparecen `index.csr.html` y `prerendered-routes.json`: el vhost hace `try_files` sobre `index.html`; comprobar las rutas no prerenderizadas.
- esbuild es más estricto con CommonJS y con `require` en tiempo de ejecución (`xlsx`, `pdfmake`, `html2pdf` local, `cldr-data`): revisar los avisos.
- RAM: el prerender nuevo con 7,8 GB; vigilar `NODE_OPTIONS` y el número de procesos.

## Trabajo que se puede adelantar en paralelo

- Inventario de accesos a APIs del navegador fuera de `isPlatformBrowser` (lectura de `src/`).
- Prototipo del `angular.json` con builder `application` en una rama de usar y tirar, sin ejecutar la suite.
