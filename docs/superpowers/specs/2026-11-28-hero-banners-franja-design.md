# Diseño (corto) — Banners hero: franja inferior con degradado

Fecha: 2026-11-28. Repo: `amblema-front`. Rama actual: `master` (sin cambios de código).

## Intento

Quitar el teñido verde que hoy cubre toda la foto de los heroes del portal público y concentrar el verde en una franja inferior que contiene el texto. El Ing. Fidel eligió la **variante C** (degradado). Tras ver el primer preview pidió que el verde sea el de la máscara (`#81b03e`), no un verde oscuro ajeno a la paleta, y confirmó el **texto en blanco** (opción 2), con el aviso de contraste bajo aceptado.

## Estado actual

- Un único componente compartido: `src/app/web/shared/cover/cover.component.{html,scss,ts}` (`web-cover`), usado por `/`, `/nosotros`, `/blog`, `/padrinos`, `/coordinadores`.
- Máscara en `cover.component.scss:22–33`: `.web-cover__overlay-green` con `background-color: $green` (#81b03e), imagen al 85 % de opacidad (`&__image--transparent img`) y `::before` con `rgba(129,176,62,.2)` a `100vh`.
- `/escuelas`, `/evaluacion-ambiente/:token` y la 404 no usan `web-cover`: fuera de alcance.
- Fuentes de datos: `webcontent` para home/nosotros (texto e imagen) y padrinos/coordinadores (solo imagen, texto local en el TS); blog es estático (`blog-static-content.ts`). El contrato API no cambia.

## Objetivos

- Foto del hero a color, sin velo verde sobre toda la imagen.
- Franja inferior con degradado del verde de la máscara (`#81b03e`) a transparencia; texto apoyado en la parte sólida.
- El título y la descripción del hero viven dentro de la franja en las 5 páginas, escritorio y móvil.
- Mantener el símbolo decorativo de home/nosotros (`cover-simbolos.png`) sobre la foto, por encima de la franja.
- Sin cambios en endpoints, modelos ni assets protegidos.

## No objetivos

- No cambiar imágenes ni textos; el carrusel Owl del hero (home/nosotros) sigue igual. En los sliders de testimonios de padrinos/coordinadores no cambia el contenido ni el estilo de la tarjeta, solo su alineación vertical (ver decisión 6).
- No modificar `web-bg-heading` (las líneas azul/verde bajo el hero).
- No tocar `/escuelas`, 404 ni evaluación ambiental.
- No crear tests automatizados (regla del repo para front).

## Approaches considerados

| Opción | Tratamiento | Resultado |
|---|---|---|
| A | Verde de marca `#81b03e` + texto oscuro `#17310a` | Contraste 5,6:1; bloque de color muy presente. Descartada. |
| B | Verde oscuro `#3f5f1d` + texto blanco | Contraste 7,3:1; más sobrio, bloque sólido. Descartada. |
| **C (elegida)** | Degradado del verde de la máscara `#81b03e` → transparencia | Foto limpia y color de marca; el contraste depende del color del texto (ver opciones abajo). |

## Decisiones de la propuesta

1. **Degradado:** `linear-gradient(to top, rgba(129,176,62,.96) 0%, rgba(129,176,62,.92) 62%, rgba(129,176,62,.4) 88%, rgba(129,176,62,0) 100%)` — RGB del `$green` de `_variables.scss:2`. El texto se alinea al final de la franja (`justify-content: flex-end`) para caer siempre sobre los primeros 62 % opacos.
2. **Altura:** ~40 % del hero para títulos solos (home, nosotros, blog) y ~48 % para los párrafos largos (padrinos, coordinadores). En móvil, ~38 % del hero. Valores a ajustar con verificación visual real. Los recuadros del preview se ajustaron a **16:9 (1920×1080)** a pedido del Ing. Fidel; el hero vivo mide hoy 1920×905 (2,12:1), por lo que la altura definitiva se confirmará al implementar.
3. **Color del texto (decidido):** blanco sobre `#81b03e`, con sombra suave `0 1px 3px rgba(0,0,0,.4)` para ayudar la lectura. Contraste 2,6:1: aviso dado al Ing. Fidel y aceptado. Las alternativas descartadas fueron texto oscuro `#17310a` (5,6:1) y el mismo verde un paso más profundo `#5a7f27` con blanco (4,7:1). Contenido sin editar.
4. **Signos a todo el alto (ajustado a pedido del Ing. Fidel):** el PNG actual (`cover-simbolos.png`, 602×369, horizontal) no cubre la altura del hero. La propuesta pasa del símbolo pequeño del 22 % a una **tira vertical tenue pegada al borde derecho**, con desvanecido arriba y abajo; la opción recomendada es ancho 20 %, opacidad 38 % y máscara `linear-gradient(to bottom, transparent 0%, #000 14%, #000 86%, transparent 100%)`. El preview la simula con `repeat-y` del PNG actual porque **no se pudo generar el asset nuevo**: la herramienta de imagen falló por créditos insuficientes en OpenCode Models. Specs del archivo definitivo: PNG transparente o SVG vertical ~1:4 (p. ej. 300×1200), trazos blancos/verde claro, signos distribuidos sin repetición evidente, sin texto ni borde; al colocarlo se quita `repeat-y`, ancho 20–26 %, opacidad 35–45 %. No estirar el PNG actual (deforma los signos). En móvil, ancho 45 %.
5. **H1 flotantes:** los `<h1>` de padrinos/coordinadores (`sponsors.component.html:8`, `coordinators.component.html:4`) y el `<h1>`/párrafo de blog (`blog.component.html:9–12`) hoy se superponen al hero. Se integran en la franja para evitar duplicidad con el título de `web-cover`; esto es una decisión del diseñador (no fue respondida por separado) y se puede revertir si el Ing. Fidel lo indica.
6. **Sliders de testimonios (contenido igual, alineación ajustada):** padrinos (`sponsors.component.html:9–17`, 3 testimonios) y coordinadores (`coordinators.component.html:5–13`, 4 testimonios) conservan su `owl-carousel-o` con `web-testimonial-card`, sus opciones y sus datos de `webcontent`. Hoy están en `sponsors.component.scss:28–50` / `coordinators.component.scss:27–48` como `position: absolute; top: 25vw; margin: 0 8vw; z-index: 20` (ancho 28 % en desktop), flotando a media altura. A pedido del Ing. Fidel se **alinean al borde inferior del banner** (`bottom: 0`), manteniendo `left: 8vw`, el ancho del 28 % y el `z-index`. El preview lo muestra así en Actual y Propuesta con testimonios reales. El contenido de `web-cover` se aloja en el lado derecho de la franja (como hoy, `width: 45vw; right: 0`) para que el texto no choque con la tarjeta.
7. **Implementación prevista:** un solo punto de cambio principal en `cover.component.scss` (quitar `&__overlay-green`/`--transparent`, sustituir `.web-cover__overlay-image` por la tira vertical de signos y añadir la franja con el texto), ajustes mínimos en `cover.component.html` para envolver el texto dentro de la franja, y el cambio de `top` a `bottom` en `.testimonials-carousel` de `sponsors.component.scss` y `coordinators.component.scss`. En blog, padrinos y coordinadores, mover/quitar los H1 absolutos de sus plantillas y SCSS. Sin tocar `.env`, Docker, vhost ni assets protegidos; el asset nuevo de signos se agregará como archivo normal en `src/assets/images/` cuando esté disponible.

## Verificación manual acordada

1. `http://localhost:2005/` → `/nosotros` → `/blog` → `/padrinos` → `/coordinadores`: foto a color, franja abajo con degradado y texto blanco legible; carrusel sigue girando en home y los sliders de testimonios de padrinos/coordinadores siguen visibles y navegables.
2. Mismo recorrido a 390 px de ancho: franja visible, texto sin recortes, tira de signos sobre la foto sin tapar el texto.
3. `http://localhost:2005/escuelas`: sin cambios.
4. `tsc --noEmit` y `ng build --aot` a ruta temporal (sin generar `dist/`), según las reglas del repo.

## Pendiente

Aprobación de este design doc por el Ing. Fidel —incluye confirmar si el `<h1>` de Propuesta debe flotar arriba— y generación del asset vertical de signos por parte del Ing. Fidel o un diseñador (yo no puedo: la herramienta de imagen devolvió error por créditos insuficientes). Después se invoca `writing-plans` para el plan de implementación. No hay commits ni push.
