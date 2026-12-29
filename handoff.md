# handoff — amblema-front

Foto del estado a 2026-12-29: **plan 5 (fase 5) CERRADO** (rama local `angular21`): **Angular 21.2.28 + builder `application` (esbuild) + `@angular/ssr@21.2.34` + `@angular/cdk@21.0.6` + Nebular 17.0.0 + `@ngxs/{store,storage-plugin}@21.0.0` + `ngx-quill@30.1.3` / `quill@2.0.3` + `ng2-charts@10.0.0` / `chart.js@4.6.4` / `chartjs-plugin-annotation@3.1.0` + `angular2-smart-table@4.2.0` / `lodash-es@4.18.1` + `ng-recaptcha-2@21.0.1` + `@ng-bootstrap/ng-bootstrap@20.0.0` + `@ng-select/ng-select@21.8.2` + `ngx-owl-carousel-o@21.0.3` + `@fortawesome/angular-fontawesome@4.0.0` / `fontawesome-svg-core@7.3.1` + `ngx-toastr@20.0.5` + `rxjs@7.8.2` + `@angular-eslint/*@21.4.0` (1489 problemas: 1469 errores, 20 warnings, salto esperado por `prefer-standalone` y `prefer-inject`) + Node `22.23.4-bookworm` (npm `10.9.9`) + Dart Sass (`sass@1.69.7`)**. Punto de control final (caché limpio): `build:dist` `43.7 s` (`23M`), `build:prerender` `54.5 s` (`51M`, 8 rutas), `verify:dist` **71/71 × 2** (`147 s`, `137 s`, 10/10 prerender SEO sin pérdida) y `verify:mutating:dist` **31/31 × 2** (`485 s`, `477 s`, incluida `quill-editor.spec.ts` y **0 diffs de payload**); `dist/` intacto. Estado detallado: `docs/superpowers/plans/2026-12-17-angular-21-phase-5-status.md`. Ramas locales de control: `angular12` (`07e1e714`), `angular13` (`3bb73d63`), `angular14` (`c0682b67`), `angular15` (`9ae6273d`), `angular16` (`e22d34ee`), `angular17` (`44fd43c2`), `angular18` (`8ba6e595`), `angular19` (`ef7eddff`), `angular20` (`06bb0bc9`) y `angular21`.

## Estado de la rama
- Rama `actualizacion-stack`, **con commits locales pendientes de push a `origin`** (Planes 3, 4 y 5 completos; el push del 2026-12-29 falló por
  `ssh: connect to host github.com port 22: Connection timed out`).
  Ramas locales `angular12` (`07e1e714`), `angular13` (`3bb73d63`), `angular14` (`c0682b67`), `angular15` (`9ae6273d`), `angular16` (`e22d34ee`), `angular17` (`44fd43c2`), `angular18` (`8ba6e595`), `angular19` (`ef7eddff`), `angular20` (`06bb0bc9`) y `angular21`, también pendientes de push a `origin`.
  Base `0657c76b` (plan de las fases 0, 0a y 0b), con `origin/master` integrado hasta `fe724a6b` (`c5c03818`).
- El backend (`~/Projects/ROIBACK/amblema---backend`, rama `actualizacion-stack`) sí se subió a
  GitHub el 2026-12-08.
- Árbol de trabajo limpio salvo lo de este cierre; sin stash.
- `src/` no cambia de comportamiento en este plan; `dist/` intacto (versionado y desplegado).

## Qué entregaron las fases 0, 0a y 0b
- **Fase 0:** contenedor de desarrollo en Node 14 (`amblema-front-dev-qa`, `ng serve` en `:2007`);
  integradas `origin/ajustes-banner` y `origin/feat/coevaluacion-docente`; sembrado del backend con
  contenido web y anuario aprobado (`seed_qa.py --with-webcontent --with-yearbook`, `--approve-yearbook`).
- **Fase 0a (limpieza):** retirados GitLab CI/CD, configuración staging, ficheros sueltos,
  dependencias sin uso, Protractor y 43 specs de Karma. Inventario de dependencias en
  `docs/superpowers/specs/2026-12-08-angular-21-dependency-inventory.md`.
- **Fase 0b (oráculo):** suite Playwright en `e2e-playwright/` (ver su README):
  `readonly` (capturas de la web, HTML prerenderizado, área PECA, estructura de PDF) y `mutating`
  (datos de la escuela, diagnósticos, olimpíadas y anuario de punta a punta). Verificación final
  (2026-12-08): `verify:dist` 66 pruebas en verde dos veces (unos 6 min) y `verify:mutating`
  28 en verde dos veces (unos 16 min); duraciones en el README.
- Registro de cambios visuales iniciado:
  `docs/superpowers/specs/2026-12-08-angular-21-visual-changes.md` (primera entrada: pérdida del
  build ES5, aceptada el 2026-12-08).

## Hallazgos y defectos previos fijados (no se corrigen: se anotan)
Detalle en `e2e-playwright/README.md`, secciones «Defectos previos fijados» y «Notas de entorno».
- Olimpíada de matemática: quitar envía PATCH y el backend responde 405; inscribir envía un segundo
  POST vacío.
- Anuario: PATCH con doble barra, POST completo en cada guardado, estado «Pendiente» tras guardar,
  `[object Object]` en la vista previa y página vacía final en el PDF.
- `GET /webcontent` da 500 con la BD vacía; «Taller inicial» sale dos veces (por comprobar);
  Estudiantes pierde grado y sección tras alta, edición o importación.
- Hueco: `matricula-escolar-anterior` se queda en «Cargando...» (falta año escolar anterior);
  sin cobertura de `evaluacion-ambiente/:token`, `historical/...`, `pdf-template` fuera del anuario,
  envíos de formularios públicos ni flujos con correo.
- Entorno: 4 carpetas huérfanas (PDF de root) en `resources/files/school_years` del backend; Fidel decide.
- Gráficas: `settle()` espera a canvas estables (cualquier librería); `FREEZE_CHARTS_SCRIPT` es solo
  un acelerador de Chart.js 2. El PDF del
  anuario es raster: recomendable una comparación de píxeles antes de cambiar de librería de PDF.

## Próxima sesión
- [ ] **Siguiente paso concreto: redactar y ejecutar Plan 6 (Fase 6 — cierre, despliegue y limpieza)** — `prod.Dockerfile` (Node 22), `vhost-template.conf` (decisión sobre `/index.original.html` con el builder `application`), smoke test contra Nginx, transición de caché, migración/retiro de Karma y los 2 specs restantes (`form-wizard.component.spec.ts`, `blog-archive.component.spec.ts`), limpieza de scripts/bundles heredados en `src/`, revisión de `xlsx`, y build final de producción (`dist/`).
  - Estado de fase 5 cerrada: `docs/superpowers/plans/2026-12-17-angular-21-phase-5-status.md`.
  - Hallazgo sobre `vhost-template.conf` (sin tocar, requiere decisión del Ing. Fidel): con el builder `application` (`ssr: false`, `prerender.routesFile`), Angular escribe `dist/browser/<ruta>/index.html`, `dist/browser/index.html` (home prerenderizado) y `dist/prerendered-routes.json`, pero **ya no genera `index.original.html` ni `index.csr.html`**. `try_files $uri $uri/index.html /index.original.html /index.html;` sigue funcionando (las rutas SPA no prerenderizadas caen a `/index.html`, que arranca Angular normalmente), pero conviene decidir en el plan 6 si limpiar `/index.original.html` de `vhost-template.conf` o emitir un shell CSR dedicado.
- [x] Host actual: 16 cores / 62 GiB RAM. `docker-compose.dev.yml` (`node:22.23.4-bookworm`) y `build-prerender.sh` usan
  `NG_BUILD_MAX_WORKERS=12` y `NODE_OPTIONS=--max-old-space-size=12288`; correr `readonly` con `E2E_WORKERS=4 npm run verify:dist` (~140 s, sin presión CPU en capturas largas). En shell no interactivo usar `PATH="/home/fidel/.nvm/versions/node/v22.23.4/bin:$PATH"` para Playwright (`pdfjs-dist` exige Node 22+).
- [ ] Ramas `actualizacion-stack`, `angular12` (`07e1e714`), `angular13` (`3bb73d63`), `angular14` (`c0682b67`), `angular15` (`9ae6273d`), `angular16` (`e22d34ee`), `angular17` (`44fd43c2`), `angular18` (`8ba6e595`), `angular19` (`ef7eddff`), `angular20` (`06bb0bc9`) y `angular21`: locales, **pendientes de push a `origin`**.
  El backend E2E (worktree `amblema---backend-e2e`) conserva 2 commits locales (`224c0db`,
  `3104ae0`) sin push.
- [ ] Para verificar en otra máquina o con otro agente: `e2e-playwright/SETUP.md`. Un entorno admite
  una sola suite a la vez.
- [ ] Recursos: con bookcore levantado, el `build:dist` en frío llevó el contenedor a 4,3 GB; mejor
  sin bookcore durante los builds.
- [ ] Mantener `npm run verify:dist` y `npm run verify:mutating` en verde en cada salto; regenerar
  referencias solo con la entrada anotada en el registro de cambios visuales.
- [ ] **Notas para el plan 2** (cierre de fase 0, endurecimiento del oráculo):
  - Tras cada cambio del lockfile: `docker exec amblema-front-dev-qa npm ci` y
    `docker restart amblema-front-dev-qa` (el `ng serve` en marcha se queda con errores viejos).
    Después `npm run build:dist` y `npm run build:prerender`: el `.build-stamp` hace fallar
    `verify:dist` si no se reconstruyó.
  - Quitar los scripts mixtos `build:ssr`, `build:client-and-server-bundles` y
    `build:client-and-server-all-bundles` de `package.json` en el plan 6 como muy tarde (mezclan un
    build por defecto con `server:production`; `npm run build` escribe un build de desarrollo en el
    `dist/browser` versionado).
  - Roturas ruidosas **esperadas** en el plan 2 que NO se arreglan regenerando referencias: (1) Angular 12
    pasa el `build` a `production` por defecto (`build-dist.sh` ya fuerza `--configuration=e2e`; si
    aun así falla la guarda de `amblema.org/api`, es un fallo real de configuración); (2) la
    animación de chart.js 3 (la espera de canvas estables de `settle()` es la puerta; si no
    se estabiliza, es un fallo); (3) el banner de licencia de Syncfusion (la captura de la agenda ya no
    lleva máscara: la decisión es registrar la clave, no enmascarar); (4) los breakpoints del sidebar de
    Nebular; (5) el marcado de `ngx-owl-carousel-o` (la captura `home-cover-first-slide` del héroe va
    sin máscara). Cada una se decide con Fidel y se anota en el registro de cambios visuales.
  - **Antes de la primera subida de Syncfusion:** sembrar al menos un evento de la agenda en
    diciembre de 2026 detrás de un flag nuevo de `seed_qa.py` (`--reset` sin opciones no puede
    cambiar), porque hoy `schedule.png` fija solo la cuadrícula vacía del mes.
- [ ] Antes de arrancar: backend con `docker-compose.e2e.yml` y contenedor `amblema-front-dev-qa`
  levantados; el contenedor del backoffice, apagado (RAM de 7,8 GB).
