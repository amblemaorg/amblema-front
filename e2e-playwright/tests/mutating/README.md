# Flujos que escriben en amblema_qa (proyecto `mutating`, en serie)

Cada spec resiembra `amblema_qa` (con `--with-webcontent --with-yearbook --with-agenda`) y vuelve a iniciar
sesión como coordinador QA en su `beforeAll` (`session.ts`), así que no depende del orden de los
ficheros. Antes de resembrar, `reseedAndLogin` falla si la ejecución incluye otro proyecto
(`run-guard.ts`) o si el backend puede enviar correo. Dentro de un spec, las pruebas se ejecutan
en serie y cada una parte del estado que dejó la anterior.

Una resiembra cambia los ids, así que invalida el JWT: el login espera además a que el estado
NGXS `peca` esté en `localStorage` (como `tests/auth.setup.ts`), o las páginas se pintan en blanco.

**Oráculo:** cada flujo registra las escrituras que el navegador envía al backend (POST, PUT,
PATCH, DELETE, salvo el login), las normaliza (`writes.ts`) y las compara con un JSON de
referencia (`<spec>.spec.ts-snapshots/*-linux.json`). Además se comprueban el toast y la tabla
recargada, y se captura la tabla (`*-linux.png`, `maxDiffPixels: 50`).

## Specs

| Spec | Flujos | Referencias |
|---|---|---|
| `school-data.spec.ts` | `/peca/datos-escuela`: docente (alta, edición, borrado), sección (alta, edición, borrado), estudiante (alta en la sección nueva, edición, cambio de sección, borrado), «Importar» con `files/students-single.xlsx`, «Importar múltiple» con `files/students-multiple.xlsx` y envío del formulario de la escuela | `teacher-*`, `section-*`, `student-*`, `import-single`, `import-multiple`, `school-form-request` (`.json` y `.png`) |
| `yearbook.spec.ts` | `/peca/anuario-page`, en serie: edita el amblemario aprobado del seed (reseña histórica, imagen de una sección y dos actividades del lapso 1, «Huerto escolar» y «Olimpíada Recreativas de Matemática»), guarda cada formulario, apaga y enciende «Galería ampliada» y «Añadir al PDF», aprueba con `approveYearbook()` (nunca por el backoffice), recarga, abre la vista previa y descarga el PDF | `yearbook-save` (`.json`), `yearbook-pending`, `yearbook-approved-*`, `yearbook-preview-updated` (`.png`), `yearbook-updated.json` (estructura del PDF y texto de la vista previa) |
| `diagnostics.spec.ts` | `/peca/lapso/1/diagnostico-inicial`, en serie, sobre un estudiante de 3er grado sin diagnósticos: lectura (alta, edición, borrado) y matemática (multiplicación y lógica); tabla y gráfico tras cada paso | `reading-register`, `math-register`, `reading-edit`, `reading-delete` (`.json`, `*-table.png`, `*-chart.png`) |
| `olympics.spec.ts` | Olimpíadas de lectura y de matemática (`/peca/lapso/2/olimpiadas-lectura` y `/peca/lapso/1/olimpiadas-matematicas`): inscribir el 3er grado, editar resultado y estatus, quitar al estudiante | `reading-*` y `math-*` con `enroll`, `edit`, `remove` (`.json` y `.png`) |
| `dates.spec.ts` | `/peca/lapso/1/amblemoneda-page`: guardar la fecha de la reunión de docentes y la de elaboración de la alcancía con los tres campos del datepicker; cada fecha se vuelve a leer tras recargar | `dates-meeting` y `dates-elaboration` (`.json` y `.png`) |
| `quill-editor.spec.ts` | `/peca/anuario-page` (`form-review`): fija el HTML formateado (negrita, cursiva, subrayado, doble espacio, línea vacía, listas con viñetas y numeradas) y el contador de caracteres en vivo antes de subir a Quill 2 | `quill-formatted.json` |

Soporte: `session.ts` (`reseedAndLogin`, `approveYearbook`), `run-guard.ts`, `writes.ts`,
`files/*.xlsx` (se regeneran con `node tools/make-student-fixtures.js`) y `files/yearbook-*.png` (imágenes
sintéticas, `node tools/make-yearbook-images.js`).

## Normalización de las escrituras

| Dato | Se guarda como |
|---|---|
| Ruta | relativa a la API, con su query string |
| Ids de 24 hex (en la ruta o el cuerpo) | `<id:N>`, numerados por primera aparición |
| `password`, `createdAt`, `updatedAt`, `coordinate` | `<masked>` |
| Cuerpo `multipart/form-data` | objeto con sus campos; los ficheros, `<file>` |
| Imágenes en data URI | `<image>` |
| URLs de imágenes subidas (`/resources/images/`) | `<image-url>` |
| Fecha del día (`yyyy-mm-dd`, `dd-mm-yyyy`, `dd/mm/yyyy`) | `<date>` |

## Hechos de comportamiento que fijan las pruebas

- **No hay modales de alta:** docentes, secciones y estudiantes se crean con el formulario que
  hay sobre cada tabla (pestañas Docentes, Grados y secciones, Estudiantes). Editar y borrar
  abren un modal desde los iconos de la fila.
- **El seed no crea los catálogos «Grado de instrucción» y «Cargo»**, que el formulario del
  docente exige. El `beforeAll` los crea por la API (`POST /specialty` y `/work-position`).
- **Pestaña Estudiantes:** tras agregar, editar o importar, la página pierde el grado y la
  sección elegidos y la tabla queda vacía hasta volver a elegirlos. Las pruebas los eligen de
  nuevo antes de comprobar la tabla.
- **Importación:** responde 201 (no 200). Los ficheros usan las cabeceras de la plantilla
  `formato_estudiantes.xls` y cédulas `42xxxxxxx`; el resto de altas usan `40xxxxxx` y `41xxxxxx`.
- **Formulario de la escuela:** el seed lo deja inválido (apellido de la directora con un dígito y
  correo con TLD `.invalid`), así que «Enviar Solicitud» está deshabilitado hasta corregirlos;
  esa corrección es el cambio. El PUT crea la solicitud de aprobación y, al recargar, la página
  muestra los valores solicitados con el formulario de solo lectura.
- **Toasts:** son de `ngx-toastr` (`#toast-container .ngx-toastr`); algunos tardan en irse, así que
  la prueba los cierra con un clic antes de capturar.
- **Cursor:** antes de cada captura el puntero se aparca fuera de la tabla (una fila con el cursor
  encima se pinta más oscura).
- **Amblemario:** cada «Guardar cambios» guarda su formulario y envía el amblemario completo
  (`POST pecaprojects/yearbook/<id>?userId=<id>`, cuatro POST en el flujo); la reseña exige 800
  caracteres como mínimo y una actividad, 1000. Tras cada guardado la página reconstruye el
  acordeón (todo colapsado), así que la prueba espera al toast y a esa reconstrucción antes de seguir.
  Los interruptores envían `PATCH //pecaprojects/<id>/printoptions` (doble barra, tal como lo
  envía el front). Las imágenes de una actividad se añaden a las del seed. El PDF es raster
  (html2canvas + jsPDF): sin capa de texto, se fija por estructura y el texto sale de la vista previa.
  `[object Object]` en las páginas de diagnóstico de la vista previa es un fallo previo del front que
  se mantiene en la referencia.

- **Olimpíadas de matemática (fallos previos fijados):** quitar un estudiante envía
  `PATCH /pecaprojects/olympics/<peca>/1` y el backend responde 405 (solo admite GET y POST): el
  toast muestra el error, la fila desaparece de la tabla y el total sigue en 8
  (`math-remove`). Inscribir envía además un segundo POST vacío (201 y luego 200,
  `math-enroll`).
- **Fechas de AmbLeMonedas:** el `ng-datepicker` es de solo lectura; se rellenan los tres campos
  «Día / Mes / Año» y el difuminado del año construye el valor. «Guardar» permanece deshabilitado
  si la fecha no es posterior al día del reloj fijado (2026-12-01), así que las referencias usan
  2027. Cada guardado deja dos toasts (`Guardando...` y `Guardado satisfactoriamente`) y envía un
  único PUT a `/pecaprojects/amblecoins/<peca>/<lapso>` con `meetingDate` o `elaborationDate`.
- **Diagnóstico:** fuera de alcance la pestaña «Ambiente» (los evaluadores envían correo).

## Aviso: correo

`tools/verify-mutating.sh` y `reseedAndLogin` comprueban que el backend responde «SMTP credenciales
no configuradas» a `POST /test-email` y abortan, sin resembrar, si no es así. Fuera de alcance, por
enviar correo: «copiar enlace de coevaluación» y su envío. Nunca llames a `/cron/*`.
