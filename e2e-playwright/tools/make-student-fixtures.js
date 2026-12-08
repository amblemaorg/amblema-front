#!/usr/bin/env node
/**
 * Regenerate the Excel fixtures of the mutating school data flows
 * (tests/mutating/files/students-single.xlsx and students-multiple.xlsx).
 *
 * Uses the `xlsx` package of the front repository (../node_modules/xlsx) and the column
 * headers of the template of the "Formato para registro de estudiantes" page
 * (src/app/peca/peca-page/blocks/format-block/format-block.component.ts). Students are
 * synthetic: ids 42xxxxxxx are not used by the seed (cédulas 4xxxxxxx).
 *
 * Usage: node tools/make-student-fixtures.js
 */
const path = require('node:path');
const XLSX = require(path.join(__dirname, '..', '..', 'node_modules', 'xlsx'));

const HEADERS = ['Nombre', 'Apellido', 'Nacionalidad', 'Cédula', 'Fecha de nacimiento', 'Género', 'Grado', 'Sección'];
const OUT_DIR = path.join(__dirname, '..', 'tests', 'mutating', 'files');

/**
 * Write a workbook with the template headers and the given rows.
 *
 * :param file: File name inside the fixtures folder.
 * :param rows: Student rows, in the order of HEADERS.
 */
function write(file, rows) {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([HEADERS, ...rows]), 'Formato estudiantes');
  // Fixed creation date: the file bytes do not depend on the day it is regenerated.
  workbook.Props = { Title: 'Estudiantes de prueba', Author: 'Amblema QA', CreatedDate: new Date('2026-01-01T00:00:00Z') };
  XLSX.writeFile(workbook, path.join(OUT_DIR, file), { bookType: 'xlsx' });
}

// Imported into 1er Grado "A" through "Importar": every row names that section.
write('students-single.xlsx', [
  ['Importadoa', 'Primeroa', 'V', '42000001', '15-03-2018', 'F', '1er Grado', 'A'],
  ['Importadob', 'Primerob', 'V', '42000002', '02-07-2017', 'M', '1er Grado', 'A'],
]);

// Imported through "Importar múltiple": split by Grado and Sección (2do A and 3er A).
write('students-multiple.xlsx', [
  ['Multiplea', 'Segundoa', 'V', '42000011', '21-05-2016', 'F', '2do Grado', 'A'],
  ['Multipleb', 'Segundob', 'E', '42000012', '09-11-2016', 'M', '2do Grado', 'A'],
  ['Multiplec', 'Terceroa', 'V', '42000013', '30-01-2015', 'F', '3er Grado', 'A'],
  ['Multipled', 'Terceroa', 'V', '42000014', '12-08-2015', 'M', '3er Grado', 'A'],
]);
console.log('written to', OUT_DIR);
