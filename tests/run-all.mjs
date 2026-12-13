// Führt alle Tests nacheinander aus und meldet das Gesamtergebnis.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
const file = process.argv[2] || 'dist/Summa.html';
const tests = ['tests/content.test.mjs', 'tests/grading.test.cjs', 'tests/prep.test.cjs', 'tests/archiv.test.cjs', 'tests/aufgaben.test.cjs', 'tests/export.test.mjs', 'tests/sync.test.mjs', 'tests/site.test.cjs', 'tests/sync-geraete.test.cjs', 'tests/flags.test.cjs', 'tests/eingabe.test.cjs', 'tests/melden.test.cjs', 'tests/fuehrer.test.cjs', 'tests/atlas.test.cjs', 'tests/native.test.cjs', 'tests/natur.test.cjs', 'tests/fachgespraech.test.cjs', 'tests/nebel.test.cjs', 'tests/erkundung.test.cjs', 'tests/expedition.test.cjs', 'tests/vertiefen.test.cjs', 'tests/uebungen.test.cjs', 'tests/sw.test.cjs', 'tests/ui.test.cjs', 'tests/fortsetzen.test.cjs', 'tests/suche.test.cjs', 'tests/reife.test.cjs', 'tests/schrift.test.cjs', 'tests/ausgabe.test.cjs', 'tests/eine-app.test.mjs'];
const failed = [];
for (const t of tests.filter(t => fs.existsSync(t))) { // die öffentliche Kopie hat nur einen Teil der Tests
  console.log(`\n=== ${t}`);
  const r = spawnSync(process.execPath, [t, file], { stdio: 'inherit' });
  if (r.status !== 0) failed.push(t);
}
console.log(failed.length ? `\nFehlgeschlagen: ${failed.join(', ')}` : '\nAlle Tests grün');
process.exit(failed.length ? 1 : 0);
