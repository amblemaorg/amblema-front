# handoff — amblema-front

Foto del estado a 2026-12-20: plan 2 en ejecución (nativo, pausado); tareas 1, 2, 3, 4, 5, 6, 7 y 9 (adelantada) cerradas en **Angular 12.2.17 + Nebular 8.0.0 + Ivy + Chart.js 3.9.1 + NgbDatepicker + ngx-owl-carousel-o 6.0.3**; **tarea 8 (`angular2-smart-table` 2.0.8) en progreso (WIP guardado, pendiente de reconstruir y verificar)**. Estado detallado y versionado: `docs/superpowers/plans/2026-12-17-angular-21-phase-1-2-status.md`.

## Estado de la rama
- Rama `actualizacion-stack`, **en `origin` y sincronizada** (`1a058fbb`, 0/0 con
  `origin/actualizacion-stack` a 2026-12-17; subida con autorización de Fidel).
  Base `0657c76b` (plan de las fases 0, 0a y 0b), sobre `master` de `f095cafc`.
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
- [ ] **Siguiente paso concreto: completar y verificar la tarea 8 del plan 2 (`ng2-smart-table` → `angular2-smart-table` 2.0.8).**
  El código y el tema `_angular2-smart-table.scss` están guardados en commit WIP; falta:
  1. Levantar backend E2E y `amblema-front-dev-qa`, correr `npm ci` y reiniciar el contenedor.
  2. Reconstruir `build:dist` y `build:prerender` (el último `.dist` quedó interrumpido con archivos en 0 bytes).
  3. Validar con `E2E_WORKERS=8 npm run verify:dist` (tras el último ajuste de `_angular2-smart-table.scss` sobre los 17 fallos previos en tablas) y `npm run verify:mutating:dist`.
  Después quedan pendientes únicamente las tareas 10 (vídeo, compartir y contadores propios; nota: `social-sharing.component.ts` sí usa `shareButton` de `@ngx-share/core` para Facebook/X) y 11 (punto de control de fases 1 y 2, rama `angular12`). La tarea 9 (`ng2-datepicker` → `NgbDatepicker`) ya quedó completada y verificada en la tarea 4.
  Estado versionado: `docs/superpowers/plans/2026-12-17-angular-21-phase-1-2-status.md`.
- [x] Host actual: 16 cores / 62 GiB RAM. `docker-compose.dev.yml` y `build-prerender.sh` usan
  `NG_BUILD_MAX_WORKERS=8` y `NODE_OPTIONS=--max-old-space-size=8192`; `angular.json` (`prerender:e2e`)
  usa `numProcesses: 5`; correr `readonly` con `E2E_WORKERS=8 npm run verify:dist` (~73 s).
- [x] Rama `actualizacion-stack`: commits locales por delante de `origin`, **sin push**. El backend
  E2E (worktree `amblema---backend-e2e`) tiene 2 commits locales (`224c0db`, `3104ae0`), también sin push.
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
