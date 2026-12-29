# Registro de cambios visuales de la subida a Angular 21 (amblema-front)

Acumula, a lo largo de los planes 1 a 6, cada diferencia visible que aparece al actualizar
(captura que cambia, componente que se ve distinto, comportamiento de navegador que se
pierde). Cada plan lo presenta a Fidel en su punto de control. Una captura de la suite
`readonly` o `mutating` solo se regenera después de anotar aquí la entrada y con la decisión
tomada.

## Plantilla de entrada

```
### AAAA-MM-DD — <título corto>

- **Fecha:** AAAA-MM-DD
- **Fase:** <fase del diseño: 0, 1, 2, ...>
- **Pantalla:** <ruta o componente>
- **Captura antes / después:** `<ruta o nombre de la referencia>` (antes) → `<ruta o adjunto>` (después)
- **Causa:** <qué cambio de dependencia o de configuración lo provoca>
- **Decisión:** <aceptado por Fidel el AAAA-MM-DD / revertido / pendiente> y por qué
```

## Entradas

### 2026-12-08 — Pérdida del build ES5 y de los navegadores antiguos

- **Fecha:** 2026-12-08
- **Fase:** 0 (decisión de alcance del diseño; se hará efectiva en la subida a Angular 12-15)
- **Pantalla:** toda la web pública y el área PECA
- **Captura antes / después:** no aplica (no cambia ninguna captura de Chromium; deja de servirse
  el bundle `main-es5.*.js` a los navegadores que no soportan ES2015)
- **Causa:** Angular 11 genera dos bundles (ES5 y ES2015) y el navegador elige uno; las versiones
  siguientes retiran el ES5 y los navegadores sin soporte de ES2017+ (Internet Explorer 11,
  Safari y Chrome antiguos) dejan de estar soportados.
- **Decisión:** aceptado por Fidel el 2026-12-08.

### 2026-12-08 — Cierre de la fase 0: endurecimiento del oráculo (referencias nuevas y regeneradas)

- **Fecha:** 2026-12-08
- **Fase:** 0 (cierre)
- **Pantalla:** HTML prerenderizado de las 8 rutas públicas; héroe de la home
- **Captura antes / después:**
  - Regeneradas a propósito (8): `e2e-playwright/tests/prerender.spec.ts-snapshots/{home,nosotros,padrinos,coordinadores,escuelas,escuelas-detail,blog,blog-post}-linux.json`. Antes: sin `robots` ni `lang`; después: las mismas dos líneas añadidas en cada una (`"lang": "es"` y `"robots": "index, follow"`), sin ningún otro cambio.
  - Nueva (no es una regeneración): `e2e-playwright/tests/web.spec.ts-snapshots/home-cover-first-slide-linux.png` (héroe de la home, primera diapositiva, sin máscara, reloj pausado).
  - Sin cambios al quitar la máscara de Syncfusion: `private-lapse.spec.ts-snapshots/schedule-linux.png` sigue igual (v19.4 no pinta banner).
  - Sin cambios con la espera de canvas estables: ninguna referencia de gráficas cambió.
- **Causa:** endurecimiento del oráculo antes del plan 2 (revisión final de las fases 0, 0a y 0b): el snapshot del prerender incorpora `meta[name=robots]` y `<html lang>` (antes una regresión a `noindex` en una ruta pública pasaba); se añade una captura del carrusel del héroe sin máscara; se quita la máscara de Syncfusion; la espera de gráficas deja de depender de Chart.js 2.
- **Decisión:** aceptado como cambio del oráculo, no de la aplicación (`src/` no cambia); registrado el 2026-12-08 al cerrar la fase 0.

### 2026-12-17 — Amblemario: aviso de proporción 4:3 y logo del padrino (merge de `master`)

- **Fecha:** 2026-12-17
- **Fase:** 1 (plan 2, tarea 1: integración de `master`, todavía en Angular 11)
- **Pantalla:** editor del amblemario del área PECA (reseña histórica, padrino, coordinador, docentes, lapsos 1 a 3) y su vista previa (color y escala de grises)
- **Captura antes / después:** `private-yearbook.spec.ts-snapshots/yearbook-*.png` y `yearbook-preview*.png` (antes) → las mismas regeneradas en `a66d6503`+ (después)
- **Causa:** código de `master`, no de la subida: 63ed9506 añade bajo cada campo de imagen el texto de la proporción 4:3 (`form-review.component.html:71`; las páginas del editor crecen 36 px) y 845a3fac alinea el logo del padrino con la cabecera de la portada (única zona distinta en la vista previa).
- **Decisión:** aceptado (cambio funcional ya en producción, ajeno a la subida); referencias regeneradas con doble verificación.

### 2026-12-17 — Oráculo `mutating` del anuario: fotos 4:3 en los fixtures

- **Fecha:** 2026-12-17
- **Fase:** 1 (plan 2, tarea 1: integración de `master`, todavía en Angular 11)
- **Pantalla:** editor del amblemario tras guardar, página aprobada y vista previa actualizada (suite `mutating`)
- **Captura antes / después:** `e2e-playwright/tests/mutating/yearbook.spec.ts-snapshots/{yearbook-pending,yearbook-approved-school,yearbook-approved-lapse1,yearbook-preview-updated}-linux.png` (antes) → las mismas regeneradas (después). También se regenera `yearbook-save-linux.json`: mismo payload en valor, solo se renumeran los `id` enmascarados y el placeholder de la imagen recién subida pasa de `<image>` a `<image-url>`.
- **Causa:** el código de `master` integrado en la tarea 1 (`63ed9506`) exige imágenes horizontales 4:3 en el amblemario. Los cuatro PNG sintéticos de `e2e-playwright/tests/mutating/files/` eran 480×320 (3:2), así que el front los rechazaba y las tres fotos nuevas desaparecían del payload (`diff` real de `mutating`). Se redimensionaron a 480×360 (4:3 exacto) para recuperar la cobertura de subida; el JSON regenerado es semánticamente idéntico al anterior.
- **Decisión:** aceptado por Fidel el 2026-12-17; se conservan las capturas regeneradas y se verifica dos veces antes del commit.

### 2026-12-17 — Agenda de la PECA: evento del seed en lugar de cuadrícula vacía

- **Fecha:** 2026-12-17
- **Fase:** 1 (plan 2, tarea 2, todavía en Angular 11)
- **Pantalla:** `/peca/agenda-page` de la PECA (vista mensual de diciembre de 2026)
- **Captura antes / después:** `e2e-playwright/tests/private-lapse.spec.ts-snapshots/schedule-linux.png` (antes: cuadrícula vacía) → la misma regenerada (después: evento «Reunión de padrinos QA» el día 10 a las 09:00).
- **Causa:** el seed del oráculo gana `--with-agenda`, que crea el evento por el endpoint real `POST /pecaprojects/schedule/<pecaId>`. Sin el flag la agenda estaba vacía y la captura no cubría el widget de Syncfusion con datos.
- **Nota:** el servicio del backend fuerza `EndTime = StartTime`, así que el evento es puntual a las 09:00; el intervalo 09:00–11:00 del plan no es alcanzable por ese endpoint (se anota como desviación del plan, sin escribir en la BD directamente).
- **Decisión:** aceptado como parte de la tarea 2; referencia regenerada con doble verificación.
- **Referencia de writes afectada:** `tests/mutating/yearbook.spec.ts-snapshots/yearbook-save-linux.json`
  cambia solo en el orden de las claves y en la numeración de los `<id:N>` enmascarados (0 diferencias
  semánticas). Es efecto reproducible del seed con `--with-agenda` sobre la serialización del PECA.

### 2026-12-18 — Task 3: galería del módulo, fechas de AmbLeMonedas y contadores del home

- **Fecha:** 2026-12-18
- **Fase:** 1 (plan 2, tarea 3, todavía en Angular 11)
- **Pantalla:** `/previous-steps/module-detail/:id` (galería con imagen local y vídeo de YouTube),
  `/peca/lapso/1/amblemoneda-page` (dos datepickers) y la home pública (contadores)
- **Captura antes / después:**
  - Nueva `e2e-playwright/tests/e-learning.spec.ts-snapshots/module-detail-linux.png`: antes no existía
    cobertura del detalle del módulo ni datos de slider en el seed; después muestra la galería con
    `/assets/images/olimpiadas.webp` y el iframe de `QAvideo0001` (host abortado, `src` fijado).
  - Nuevas `e2e-playwright/tests/mutating/dates.spec.ts-snapshots/dates-{meeting,elaboration}-linux.png`
    y sus `.json`: dos PUT a `/pecaprojects/amblecoins/<peca>/1` con `meetingDate` y
    `elaborationDate` fijos en 2027 (el reloj de la prueba está en 2026-12-01).
  - `home indicators` no añade captura: comprueba los cinco contadores contra
    `GET webcontent?page=homePage`, sin números hardcodeados.
- **Causa:** el seed gana un slider de dos elementos en «Método AmbLeMa» detrás de
  `--with-webcontent` para cubrir el carrusel y `EmbedVideoService` que sustituirá la tarea 7;
  los datepickers y los contadores quedan fijados antes de sustituir sus librerías. El add del slider
  reordena la serialización del PECA en el payload del anuario: `yearbook-save-linux.json` vuelve a
  regenerarse con 0 diferencias semánticas (solo orden de claves y renumeración de `<id:N>`), de forma
  reproducible y con doble verificación posterior.
- **Decisión:** aceptado como cambio del oráculo, no de la aplicación (`src/` no cambia); registrado
  al cerrar la tarea 3.

### 2026-12-20 — Task 6: migración a `ng2-charts` 3.1.2 y `chart.js` 3.9.1

- **Fecha:** 2026-12-20
- **Fase:** 2 (plan 2, tarea 6, en Angular 12.2)
- **Pantallas:** todas las vistas con gráficas Chart.js (`home` desktop/móvil, `school-detail`, `diagnostic-reading-chart`, `yearbook` lapsos 1–3 y `yearbook-preview` color/escala de grises; más `mutating` diagnóstico/anuario si aplica).
- **Captura antes / después:** 9 capturas `readonly` con gráficas (`home-desktop`, `home-mobile`, `school-detail`, `diagnostic-reading-chart`, `yearbook-lapse-1`, `yearbook-lapse-2`, `yearbook-lapse-3`, `yearbook-preview`, `yearbook-preview-grey`) regeneradas tras verificar visualmente los diffs.
- **Causa:** migración de `chart.js` 2.9.4 → 3.9.1 (`ng2-charts` 2.4.3 → 3.1.2, `chartjs-plugin-annotation` 0.5.7 → 1.4.0, `chartjs-plugin-datalabels` 1.0.0 → 2.2.0). Todas las series, barras, ejes, leyendas, etiquetas de datos y la línea punteada de anotación («Meta esperada») permanecen intactas; cambian únicamente el antialiasing/grosor de líneas de eje, el padding inferior de las barras por unos píxeles y el renderizado tipográfico propios del motor de Chart.js 3.
- **Nota de reloj:** al retirar `FREEZE_CHARTS_SCRIPT` (inerte en Chart.js 3), `web.spec.ts` y `private.ts` pasan de `page.clock.setFixedTime` (que congelaba `Date.now()` en `t = 0` e impedía avanzar el `Animator` de Chart.js 3) a `page.clock.install({ time: new Date(...) })`, fijando la misma fecha `2026-12-01` con reloj corriendo en tiempo real y validado por `waitForStableCanvases`.
- **Decisión:** aceptado como cambio legítimo de librería según la política de diffs del plan 2; referencias regeneradas con doble verificación posterior.

### 2026-12-20 — Task 7: sustitución de `ngx-owl-carousel` por `ngx-owl-carousel-o`

- **Fecha:** 2026-12-20
- **Fase:** 2 (plan 2, tarea 7, en Angular 12.2)
- **Pantallas:** `home` móvil, `about` (`/nosotros`), `sponsors` (`/padrinos`), `school-detail` (`/escuelas/:slug`) y HTML prerenderizado de `/`, `/nosotros` y `/escuelas/:slug`.
- **Captura antes / después:**
  - Regeneradas (3 PNG): `web.spec.ts-snapshots/{about,school-detail,home-mobile}-linux.png`.
    - `about` (373 px) y `home-mobile` (108 px): ligero desplazamiento (~2 px) en las flechas de navegación (`<div class="owl-prev/next">` de `ngx-owl-carousel-o` frente a `<button>` de `owl.carousel`).
    - `school-detail`: misma altura total (`5609px`); la imagen única de «Taller inicial» queda centrada ~15 px más arriba en el stage de `ngx-owl-carousel-o`.
    - `sponsors`: sin cambios (0 px de diff tras ajustar el breakpoint a `1024` y `width: 100%` en `.inner-wrap`).
  - Regeneradas (3 JSON de prerender): `prerender.spec.ts-snapshots/{home,nosotros,escuelas-detail}-linux.json`. Sin pérdida de contenido SEO: todos los textos previos se conservan y aparecen además los slides clonados por `ngx-owl-carousel-o` con `loop: true` durante SSR (mismo comportamiento que ya tenía «Testimonio de los Fundadores»).
  - Nuevas (2 PNG): `web.spec.ts-snapshots/{about-carousel-next,school-detail-carousel-next}-linux.png` (pruebas nuevas de navegación con `.owl-next`).
- **Causa:** retirada definitiva de `ngx-owl-carousel` y `owl.carousel` (jQuery) en los 7 componentes, migrados a `ngx-owl-carousel-o` 6.0.3 (declarando `jquery@3.7.1` + `@types/jquery@3.5.34` para los modales de Bootstrap 4 y eliminando los 5 `import * as $ from 'jquery'` que interferían con `declare var $` y el prerender).
- **Decisión:** aceptado como cambio legítimo de librería según la política de diffs del plan 2; referencias regeneradas con doble verificación posterior.

### 2026-12-29 — Task 8: migración a `angular2-smart-table` 2.0.8

- **Fecha:** 2026-12-29
- **Fase:** 2 (plan 2, tarea 8, en Angular 12.2)
- **Pantallas:** tablas de `table-block` (`private-lapse`, `private-school-data`), `form-review` (`private-yearbook`), `form-table-previous-students` y flujo `mutating` del anuario.
- **Captura antes / después:**
  - **0 PNG regenerados** tras dos ajustes CSS para igualar exactamente a `ng2-smart-table`:
    - `form-review.component.scss`: `:host ::ng-deep angular2-smart-table > div { overflow-x: visible !important; }` (el wrapper `overflow-x: auto` del fork impedía el *margin collapsing* de `table`, agregando +15/+16 px por tabla).
    - `_angular2-smart-table.scss`: `.nb-theme-default angular2-smart-table angular2-smart-table-tags-list { display: none; }` (oculta los chips de columnas con `hide: true` que el fork renderiza en `yearbook-lapse1`).
  - **Regenerado (1 JSON):** `e2e-playwright/tests/mutating/yearbook.spec.ts-snapshots/yearbook-save-linux.json`. Comparado semánticamente (claves ordenadas y `<id:N>` normalizados): **0 diferencias reales**, únicamente orden de claves de serialización Python (`PYTHONHASHSEED`) tras recrear el contenedor `amblema_development_back` (mismo fenómeno documentado en tareas 2 y 3).
- **Causa:** migración de `ng2-smart-table` → `angular2-smart-table@2.0.8` y recreación del contenedor backend E2E.
- **Decisión:** aceptado (sin diffs visuales y 0 diffs semánticos en payloads).

### 2026-12-29 — Task 11: integración de `origin/master` (SEO, WOFF2, `<h1>` y `.result-icon`)

- **Fecha:** 2026-12-29
- **Fase:** 2 (plan 2, tarea 11: punto de control en Angular 12.2, merge `c5c03818`)
- **Pantallas:** HTML prerenderizado de 6 rutas públicas (`/`, `/nosotros`, `/padrinos`, `/coordinadores`, `/escuelas`, `/blog`), `blog` escritorio y `home` móvil.
- **Captura antes / después:**
  - Regenerados (6 JSON): `e2e-playwright/tests/prerender.spec.ts-snapshots/{home,nosotros,padrinos,coordinadores,escuelas,blog}-linux.json` (actualizaciones de `description`, `og:description`, `twitter:description` desde `web-pages-metadata.ts`, `<h1 class="sr-only">` en `home.json` y `<h1>Blog de AmbLeMa</h1>` + `<p>` en `blog.json`).
  - Regenerados (2 PNG):
    - `web.spec.ts-snapshots/blog-linux.png`: +134 px (`2412 → 2546`) por el nuevo `<h1>Blog de AmbLeMa</h1>` + `<p>` en `blog.component.html`.
    - `web.spec.ts-snapshots/home-mobile-linux.png`: 2373 px en la palabra «Ambiente» por el cambio `<h3>` → `<p class="pillar-title">` en `home.component.html`.
  - Regenerado (1 JSON de `mutating`): `e2e-playwright/tests/mutating/yearbook.spec.ts-snapshots/yearbook-save-linux.json` (`fe724a6b`, PR #182: preserva `activities[].description: null` al fusionar solicitudes pendientes, incluye `updatedAt` y `logic/math/readingDiagnosticAnalysis: ""` en lapsos 2–3, y omite `groupedSectionsContent` y `environmentalDiagnosticAnalysis` vacíos).
- **Causa:** 6 commits de `origin/master` (`2cea2832`, `a6c2d3b3`, `f70be8ef`, `f555e6a8`, `15a51bd4`, `fe724a6b`) integrados en el punto de control de fases 1 y 2. Además, se retiraron de `peca-vendor-styles.component.ts` los 11 CSS de Syncfusion/Quill ya incluidos globalmente en `angular.json` para evitar conflicto con Angular 12 / webpack 5.
- **Decisión:** aceptado (cambios funcionales/SEO ya en `master`, ajenos a la subida); referencias regeneradas con doble verificación posterior.

### 2026-12-29 — Plan 4, Tarea 2: sustitución de `@syncfusion/ej2-angular-schedule` por calendario propio

- **Fecha:** 2026-12-29
- **Fase:** 4 (plan 4, tarea 2, en Angular 15.2 / Node 18, antes de retirar `ngcc` en Angular 16)
- **Pantalla:** `/peca/agenda-page` (agenda de actividades de la PECA, vista mensual de diciembre de 2026)
- **Captura antes / después:** `e2e-playwright/tests/private-lapse.spec.ts-snapshots/schedule-linux.png` (antes: `<ejs-schedule>` de Syncfusion `19.4.55`, 1366×975 px) → la misma regenerada (después: `ScheduleBlockComponent` propio de solo lectura con la misma paleta `#00809a`/`#00353a`, cabecera `< > Diciembre 2026` + `HOY | MES | LISTADO`, cuadrícula mensual de 7 columnas con badge del día actual y chip `9:00 Reunión de padrinos QA`, 1366×1005 px). El resto de las 70 pruebas `readonly` no tuvieron ningún diff tras retirar los 9 CSS globales de Syncfusion (`styles.css` bajó de 1,91 MB a 195,9 kB y el chunk de PECA de 8,33 MB a 6,19 MB).
- **Causa:** `@syncfusion/ej2-angular-schedule@19.4.55` es View Engine (`ngcc`) y bloquea Angular 16; desde v20+ muestra banner de licencia si no se registra clave comercial/Community. Se sustituyó por un componente propio liviano de solo lectura (`Mes` + `Listado` + detalle de evento) y se retiraron `@syncfusion/ej2-angular-schedule`, `cldr-data` y los 9 CSS de `@syncfusion/*` de `angular.json`.
- **Decisión:** aceptado por el Ing. Fidel el 2026-12-29 (Opción B); referencia regenerada con doble verificación posterior (`verify:dist` × 2).

### 2026-12-29 — Plan 5, Tarea 4: migración a `chart.js` 4.6.4, `ng2-charts` 7.0.0 y `chartjs-plugin-annotation` 3.1.0

- **Fecha:** 2026-12-29
- **Fase:** 5 (plan 5, tarea 4, en Angular 18.2 / Node 22)
- **Pantallas:** gráficas públicas de barras con anotación «Valor esperado» en `home` (escritorio y móvil) y `school-detail` (`/escuelas/:slug`). Todas las gráficas del área PECA (`diagnostic-reading-chart`, `yearbook`, `yearbook-preview` y PDF) pasaron con 0 diffs.
- **Captura antes / después:** 3 PNG regenerados (`web.spec.ts-snapshots/{home-desktop,home-mobile,school-detail}-linux.png`). Revisados visualmente lado a lado: barras, colores, leyendas, línea punteada y texto «Valor esperado» y «Año Escolar 2026 - 2027» idénticos; cambia únicamente 1–2 px la posición vertical del eje inferior y de la línea/etiqueta de anotación por el motor de trazado de `chart.js@4.6.4` + `chartjs-plugin-annotation@3.1.0` (`label.enabled` → `label.display`).
- **Causa:** subida `chart.js` `3.9.1 → 4.6.4`, `ng2-charts` `6.0.1 → 7.0.0` y `chartjs-plugin-annotation` `1.4.0 → 3.1.0`.
- **Decisión:** aceptado como cambio legítimo de librería según la política de diffs del plan 5 (mismo fenómeno aceptado en `amblema-backoffice` `3f8e7a4c`); referencias regeneradas con doble verificación posterior (`verify:dist` × 2).

### 2026-12-29 — Plan 5, Tarea 7: clon extra de `ngx-owl-carousel-o` 20.0.1 en el prerender de `/` y `/nosotros`

- **Fecha:** 2026-12-29
- **Fase:** 5 (plan 5, tarea 7, en Angular 20.3 / Node 22)
- **Pantallas:** HTML prerenderizado de `/` y `/nosotros` (`<web-cover>` con `slides.length > 1`, `loop: true, lazyLoad: true`). 0 diffs visuales en las 71 capturas/pruebas restantes.
- **Captura antes / después:** 2 JSON de prerender regenerados (`prerender.spec.ts-snapshots/{home,nosotros}-linux.json`). Sin pérdida de contenido SEO: `title`, `lang`, `meta`, `canonical` y todo el contenido textual permanecen idénticos; únicamente `ngx-owl-carousel-o@20.0.1` (migrado a signals) renderiza también el segundo clon del primer slide en `<web-cover>` (`Escuelas que crecen juntas` y `Quiénes somos` pasan de 2 a 3 repeticiones en el stage clonado).
- **Causa:** subida `ngx-owl-carousel-o` `19.0.2 → 20.0.1` (mismo comportamiento ya documentado en Fase 2, Tarea 7). Además se sustituyó `<noscript><style>.page-loader { display: none !important; }</style></noscript>` en `src/index.html` por `<script>document.documentElement.classList.add('js');</script>` + `<style>html:not(.js) .page-loader { display: none !important; }</style>` porque el Domino parcheado de `@angular/platform-server@20.3.36` escapa el contenido textual dentro de `<noscript>` a `&lt;style&gt;...&lt;/style&gt;`.
- **Decisión:** aceptado como cambio legítimo de librería sin pérdida SEO; referencias regeneradas con doble verificación posterior (`verify:dist` × 2).

### 2026-12-29 — Plan 5, Tarea 8: Angular 21.2, `ngx-owl-carousel-o` 21.0.3 y `@fortawesome/angular-fontawesome` 4.0.0

- **Fecha:** 2026-12-29
- **Fase:** 5 (plan 5, tarea 8, en Angular 21.2 / Node 22)
- **Pantallas:** carruseles públicos (`home` escritorio y móvil, `about` y `about-carousel-next`, `sponsors`, `school-detail` y `school-detail-carousel-next`) y HTML prerenderizado de `/`, `/nosotros`, `/coordinadores` y `/blog/post/:id`.
- **Captura antes / después:**
  - **0 diffs en Font Awesome 7** en todas las capturas visuales (`e-learning`, `previous-steps`, `blog`, `post-quill2`, footer) tras añadir `:root { --fa-width: auto; }` en `src/styles.scss` para conservar el ancho natural de FA 6 frente al nuevo default `1.25em` de `@fortawesome/fontawesome-svg-core@7.3.1`.
  - Regenerados (7 PNG): `web.spec.ts-snapshots/{home-desktop,home-mobile,about,about-carousel-next,sponsors,school-detail,school-detail-carousel-next}-linux.png`. Revisados visualmente lado a lado:
    - `about`, `about-carousel-next` y pilares de `home-mobile`: desplazamiento de ~2 px en las flechas `< >` al cambiar `ngx-owl-carousel-o@21.0.3` de `<div class="owl-prev/next">` (en `.owl-nav`) a `<button class="owl-prev/next">` (hijos directos de `.owl-carousel-inner`, con los 9 SCSS del proyecto adaptados al nuevo DOM).
    - `sponsors`: los 2 botones circulares azules de testimonios se centran ~10 px más arriba respecto a la tarjeta blanca porque `.owl-carousel-inner` envuelve únicamente el stage (sin `.owl-dots` debajo).
    - `home-desktop` (`89 px`), `home-mobile` (sección Fundadores) y `school-detail` (`5619 → 5609 px`): `ngx-owl-carousel-o@21.0.3` añade `@if(slides.toArray().length && !navData()?.disabled)` y ya no monta flechas redundantes cuando todos los slides caben en pantalla (`2 <= 3` en Fundadores escritorio, `2 <= 2` en Fundadores móvil, `3 <= 3` en Actividades especiales escritorio).
    - `school-detail-carousel-next`: la prueba `school detail carousel navigation` usa viewport `700×500` (`items: 1 < 3`, breakpoint landscape `< 768px`) para seguir ejercitando el click real en `.owl-next` sobre `activities-index-carousel` con los 3 slides del seed QA.
  - Regenerados (4 JSON de prerender): `prerender.spec.ts-snapshots/{home,nosotros,coordinadores,blog-post}-linux.json`. Sin pérdida de contenido SEO (`title`, `lang`, `meta`, `canonical` y texto de página intactos): en `home`, `nosotros` y `coordinadores` desaparece el texto residual `prevnext` de los carruseles con `nav: false` (ahora omitido en DOM por `ngx-owl-carousel-o@21.0.3`); en `blog-post`, `@fortawesome/angular-fontawesome@4.0.0` conserva `title="Compartir en Facebook"` y `title="Compartir en X"` como atributo HTML en `<fa-icon>` sin duplicarlos como `<svg><title>` en `textContent`.
- **Causa:** subida a Angular `21.2.28`, `ngx-owl-carousel-o` `20.0.1 → 21.0.3` y `@fortawesome/angular-fontawesome` `2.0.1 → 4.0.0` (`@fortawesome/fontawesome-svg-core@7.3.1`).
- **Decisión:** aceptado como cambio legítimo de librerías sin pérdida SEO ni de funcionalidad (`verify:mutating:dist` 31/31 con 0 diffs de payload); referencias regeneradas con doble verificación posterior (`verify:dist` × 2).
