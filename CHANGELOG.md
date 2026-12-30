# Changelog

Histórico de releases de `amblema-front` basado en los hitos fusionados en `master`.
Continúa la numeración de las etiquetas históricas de 2021 (`v1.0.0` a `v1.3.2`) y adopta versionado semántico (`vMAJOR.MINOR.PATCH`):
- **MAJOR:** migraciones mayores de stack o plataforma (ej. futura `v2.0.0` con Angular 21 en `actualizacion-stack`).
- **MINOR:** nuevos módulos o funcionalidades retrocompatibles.
- **PATCH:** correcciones de bugs, estilos o ajustes puntuales.

### Cómo publicar una nueva release

1. Actualizar este `CHANGELOG.md` con una nueva sección `## vX.Y.Z (AAAA-MM-DD)` y fusionar a `master` (con `dist/` prerenderizado actualizado).
2. Crear y subir el tag anotado sobre `master`:
   ```bash
   git tag -a vX.Y.Z -m "Release vX.Y.Z - <resumen>"
   git push origin vX.Y.Z
   ```
3. Publicar la GitHub Release:
   ```bash
   gh release create vX.Y.Z --title "vX.Y.Z — <resumen>" --notes "<notas>" --latest
   ```

---

## v1.10.0 (2026-12-29)

- **AmbLeMario:** preservar descripción general por defecto al fusionar solicitudes pendientes (PR #182).
- **Optimización y SEO:** mover CSS de Syncfusion/Quill a `PecaModule`, limpiar CSS duplicado, diferir `EmbedVideo`, fuentes WOFF2 estáticas de Montserrat, `llms.txt`, JSON-LD enriquecido, sitemap con `lastmod`, corrección de `.result-icon`, respuesta 404 real en nginx y `dist/` actualizado.
- **Releases:** adopción de `CHANGELOG.md`, tags anotados y GitHub Releases.

## v1.9.0 (2026-12-13)

- **Coevaluación Docente HQS y AmbLeMario:** Coevaluación Docente AmbLeMa HQS en PECA, descarga del AmbLeMario (PR #173), validación de relación de aspecto 4:3 al adjuntar fotos (PR #181), diagnósticos lapso 1 con todas las secciones/grados (PR #174), respeto del check "Añadir al PDF" en secciones agrupadas y límite de workers de prerender (PR #178), y alineación del logo del padrino en portada (PR #183).
- **Estudiantes y reportes:** exigir cédula y validar nacionalidad al importar estudiantes (PR #180), título de promedio PPG en PDF de diagnóstico (PR #176) y pulido de header/menú/gráficas (PR #175).

## v1.8.0 (2026-11-13)

- **Aula Activa y web pública:** Aula Activa fuera de los pilares, ajustes de olimpiadas/detalle de escuela, logo X e imágenes WebP (PR #165), menú móvil a pantalla completa (PR #166) y galería de fotos en Nosotros (PR #168).
- **SEO y carga inicial:** loader visible en HTML prerenderizado (PR #167), canonical, Open Graph y metadatos por página (PR #169).
- **Estudiantes / AmbLeMario:** validación de grado y sección al importar estudiantes, Nacionalidad/Cédula en formularios y Excel, y correcciones en AmbLeMario (PR #170, PR #171).

## v1.7.0 (2026-10-30)

- **SSR / Performance:** hash de media en bundle server para evitar 404 en prerender (PR #158), mejoras de rendimiento (PR #159) y optimización del Home y páginas públicas (PR #164).
- **Estudiantes y PECA:** corrección de URL de diagnóstico de matemáticas (PR #160), importación múltiple y mensajes de error/Excel vacío (PR #161–#163).

## v1.6.0 (2026-10-23)

- **AmbLePensum y editor/PDF:** módulo AmbLePensum, ajustes para gráficas de otros años escolares, tabla de resumen cuando falte 1 lapso, importación de estudiantes, correcciones del editor e interlineado/separaciones en PDF (PR #143–#153, PR #157).
- **Autenticación y PECA:** corrección de auth/refresh token (PR #154), guardar descripción vacía y sin fotos en AmbLeMario (PR #155) y evitar error con docentes eliminados en datos de escuela (PR #156).

## v1.5.0 (2026-08-31)

- **Indexación y SEO:** indexación en Google y páginas públicas (PR #123, PR #125, PR #126).
- **Diagnósticos de ambiente:** desarrollo y ajustes de diagnósticos de ambiente y pasos (PR #137–#139, además de PR #118–#136).

## v1.4.0 (2026-06-02)

- **Históricos:** mejoras de históricos y build de producción (PR #117).

---

*Etiquetas históricas previas (2021): `v1.0.0`, `v1.0.1`, `v1.1.0`, `v1.2.0`, `v1.2.1`, `v1.3.0`, `v1.3.1`, `v1.3.2`.*
