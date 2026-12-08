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
