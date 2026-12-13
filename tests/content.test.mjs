// Inhalte: Format aller Kurse in content/ (ohne Browser, schnell).
import fs from 'node:fs';
import path from 'node:path';
import { readCourse, validateCourse } from '../tools/content.mjs';
let bad = 0;
for (const d of fs.readdirSync('content', { withFileTypes: true })) {
  if (!d.isDirectory() || !fs.existsSync(path.join('content', d.name, 'kurs.yaml'))) continue;
  const c = readCourse(path.join('content', d.name)), errs = validateCourse(c);
  console.log(`${errs.length ? '  FEHLER' : '  ok '}  ${c.name}: ${c.stations.length} Stationen, ${c.stations.reduce((a, s) => a + s.qs.length, 0)} Fragen`);
  errs.forEach(e => console.log('         ' + e)); bad += errs.length;
}
// Antippen (t: tap): Zonen müssen ins Bild passen, groß genug sein und dürfen nicht überlappen
const tap = z => validateCourse({ id: 't', name: 'T', bilder: ['b.svg'], stations: [{ id: 's', name: 'S', qs: [{ t: 'tap', q: 'Tippe', x: 'x', img: 'b.svg', vb: [480, 200], z }] }] });
const fine = tap([['A', 0, 0, 60, 60, 1], ['B', 100, 0, 60, 60, 0]]);
const wrong = [[[['A', 0, 0, 60, 60, 1], ['B', 450, 0, 60, 60, 0]], 'ragt aus dem Bild'], [[['A', 0, 0, 30, 60, 1], ['B', 100, 0, 60, 60, 0]], 'kleiner als'],
  [[['A', 0, 0, 60, 60, 1], ['B', 40, 0, 60, 60, 0]], 'überlappen'], [[['A', 0, 0, 60, 60, 1], ['B', 100, 0, 60, 60, 1]], 'falsche (0)']];
const ok2 = !fine.length && wrong.every(([z, m]) => tap(z).some(e => e.includes(m)));
console.log(`${ok2 ? '  ok ' : '  FEHLER'}  Antippen-Zonen werden geprüft (Bildrand, Mindestgröße, Überlappung, richtig und falsch)`); if (!ok2) bad++;
// Karteikarte (t: karte): Rückseite b ist Pflicht
const karte = b => validateCourse({ id: 't', name: 'T', stations: [{ id: 's', name: 'S', qs: [{ t: 'karte', q: 'Vorne', x: 'x', b }] }] });
const ok3 = !karte('<i>a</i> + 1').length && karte('').some(e => e.includes('Rückseite')) && karte(undefined).some(e => e.includes('Rückseite'));
console.log(`${ok3 ? '  ok ' : '  FEHLER'}  Karteikarten brauchen eine Rückseite`); if (!ok3) bad++;
if (bad) process.exitCode = 1;
