/** Accounts and records created by scripts/seed_qa.py in amblema---backend. */
export const COORDINATOR = { email: 'qa-coordinador1@example.invalid', password: 'QaUser26' };

/**
 * Public web content seeded by `scripts/seed_qa.py --with-webcontent`. Copied from the
 * constants of the same name in that script: change them together.
 */
export const WEB_ABOUT_US_TEXT =
  'AmbLeMa es una herramienta socio-educativa de prueba que une a padrinos, ' +
  'coordinadores y escuelas para mejorar el ambiente, la lectura y la matemática ' +
  'en las comunidades. Este texto es sintético y solo sirve para las pruebas.';

/** Blog posts, newest first (the order of the public listing). */
export const WEB_POST_TITLES = [
  'Taller de lectura en la escuela QA',
  'Olimpíadas de matemática con Quill 2',
  'Jornada ambiental del lapso uno',
  'Bienvenida al año escolar de prueba',
];

/**
 * Post whose body is Quill 2 HTML. Its id changes on every seed run: find it by title in
 * the blog listing at runtime, never hardcode the id.
 */
export const WEB_QUILL2_POST_TITLE = WEB_POST_TITLES[1];

/** Slug of the school with a PECA («U.E. Los Samanes»); stable across seed runs. */
export const SCHOOL_SLUG = 'QA001_U-E--Los-Samanes';

/**
 * Yearbook of `QA001` seeded (completed, approved, download enabled) by
 * `scripts/seed_qa.py --with-yearbook`. Copied from the constants of the same name in that
 * script: change them together.
 */
export const YEARBOOK_HISTORICAL_REVIEW =
  'La U.E. Los Samanes de prueba se fundó hace décadas a la sombra de un samán centenario. ' +
  'Este texto es sintético y solo sirve para las pruebas.';
export const YEARBOOK_SPONSOR_CONTENT = 'Padrino de prueba: apoya la escuela con materiales de lectura.';
export const YEARBOOK_COORDINATOR_CONTENT = 'Coordinador de prueba: acompaña a la escuela durante el año.';
export const YEARBOOK_SCHOOL_CONTENT = 'Escuela de prueba: tres secciones que aprenden entre samanes.';
export const YEARBOOK_GROUP_PHOTO_CONTENT = 'Foto de grupo de prueba de toda la escuela.';
export const YEARBOOK_READING_ANALYSIS = 'Análisis de lectura del amblemario QA';
export const YEARBOOK_MATH_ANALYSIS = 'Análisis de matemática del amblemario QA';
export const YEARBOOK_LOGIC_ANALYSIS = 'Análisis de lógica del amblemario QA';

/** Lapse 1 activities with yearbook content, keyed by the name the yearbook shows. */
export const YEARBOOK_ACTIVITY_DESCRIPTIONS: Record<string, string> = {
  'Taller inicial': 'Descripción del taller inicial del amblemario QA.',
  'Olimpíada Recreativas de Matemática': 'Descripción de la olimpíada de matemática del amblemario QA.',
  'Huerto escolar': 'Descripción del huerto escolar del amblemario QA.',
};
