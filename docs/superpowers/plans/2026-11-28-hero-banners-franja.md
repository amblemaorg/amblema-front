# Banners hero: franja inferior con degradado Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quitar el velo verde que cubre la foto de los cinco heroes que usan `web-cover` y concentrar el verde de marca en una franja inferior con el título y la descripción dentro.

**Architecture:** Todo el cambio visual pasa por el componente compartido `web-cover`: se eliminan las clases de teñido, se añade un contenedor `.web-cover__stripe` que envuelve el `contentTemplate` existente y se sustituye el símbolo decorativo por una tira vertical tenue a la derecha. Los ajustes en `sponsors`, `coordinators` y `blog` son solo de posición y de origen del texto; el contrato de datos no cambia.

**Tech Stack:** Angular 11.0.5 + Universal (SSR), TypeScript 4.0.8, SCSS con `@include breakpoint()` de `src/assets/scss/_responsive.scss`, Owl Carousel (`ngx-owl-carousel-o`). Comandos npm solo dentro de `angular_amblema` (`/app`).

**Spec:** `docs/superpowers/specs/2026-11-28-hero-banners-franja-design.md`

## Global Constraints
- Sin tests automatizados en el front (regla del repo); cada tarea termina con compilación y verificación manual en `http://localhost:2005`.
- Commits y push solo con autorización expresa del Ing. Fidel, en rama de tarea (nunca push directo a `master`).
- No modificar `.env*`, `docker-compose*.yml`, `Dockerfile*`, `vhost-template*.conf`, `nginx-site.template.conf`, `*.bson`, credenciales ni el contrato API.
- Gradiente exacto: `linear-gradient(to top, rgba(129,176,62,.96) 0%, rgba(129,176,62,.92) 62%, rgba(129,176,62,.4) 88%, rgba(129,176,62,0) 100%)`.
- Color de texto blanco (`$white`) con sombra `0 1px 3px rgba(0,0,0,.4)`. Contraste 2,6:1 ya avisado y aceptado: no sustituir por `#3f5f1d` ni por texto oscuro.
- Altura de la franja: 40 % del hero con título solo, 48 % con párrafo largo, 38 % en móvil. El hero vivo mide 1920×905; el preview en 16:9 fue solo para revisión.
- Imágenes y textos de `webcontent` se mantienen byte a byte; el carrusel Owl de home/nosotros sigue igual.
- Decisión pendiente: si el Ing. Fidel confirma que el `<h1>` debe flotar arriba, se omite la Tarea 4 y se revisa entonces la duplicidad con el título de `web-cover`.
- El asset vertical de signos no existe aún (la generación de imagen falló por créditos insuficientes). La Tarea 2 funciona con el PNG actual; la Tarea 5 queda bloqueada hasta que el Ing. Fidel o un diseñador entregue el archivo.

## Review Focus
- Hero real a 1920×905 (no 1920×1080): la franja debe medir ~40 %/48 % sobre esa altura real → verificación de la Tarea 1.
- Carrusel de 4 slides de home: franja y texto deben repetirse en cada slide sin quedar fuera del `owl-stage` → verificación de la Tarea 1.
- Padrinos/coordinadores a 1920 y 390 px: tarjeta de testimonios abajo a la izquierda y texto de la franja a la derecha, sin solape → verificaciones de las Tareas 3 y 4.
- `/blog` vs `/blog/post/...`: el título y el párrafo solo aparecen en el archivo; el post no debe mostrar franja con texto → verificación de la Tarea 4.
- SSR/prerender: la franja y su texto deben salir en el HTML generado, sin depender de la hidratación → verificación de la Tarea 6.

---

### Task 1: Franja degradada y foto a color en `web-cover`

**Files:**
- Modify: `src/app/web/shared/cover/cover.component.html:1-75`
- Modify: `src/app/web/shared/cover/cover.component.scss:16-195`

**Interfaces:**
- Consumes: `@Input() slides: Slide[]` y `@Input() options` de `cover.component.ts:15-27` (sin cambios).
- Produces: `.web-cover__stripe` con modificadores `.web-cover__stripe--sponsor-page` / `--coordinator-page`; los nodos `.web-cover__content-title` y `.web-cover__content-description` conservan su clase y su texto.

- [ ] **Step 1: Quitar el teñido en el HTML y el SCSS**
  En `cover.component.html:11` y `:30` eliminar `web-cover__overlay-green` y `web-cover__image--transparent` de los contenedores de foto. En el SCSS eliminar el bloque `&__overlay-green` (líneas 22-33) y `&__image--transparent img { opacity: 0.85 }` (líneas 78-82).

- [ ] **Step 2: Envolver el `contentTemplate` en la franja**
  En `cover.component.html:55-75` añadir `<div class="web-cover__stripe" [ngClass]="{ ... }" *ngIf="title || description">` alrededor del `.web-cover__content-wrapper` existente, con el mismo mapa `sponsorPage` / `coordinatorPage` del hijo. La franja no se renderiza si no hay título ni descripción (caso blog post).

- [ ] **Step 3: Definir la franja en SCSS**
  `.web-cover__stripe`: `position: absolute; left: 0; right: 0; bottom: 0; z-index: 12; min-height: 40%; padding: 6vw 8vw 3vw; display: flex; flex-direction: column; justify-content: flex-end;` con el gradiente exacto de Global Constraints. Neutralizar el posicionamiento anterior del hijo: `.web-cover__content-wrapper { position: static; bottom: auto; margin: 0; width: 100%; }` también dentro de los dos `breakpoint()` existentes. Modificadores `--sponsor-page` / `--coordinator-page`: `min-height: 48%; padding-left: 42%` solo en `breakpoint(small, landscape)` y `breakpoint(medium)`. En `@media (max-width: 590px)`: `min-height: 38%; padding: 11vw 8vw 7vw;` y sin `padding-left`. Título y descripción conservan sus `font-size` y `text-align` actuales; sombra `0 1px 3px rgba(0,0,0,.4)` en ambos.

- [ ] **Step 4: Verificar**
  `docker-compose -f docker-compose.dev.yml exec angular8local sh -c 'cd /app && npx tsc -p tsconfig.app.json --noEmit'` → sin errores. En `http://localhost:2005/` y `/nosotros`: foto a color sin velo verde, franja abajo y texto sobre la parte sólida; recorrer los 4 slides del carrusel. Repetir a 390 px.

### Task 2: Tira vertical de signos con el asset actual

**Files:**
- Modify: `src/app/web/shared/cover/cover.component.html:2`
- Modify: `src/app/web/shared/cover/cover.component.scss:35-53`
- Modify: `src/app/web/shared/cover/cover.component.ts:15-27`

**Interfaces:**
- Consumes: `@Input() overlayImage` (lo envían `home.component.html:2` y `about.component.html:3` desde `home.component.ts:37` / `about.component.ts:41` con `./assets/images/cover-simbolos.png`).
- Produces: `get signosUrl(): string` en `CoverComponent`, que devuelve `url("<overlayImage>")` o `null`.

- [ ] **Step 1: Sustituir el `<img>` por la capa**
  Reemplazar `cover.component.html:2` por `<div class="web-cover__signos" *ngIf="overlayImage" [style.background-image]="signosUrl"></div>`.

- [ ] **Step 2: Exponer la URL**
  Añadir el getter `signosUrl` en `cover.component.ts` a partir de `this.overlayImage`. Si Angular sanea el `url()` del enlace de estilo, pasar por `DomSanitizer.bypassSecurityTrustStyle` (import ya disponible en `@angular/platform-browser`).

- [ ] **Step 3: Dar estilo a la tira**
  Sustituir el bloque `&__overlay-image` por `.web-cover__signos { position: absolute; right: 0; top: 0; bottom: 0; width: 20%; z-index: 10; background-repeat: repeat-y; background-position: right center; background-size: auto 19%; opacity: .38; -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 14%, #000 86%, transparent 100%); mask-image: <mismo valor>; }`. En `@media (max-width: 590px)`: `width: 45%; background-size: auto 28%`. Eliminar la regla que ocultaba `.web-cover__overlay-image` en móvil.

- [ ] **Step 4: Verificar**
  `npx tsc -p tsconfig.app.json --noEmit` y revisión visual de `/` y `/nosotros` a 1920 y 390 px: la tira cubre todo el alto, queda pegada al borde derecho, se desvanece arriba y abajo y no tapa el texto. Es una simulación con `repeat-y`; dejar constancia de que el asset definitivo llega en la Tarea 5.

### Task 3: Sliders de testimonios alineados al borde inferior

**Files:**
- Modify: `src/app/web/pages/sponsors/sponsors.component.scss:28-50`
- Modify: `src/app/web/pages/coordinators/coordinators.component.scss:27-48`

**Interfaces:**
- Consumes: `owl-carousel-o.testimonials-carousel` de `sponsors.component.html:9-17` y `coordinators.component.html:5-13` (sin cambios de marcado ni de datos).

- [ ] **Step 1: Cambiar `top` por `bottom: 0`**
  En ambos archivos sustituir `top: 45vw` y los dos `top: 25vw` por `bottom: 0`, sin tocar `margin: 0 8vw`, `z-index: 20`, los anchos (`80 %`, `35 %`, `28 %`/`26 %`) ni el bloque `::ng-deep` que da estilo a la tarjeta.

- [ ] **Step 2: Verificar**
  `/padrinos` y `/coordinadores` a 1920×1080 y 390 px: la tarjeta toca el borde inferior del hero, sigue navegable con las flechas y los puntos, y no se solapa con el texto de la franja.

### Task 4: Integrar los H1 flotantes en la franja

**Files:**
- Modify: `src/app/web/pages/sponsors/sponsors.component.html:8`, `sponsors.component.scss:6-26`
- Modify: `src/app/web/pages/coordinators/coordinators.component.html:4`, `coordinators.component.scss:5-25`
- Modify: `src/app/web/pages/blog/blog.component.html:8-13`, `blog.component.scss:49-91`, `blog.component.ts:12-24`

**Interfaces:**
- Consumes: `Slide { image, title, description }` de `cover.component.ts:5-9`; el `contentTemplate` creado en la Tarea 1.
- Produces: `get coverSlides()` en `BlogComponent`, que devuelve los slides con texto solo cuando `isBlogArchive` es `true`.

- [ ] **Step 1: Pasar el texto del blog por `web-cover`**
  En `blog.component.ts` añadir `get coverSlides()` que devuelva, si `isBlogArchive`, `[{ image: BLOG_COVER_IMAGE, title: 'Bienvenidos', description: 'En AmbLeMa valoramos las nuevas ideas en pro de una educación de calidad. En nuestro Blog también compartimos, nuestras experiencias, noticias, innovaciones, actividades y aprendizajes durante la aplicación de la Herramienta Socio-Educativa en todas las escuelas que apoyamos. Cada uno de nuestros actores principales -docentes, padrinos y coordinadores- tienen algo que aportar.' }]`; si no, `this.coverData.slides`. En `blog.component.html:8` cambiar `[slides]="coverData.slides"` por `[slides]="coverSlides"`.

- [ ] **Step 2: Quitar los H1 duplicados**
  Borrar `<h1>Padrinos</h1>` y `<h1>Coordinadores</h1>` de sus plantillas, y el bloque `h1 { ... }` de ambos SCSS. Borrar el `<h1>` y el `<p>` de `blog.component.html:9-12` y el bloque `h1, p { ... }` de `blog.component.scss:49-91`; conservar `section.cover` y las reglas de `.blog-post`.

- [ ] **Step 3: Verificar**
  `npx tsc -p tsconfig.app.json --noEmit`. En `/padrinos` y `/coordinadores`: un solo título, dentro de la franja, sin el H1 flotante. En `/blog`: «Bienvenidos» y el párrafo dentro de la franja. En `/blog/la-capacitacion-en-matematicas-induce-al-docente-en-el-razonamiento`: sin franja con texto y sin H1 duplicado. A 390 px sin recortes.

### Task 5: Asset vertical definitivo de signos (bloqueada hasta que exista el archivo)

**Files:**
- Create: `src/assets/images/cover-signos-vertical.png` (lo genera el Ing. Fidel o un diseñador; no lo genera el agente)
- Modify: `src/app/web/pages/home/home.component.ts:37`, `src/app/web/pages/about/about.component.ts:41`
- Modify: `src/app/web/shared/cover/cover.component.scss` (regla `.web-cover__signos`)

**Interfaces:**
- Consumes: `get signosUrl()` de la Tarea 2 (sin cambios).
- Produces: mismo getter apuntando al asset nuevo.

- [ ] **Step 1: Comprobar el insumo**
  Confirmar que `src/assets/images/cover-signos-vertical.png` existe, mide ~300×1200 (proporción 1:4), tiene transparencia y no contiene texto ni borde. Si no existe, detener la tarea y avisar: no estirar el PNG de 602×369.

- [ ] **Step 2: Apuntar al asset nuevo**
  Cambiar `overlayImage` en `home.component.ts` y `about.component.ts` a `./assets/images/cover-signos-vertical.png`. En `.web-cover__signos`: `background-repeat: no-repeat; background-size: auto 100%; opacity: .42` (rango aceptado 35–45 %). Ajustar `width` a 26 % en escritorio si la tira queda demasiado angosta.

- [ ] **Step 3: Verificar**
  `/` y `/nosotros` a 1920 y 390 px: signos distribuidos por todo el alto sin repetición evidente, borde derecho, sin tapar la franja ni el texto.

### Task 6: Verificación final, AOT y cierre

**Files:**
- Modify: `HANDOFF.md` (solo si el Ing. Fidel autoriza documentar el cambio)

**Interfaces:**
- Consumes: todas las tareas anteriores.

- [ ] **Step 1: Compilación y AOT**
  Ejecutar dentro de `angular8local` (`cd /app`): `npx tsc -p tsconfig.app.json --noEmit` y `NODE_OPTIONS=--max-old-space-size=4096 npx ng build --aot=true --output-path=/tmp/aot-check --optimization=false --source-map=false --build-optimizer=false 2>&1 | grep -iE "error|Build at"; rm -rf /tmp/aot-check`. Sin errores y sin `dist/` generado.

- [ ] **Step 2: Prerender**
  `npm run prerender` dentro del contenedor; el HTML generado de `/` debe contener `web-cover__stripe` y el texto de la franja.

- [ ] **Step 3: Recorrido manual acordado**
  `http://localhost:2005/` → `/nosotros` → `/blog` → `/padrinos` → `/coordinadores`: foto a color, degradado del verde `#81b03e`, texto blanco legible, carrusel del hero girando y sliders de testimonios visibles alineados abajo. Repetir a 390 px. `/escuelas` sin cambios.

- [ ] **Step 4: Cierre**
  Entregar al Ing. Fidel la lista de verificación manual y esperar autorización para commit/push en la rama de tarea. No hacer commit ni push sin esa autorización.

## Método de ejecución acordado

- **Native**: se ejecuta en la sesión actual con `superpowers:executing-plans`, tarea por tarea.
- Arranque condicionado a: aprobación del diseño por el Ing. Fidel (incluida la decisión del `<h1>` flotante) y disposición del asset vertical de signos para la Tarea 5.
- Sin commits ni push sin autorización expresa del Ing. Fidel.
