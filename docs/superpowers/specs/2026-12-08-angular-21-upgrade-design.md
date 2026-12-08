# Diseño: actualización de amblema-front de Angular 11 a Angular 21

## Intención

La web pública y el área de coordinadores (pasos previos y PECA) de `amblema-front` siguen
en Angular 11.0, TypeScript 4.0 y Node 12 (`prod.Dockerfile`), con `node-sass`, TSLint,
Protractor y varias librerías abandonadas que compilan con View Engine (`ngcc`). El
backoffice ya está en Angular 21.2 (rama `actualizacion-stack` de `amblema-backoffice`,
cerrada el 2026-12-07). El objetivo es dejar el front en el mismo stack, mantenido y
alineado con el backoffice, para poder mantener los dos con normalidad.

No es una reescritura: la web y el área privada tienen que verse y comportarse igual que hoy,
el HTML prerenderizado tiene que conservar su contenido SEO y no cambia el contrato con el
backend.

## Objetivos

- Angular 21.2 (CLI, core, CDK) con TypeScript 5.9, RxJS 7.8 y zone.js 0.15, las mismas
  versiones que el backoffice.
- Librerías mantenidas y compatibles con Angular 21, alineadas con el backoffice cuando la
  librería es la misma (Nebular 17, NGXS 21, `@ng-select/ng-select`, `ngx-quill`/Quill 2,
  `ng2-charts` + `chart.js` 4, `angular2-smart-table`).
- Prerender con `@angular/ssr` y el builder `application` (esbuild), en lugar de
  `@nguniversal` 8/9, `@angular-builders/custom-webpack`, `server.ts` y los webpack de
  servidor propios.
- Toolchain actual: sin `ngcc`, `sass` en lugar de `node-sass`, ESLint en lugar de TSLint,
  sin Protractor.
- Sin restos de GitLab CI/CD (no se usa).
- Una suite Playwright `readonly` que fije el aspecto y el HTML prerenderizado en Angular 11
  y se mantenga en verde en cada punto de control hasta Angular 21.
- Una suite `mutating` que fije los flujos de carga de PECA (estudiantes, docentes,
  secciones, diagnósticos, olimpiadas) y el amblemario de punta a punta. Ampliación de
  Fidel del 2026-12-08, que sustituye a su decisión anterior de solo `readonly`.

## No objetivos

- Modernizar el estilo del código (standalone, signals, control flow nuevo, `inject()`)
  salvo lo que aplique `ng update` sin cambiar el comportamiento.
- Corregir bugs de frontal conocidos. Si aparecen, se anotan y se dejan para otro trabajo.
- Cambiar el backend. Si un salto obliga a tocarlo, se para y se consulta. La única
  excepción prevista es ampliar `scripts/seed_qa.py` para el E2E (ver «Suite readonly»).
- Desplegar las versiones intermedias.

## Anti-objetivos (fracaso aunque compile)

- Que el HTML prerenderizado de una ruta pierda su `<title>`, sus meta SEO o su contenido
  (lo que indexa Google), aunque la captura en navegador salga bien.
- Que cambie el aspecto de una página más allá de la tolerancia de la suite sin revisión
  explícita. La tolerancia no se relaja para que pase.
- Que un build del E2E apunte a la API de producción (`https://amblema.org/api/`).
- Quedarse con una librería abandonada parcheada o con peer dependencies forzadas para que
  compile en Angular 21.

## Restricciones

- Rama única: `actualizacion-stack` en `amblema-front`; si hace falta ampliar el seed, en
  `actualizacion-stack` de `amblema---backend` (la misma rama del backoffice, ya existente).
- `ng update` sube una versión mayor cada vez.
- Las librerías View Engine dejan de funcionar cuando desaparece `ngcc` (Angular 16): hay
  que sustituirlas antes.
- El contenedor de desarrollo y el de build del E2E suben de Node a la vez que Angular
  (Node 12/14 → 16 → 18 → 22).
- Solo se despliega la versión final, y desplegar es hacer commit del `dist/browser` del
  build de producción con el sí de Fidel (ver «Despliegue»).
- Navegadores: Angular 21 elimina el build ES5 (hoy hay *differential loading*) y solo
  soporta navegadores recientes. Fidel acepta perder los navegadores antiguos
  (2026-12-08); no hay comprobación de soporte, solo una nota en el registro de cambios
  visuales.
- Máquina local con 7,8 GB de RAM: el prerender de producción ya usa
  `--max-old-space-size=8192` y 5 procesos; el E2E y el prerender no se lanzan a la vez.

## Cómo funciona hoy (lo que la actualización toca)

- **Despliegue (confirmado por Fidel, 2026-12-08):** igual que el backoffice. En el servidor,
  `docker-compose.yml` levanta `devbinaural/nginx-angular:latest`, que monta el repo y sirve
  `/home/amblema/dist/browser` según `vhost-template.conf`
  (`try_files $uri $uri/index.html /index.original.html /index.html`). Es **prerender
  estático puro**: en producción no corre Node. `dist/browser` y `dist/server` están
  versionados.
- **Build de producción:** `npm run prerender` = `scripts/generate-sitemap.js` (consulta la
  API de **producción** y reescribe `src/sitemap.xml` y `prerender-routes.txt`: 71 rutas,
  entre ellas `/escuelas/<slug>` y `/blog/post/<id>`) y después
  `ng run amblema-web:prerender` (`@nguniversal/builders:prerender` sobre
  `build:production` + `server:production`, 5 procesos). El prerender pinta con datos
  reales de la API de producción.
- **Rutas:** `''` (web pública: inicio, nosotros, padrinos, coordinadores, escuelas, blog,
  `evaluacion-ambiente/:token`), `previous-steps`, `peca`, `seleccion-escuela` (con
  `AllowAuthenticatedGuard`), `auth`, `historical/...`, `pdf-template` y 404. Los
  `loadChildren` usan la sintaxis de cadena (`'./web/web.module#WebModule'`), que hay que
  migrar a `import()`.
- **Contenido que pinta:** `webcontent?page=homePage|aboutUsPage|sponsorPage|coordinatorPage`,
  `webcontent/posts`, `schoolspage`, `statistics` y el HTML que guardan los editores Quill
  del backoffice, que ya guarda con Quill 2.
- **GitLab CI/CD:** `.gitlab-ci.yml`, `.gitlab/issue_templates/`, `.releaserc.yml`
  (semantic-release contra GitLab) y `build.sh`/`deploy.sh` (comentados enteros, con
  credenciales en claro). Nada de esto se usa: el repo está en GitHub.

## Enfoques considerados

1. **Actualización en el propio proyecto, versión a versión (elegido).** Es el método que
   funcionó en el backoffice: `ng update` por salto mayor, librerías abandonadas
   sustituidas antes de Angular 16 y `readonly` en puntos de control. Siempre hay una
   versión funcionando y, si algo se rompe, se sabe en qué salto.
2. **Proyecto nuevo en Angular 21 y portar `src/`.** Configuración limpia, pero nada es
   verificable hasta que compilan los 331 ficheros. Descartado por la misma razón que en el
   backoffice.
3. **Quedarse en una versión intermedia (p. ej. 19).** No ahorra lo caro (prerender,
   librerías View Engine, Node) y deja el front por detrás del backoffice. Descartado.

Fidel eligió Angular 21 y el enfoque 1 el 2026-12-08.

## Diseño

### Fases

| Fase | Salto | Contenido principal | Punto de control |
|------|-------|---------------------|------------------|
| 0 | 11 | Integrar las ramas abiertas (ver «Ramas abiertas»). | Compila |
| 0a | 11 | Limpieza: GitLab CI/CD, configuración `staging`, ficheros basura versionados y dependencias muertas (inventario de uso real de cada librería en `src/`). | Compila |
| 0b | 11 | Suite `readonly` y ampliación del seed (ver «Suite readonly»). Referencias tomadas en Angular 11. | Referencias verificadas dos veces |
| 1 | 11 → 12 | `ng update`; Nebular 8; `loadChildren` a `import()`. | Compila; `readonly` |
| 2 | 12 (librerías) | Sustituir las librerías View Engine abandonadas (tabla). | **`readonly` completo** |
| 3 | 12 → 15 | Saltos con sus librerías; Node 16 y 18; TSLint → ESLint; `node-sass` → `sass`. | **`readonly` completo en 15** |
| 4 | 15 → 17 | Desaparece `ngcc`. Builder `application` y prerender con `@angular/ssr` (ver «Prerender»). | **`readonly` completo en 17, con prerender** |
| 5 | 17 → 21 | Saltos restantes; Node 22; NGXS, Quill 2, `chart.js` 4 si no entraron antes. | Compila; `readonly` por salto |
| 6 | 21 (cierre) | Docker, scripts de `package.json`, README, build de producción con prerender y prueba de humo con el nginx de producción. | **`readonly` completo, dos veces seguidas** |

En los saltos sin punto de control completo, como mínimo: `ng build` sin errores y
`readonly` contra el build del momento.

### Librerías

Sustituciones (fase 2), a validar con context7 antes de tocar. Donde el backoffice ya hizo
la misma sustitución, se copia su solución:

| Actual | Propuesta |
|--------|-----------|
| `ngx-owl-carousel` (jQuery + `owl.carousel`) | `ngx-owl-carousel-o`, que ya está en el proyecto; se retira `owl.carousel` (y su `script` de `angular.json`). **jQuery se queda**, declarado en `package.json` con `@types/jquery` (lo usan 10 ficheros de `src/app` y los modales de Bootstrap 4; ver inventario, hallazgos 1 y 2) |
| `ng2-smart-table` 1.7 | `angular2-smart-table` (como el backoffice); `ng2-completer` se va con ella (ningún uso propio) |
| `ngx-embed-video` | componente propio mínimo con `DomSanitizer` (iframe de YouTube/Vimeo) o librería mantenida si context7 muestra una |
| `@ngx-share/core` | `ngx-sharebuttons` (sucesor) o enlaces de compartir propios |
| `angular2-counto` | directiva propia de contador (trivial) |
| `ng2-datepicker` | `@ng-bootstrap/ng-bootstrap` datepicker (ya está en el proyecto) |
| `@nguniversal/*`, `@angular-builders/custom-webpack`, `webpack-node-externals`, `ts-loader`, `webpack-cli`, `domino`, `localstorage-polyfill` | `@angular/ssr` (fase 4) |
| `popper.js` | se queda mientras `bootstrap.min.js` 4 use sus modales (Bootstrap 4 lo exige); `bootstrap.native` ya se retiró en la fase 0a |

Se actualizan sin cambiar de librería, cada una en su salto: `@nebular/*` (6 → 17),
`@ngxs/*` (3.7 → 21), `@ng-bootstrap/ng-bootstrap`, `@ng-select/ng-select`,
`@angular/cdk`, `@fortawesome/angular-fontawesome`, `angular-svg-icon`, `ng-recaptcha`
(o su sucesor `ng-recaptcha-2`), `ngx-toastr`, `ngx-image-compress`, `ngx-owl-carousel-o`,
`ng2-charts` + `chart.js` 4 (+ `chartjs-plugin-annotation` y `chartjs-plugin-datalabels`),
`@syncfusion/ej2-angular-schedule`, `ngx-quill` + `quill` 2, `rxjs`, `zone.js`,
`typescript`. Si una no tiene versión compatible con el salto que toca, se sustituye en ese
salto; nunca se fuerzan peer dependencies.

Librerías sin dependencia de Angular (`pdfmake`, `pdfmake-wrapper`, `xlsx`, `lodash-es`, `file-saver`…): se actualizan solo si bloquean el
build o tienen vulnerabilidades conocidas, y con la comprobación de PDF de la suite delante.

**Quill:** el front pinta el HTML que guarda el backoffice, que ya usa Quill 2 (listas como
`<ol><li data-list="bullet">`, clases `ql-*`). Con Quill 2 en el front, la suite tiene que
incluir contenido guardado con Quill 2 (ver seed) para ver cómo lo pinta antes y después.

### Prerender (fase 4)

- `@angular/ssr` con el builder `application` y salida estática (`outputMode: "static"`):
  solo se prerenderiza en el build y no queda servidor Node. Se eliminan `server.ts`,
  `webpack.server.config.js`, `universal-webpack.server.config.js`, `tsconfig.server.json`
  y los scripts `build:ssr`, `serve:ssr`, `compile:server` y similares.
- Las rutas a prerenderizar siguen saliendo de `prerender-routes.txt` (opción
  `prerender.routesFile` o `getPrerenderParams`; lo elige el plan).
  `scripts/generate-sitemap.js` se mantiene y sigue consultando la API de producción solo
  en el build de producción.
- **Ruta servida:** el builder `application` escribe en `<outputPath>/browser`. Con
  `outputPath: "dist"`, sale `dist/browser`, la que sirve el vhost. Cada ruta sale como
  `<ruta>/index.html`, que cubre el `try_files` actual. Lo que el build nuevo deje de
  generar (`index.original.html`) o genere nuevo (`index.csr.html`, `.mjs`,
  `prerendered-routes.json`) se revisa contra el vhost; cualquier cambio en el vhost se
  indica antes de hacerlo.
- `dist/server` deja de existir (no lo usa producción). Se retira del repo en el commit del
  primer build de producción nuevo.
- El código que hoy depende de `isPlatformBrowser`, `localStorage`, `window` o `document`
  en el servidor (lo que cubrían `domino` y `localstorage-polyfill`) se revisa para que el
  prerender no falle.

### Suite readonly (fase 0b)

Proyecto Playwright independiente en `amblema-front/e2e-playwright/`, con su propio
`package.json`, copiando la infraestructura del backoffice (`build-dist.sh`,
`serve-dist.js`, `verify.sh`, `qa-db-counts.sh`, `global-setup.ts`, fixture `page` con
lista de hosts permitidos) y sus protecciones: solo `localhost`, aborta si el bundle
contiene `amblema.org/api` o no usa `localhost:10505`, falla si cambia el recuento de
documentos de `amblema_qa`.

**Datos.** El seed actual (`amblema---backend/scripts/seed_qa.py`) cubre proyectos, PECA,
secciones, estudiantes, diagnósticos, olimpiadas y anuario, pero **no** el contenido web
(`webcontent` de inicio, nosotros, padrinos y coordinadores, ni posts del blog). Se amplía
el seed con contenido web sintético y determinista: textos de cada página, varios posts
(al menos uno guardado con HTML de Quill 2 con listas, enlaces y formato), testimonios y
slides con imágenes locales. Las rutas del E2E salen de los datos del seed, no de
`prerender-routes.txt` (sus slugs e ids son de producción).

Decisión del builder: el contenido web va en un paso aparte del seed
(`seed_qa.py --reset --with-webcontent`), no en el `--reset` de siempre. La suite del
backoffice tiene referencias de `content-web-*` y un `mutating/content.spec.ts` tomados con
el seed sin contenido web; así no hay que regenerarlas ni reabrir el backoffice. El
`verify.sh` del front llama al seed con la opción.

**Qué cubre.**

- **Web pública:** captura de página completa de inicio, nosotros, padrinos, coordinadores,
  escuelas, ficha de escuela (una con PECA y datos de estadísticas), blog, post, 404 y los
  formularios públicos de solicitud abiertos sin enviar. En móvil y escritorio para inicio
  y una página interior (el menú móvil a pantalla completa es reciente).
- **HTML prerenderizado:** prerender del build de la configuración por defecto (API local)
  sobre las rutas públicas del seed. Por ruta se compara, normalizado, el `<title>`, las
  meta (`description`, `og:*`, `twitter:*`, `canonical`) y el texto visible del `<body>`
  (sin hashes de bundles ni atributos `_ngcontent`). La comparación es de texto, no de
  bytes.
- **Área privada (login con el coordinador de QA del seed):** selección de escuela, pasos
  previos, y en PECA los bloques con más riesgo por librería: tablas (`ng2-smart-table`),
  gráficos (`chart.js`), calendario (Syncfusion), formularios (Nebular/ng-select/datepicker),
  diagnósticos de AmbLeMario, olimpiadas, anuario e imágenes de escuela. Modales que se
  cierran sin guardar.
- **PDF:** descarga de los PDF de diagnóstico de PECA y comparación del texto normalizado
  (como las exportaciones del backoffice), porque `pdfmake` y `chart.js` intervienen.
- Mapas (Google Maps) se abortan y se ocultan en las capturas; reCAPTCHA se aborta.
- **Suite `mutating` (ampliación del 2026-12-08):** proyecto aparte como el del
  backoffice (serie, seed reiniciado antes de cada spec, correo bloqueado comprobado,
  oráculo de escrituras normalizadas más capturas). Cubre en `datos-escuela` crear,
  editar y borrar docentes, secciones y estudiantes, e importar estudiantes desde Excel
  (una sección y varias); registrar diagnósticos de lectura y matemáticas; inscribir,
  editar y quitar estudiantes de las olimpiadas; y el amblemario: el coordinador sube
  descripción y fotos de la reseña, secciones y actividades, el seed aprueba la solicitud
  (`--approve-yearbook`, sin levantar el backoffice), y se comprueban la página, la vista
  previa y el texto del PDF. El seed gana `--with-yearbook` (anuario aprobado con imágenes
  y descarga habilitada, decisión de Fidel) y la limpieza de las carpetas de subidas de
  `amblema_qa` en `--reset`. Fuera: flujos que envían correo.

Tolerancia de capturas: la del backoffice (`maxDiffPixels: 50`), salvo que la fase 0b
demuestre que una página no es determinista; en ese caso se enmascara la zona, no se sube
la tolerancia.

### Verificación y política de diffs

La misma que el backoffice (Fidel, 2026-12-01): ante un diff visual o de HTML prerenderizado
se investiga si es un cambio legítimo de la librería (documentado, sin cambio de
comportamiento) o una regresión. Las regresiones se corrigen. Los cambios legítimos se
aceptan regenerando la referencia con doble verificación y se anotan en
`docs/superpowers/specs/2026-12-08-angular-21-visual-changes.md` con captura antes/después
y causa. En cada punto de control se presenta a Fidel lo acumulado. Una pérdida de
contenido SEO en el HTML prerenderizado se para y se consulta siempre.

### Docker, scripts y despliegue (fase 6, y Node en las fases 3 a 5)

- **`docker-compose.dev.yml`:** hoy `devbinaural/angular:8.0.0` con `npm install -g`. Pasa a
  la imagen de Node de cada tramo (al final Node 22 LTS) y usa el CLI local. Lo usa el
  build del E2E.
- **`prod.Dockerfile`:** no se usa en el despliegue real. Se elimina en la fase 6, como en
  el backoffice. `nginx-site.template.conf` (proxy a un prerender externo, solo lo usaba
  `prod.Dockerfile`) se elimina con él.
- **`docker-compose.yml` + `vhost-template.conf`:** se mantienen; solo se tocan si el build
  nuevo lo exige, y se indica antes.
- **`package.json`:** `build:prod` pasa a `ng build --configuration production`; `prerender`
  se reescribe con `@angular/ssr`; desaparecen los scripts de SSR y webpack; `test` y
  `e2e` según la decisión sobre Karma y Protractor.
- **Prueba de humo final:** build de producción con prerender, **con la API sustituida por
  la local** (nunca la real en local), servido con el mismo nginx y vhost en local. Se
  comprueba que las rutas prerenderizadas sirven su HTML y que la navegación SPA arranca
  desde una de ellas.
- **Transición de caché** (decisión del builder, como la fase 6 del backoffice): el vhost
  cachea js y css 30 días. En la misma prueba de humo, un navegador con el bundle de
  Angular 11 en caché recarga una ruta prerenderizada y otra no prerenderizada y tiene que
  quedar en el bundle nuevo sin errores de carga de chunks. Si hace falta tocar el vhost
  (p. ej. `Cache-Control: no-cache` para los `index.html`), se propone antes de hacerlo.
- **Despliegue:** commit del `dist/browser` del build de producción real, solo con el sí de
  Fidel. **Vuelta atrás:** el commit anterior del `dist/browser` (o copia de la carpeta en
  el servidor). Se documenta en el README.

### Ramas abiertas (fase 0)

Fidel, 2026-12-08: van a entrar pronto en `master`, así que se integran en
`actualizacion-stack` antes de tomar las referencias y se parte de ahí:

| Repo | Rama | Qué trae |
|------|------|----------|
| `amblema-front` | `origin/ajustes-banner` | banners y franjas de los héroes de la web pública |
| `amblema-front` | `origin/feat/coevaluacion-docente` | página de coevaluación docente en PECA y valoración general |
| `amblema---backend` | `origin/feat/hero-textos-webcontent` | campos de texto e imagen de los héroes en `webcontent` |
| `amblema---backend` | `origin/feat/coevaluacion-docente` | instrumento de coevaluación, metodología HQS y reportes |

Comprobado con `git merge-tree` el 2026-12-08: en el backend no hay conflictos; en el front
solo chocan ficheros de `dist/` (builds de cada rama). Esos conflictos se resuelven
quedándose con el `dist/` de `master`: el `dist/` no se vuelve a generar hasta el build de
producción final.

Consecuencias:

- El seed de contenido web se escribe ya con los campos nuevos de los héroes, y la suite
  cubre la página de coevaluación.
- Si esas ramas reciben más commits antes de entrar en `master`, se vuelven a integrar en el
  siguiente punto de control. Cuando entren en `master`, el merge de `master` en
  `actualizacion-stack` no debería traer nada nuevo.
- `actualizacion-stack` arrastra esas funcionalidades: no se puede llevar a `master` antes
  que ellas. Si alguna se descarta, hay que revertir su merge en `actualizacion-stack`.
- El merge en el backend es local en `actualizacion-stack`; no se sube sin preguntar.

### Limpieza (fase 0a)

Un commit por bloque:

- GitLab CI/CD: `.gitlab-ci.yml`, `.gitlab/`, `.releaserc.yml`, `build.sh`, `deploy.sh` y
  las secciones del README que los explican (se sustituyen por el despliegue real).
- Configuración `staging` (Fidel, 2026-12-08: no se usa): la configuración `staging` de
  `angular.json`, `src/environments/environment.staging.ts` y el script `staging`; el script
  `build` pasa a la configuración por defecto o a `production` (lo decide el plan).
- Ficheros basura versionados: `et --hard`, `testdisk.log`, `.directory`,
  `outdated-packages.txt` (lo sustituye el inventario de esta actualización). `handoff.md`
  se queda (lo usa el equipo).
- Dependencias que el inventario confirme sin uso.

### Cambios en `master` durante la actualización

Como en el backoffice: se integran en `actualizacion-stack` en cada punto de control
(merge de `master`), se llevan a la versión de Angular del momento y, si añaden páginas o
bloques, se valora añadirlos a la suite. Los commits de `master` que solo actualizan `dist/`
se resuelven quedándose con el `dist/` de `master` hasta el primer build de producción
nuevo.

### Seguridad detectada

- `build.sh` y `deploy.sh` tienen en claro un token del registry de GitLab y la contraseña
  de Docker Hub de `devbinaural`, ya publicados en el historial. Se eliminan en la fase 0a,
  pero hay que rotarlos: borrar el fichero no los retira del historial.
- `environment.ts` incluye la clave de reCAPTCHA y la de Google Maps; son claves públicas
  de cliente (la de Maps está restringida por dominio, según el propio fichero). No se
  tocan.

## Estimación

| Bloque | Tiempo |
|---|---|
| Fases 0 y 0a: integrar ramas, limpieza e inventario | 0,5 días |
| Fase 0b: suite `readonly`, seed de contenido web y comprobación del HTML prerenderizado | 1,5 a 2 días |
| Fases 1 a 5: saltos 11 → 21 con sustituciones | 3 a 4 días |
| Fase 4 (incluida arriba en parte): prerender con `@angular/ssr` | 0,5 a 1 día |
| Fase 6: cierre, humo y documentación | 0,5 días |
| **Total** | **6 a 8 días** |

La estimación inicial (5 a 7 días) subió medio día porque el seed no tiene contenido web.

## Lo que queda en manos del plan

- El orden exacto de librerías dentro de cada salto y la versión de cada una por versión de
  Angular (context7 y changelogs).
- `prerender.routesFile` frente a `getPrerenderParams` para las rutas dinámicas.
- Qué hacer con los 45 specs de Karma: si están rotos y no aportan, retirarlos; si aportan,
  migrarlos al runner que deje Angular 21.
- Los puertos del E2E (que no choquen con los del backoffice: 2004 y 2006).
- El detalle del contenido sintético del seed, siempre determinista y sin datos reales.
