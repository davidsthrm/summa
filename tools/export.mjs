// Exportiert Kurse aus content/ als Anki-Deck (.apkg, Unterdeck je Station, Bilder eingebettet)
// und als PDF-Lernzettel (Crashkurse + Fragen mit Lösungen). Ausgabe: dist/export/<kurs>.apkg|.pdf
// Wanderführer: dist/export/<kurs>-wanderfuehrer.pdf im Drucksatz der App (wie „PDF“ im Wanderführer), mit Seitenzahlen.
// Aufruf: npm run export [kurs-id ...]   (ohne Angabe: alle Kurse)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import AnkiExport from 'anki-apkg-export';
import { readCourse, validateCourse } from './content.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = v => String(Math.round(v * 1e6) / 1e6).replace('.', ',');
const numFields = q => q.f || [[q.e || 'Ergebnis', q.v]];

/** Karten einer Frage: [{front, back, id}] (Zuordnung wird zu einer Karte je Paar). */
export function cardsOf(q, qid) {
  const img = q.img ? `<div><img src="${esc(q.img)}" alt="${esc(q.alt || '')}"></div>` : '';
  const x = q.x ? `<p class="x">${esc(q.x)}</p>` : '';
  const one = (front, back) => [{ front: esc(front) + img, back: back + x, id: qid }];
  switch (q.t) {
    case 'mc': return one(q.q, `<b>${esc(q.a[0])}</b>`);
    case 'tf': return one('Richtig oder falsch? ' + q.q, `<b>${q.v ? 'Richtig' : 'Falsch'}</b>`);
    case 'ord': return one(q.q, '<ol>' + q.it.map(t => `<li>${esc(t)}</li>`).join('') + '</ol>');
    case 'bin': return one(q.q, ['l', 'r'].map((s, k) => `<b>${esc(q[s])}:</b> ${q.it.filter(i => i[1] === k).map(i => esc(i[0])).join(', ')}`).join('<br>'));
    case 'num': return one(q.q, numFields(q).map(([l, v]) => `${esc(l)} = <b>${num(v)}</b>`).join('<br>'));
    case 'tap': return one(q.q, q.z.filter(z => z[5]).map(z => `<b>${esc(z[0])}</b>`).join('<br>'));
    case 'karte': return one(q.q, q.b);
    case 'match': return q.p.map(([term, desc], k) => ({ front: `${esc(q.q)}<br><i>${esc(desc)}</i>` + img, back: `<b>${esc(term)}</b>` + x, id: `${qid}-${k}` }));
    default: return [];
  }
}

function answerHTML(q) {
  if (q.t === 'match') return '<ul>' + q.p.map(([t, d]) => `<li>${esc(d)} → <b>${esc(t)}</b></li>`).join('') + '</ul>' + (q.x ? `<p class="x">${esc(q.x)}</p>` : '');
  return cardsOf(q, '').map(c => c.back).join('');
}

async function exportApkg(c, dir, out) {
  const apkg = await AnkiExport.create(`Summa::${c.name}`);
  try {
    for (const f of c.bilder) apkg.addMedia(f, fs.readFileSync(path.join(dir, 'bilder', f)));
    let n = 0;
    for (const st of c.stations) {
      const cards = st.qs.flatMap((q, i) => q.aus ? [] : cardsOf(q, `${c.id}/${st.id}-${i}`)); // aus: true = kein Prüfungsstoff mehr
      apkg.addCards(cards.map(k => ({ front: k.front, back: k.back, noteId: 'disco:' + k.id /* alter Name bleibt: gleiche ID = Anki aktualisiert statt zu verdoppeln */, deck: `Summa::${c.name}::${st.name}`, tags: [c.id, st.id] })));
      n += cards.length;
    }
    fs.writeFileSync(out, await apkg.save());
    return n;
  } finally { apkg.close(); }
}

function lernzettelHTML(c, dir) {
  const imgURL = f => 'data:' + ({ svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' }[f.split('.').pop().toLowerCase()]) + ';base64,' + fs.readFileSync(path.join(dir, 'bilder', f)).toString('base64');
  const lesson = h => (h || '').replace(/src="bilder\/([^"]+)"/g, (m, f) => `src="${imgURL(f)}"`);
  const qs = st => st.qs.filter(q => !q.aus).map(q => `<li><p class="q">${esc(q.q)}</p>${q.img ? `<img class="qi" src="${imgURL(q.img)}" alt="">` : ''}<div class="a">${answerHTML(q)}</div></li>`).join('');
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${esc(c.name)}</title><style>
  @page{size:A4;margin:16mm 15mm}body{font:10.5pt/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;color:#141414}
  h1{font-size:22pt;margin:0 0 2mm}h1+p{color:#62625d;margin:0 0 8mm}h2{font-size:15pt;margin:0 0 3mm;color:${c.color || '#141414'};break-before:page}
  h3{font-size:11.5pt;margin:5mm 0 2mm}img{max-width:100%;max-height:85mm}.lc{margin-bottom:5mm}.vs{display:grid;grid-template-columns:1fr 1fr;gap:1mm 6mm}
  .vs .hd{font-weight:600;border-bottom:1.5px solid #141414}.donkey{background:#f1f1ec;padding:3mm;border-radius:2mm;margin-top:3mm}.donkey b{display:block}
  ol.qs{padding-left:6mm}ol.qs li{break-inside:avoid;margin:0 0 3mm}.q{font-weight:600;margin:0}.a{margin:1mm 0 0}.a .x{color:#62625d;margin:1mm 0 0}.qi{max-height:55mm}
  .meta{color:#62625d}.guide section>h2{break-before:auto;font-size:13pt;color:#141414;margin:7mm 0 2mm}.guide section>h3{font-size:11pt;break-after:avoid}.guide img,.guide .donkey{break-inside:avoid}</style></head><body>
  <h1>${esc(c.name)}</h1><p>${esc(c.desc || '')}<br><span class="meta">Summa-Lernzettel, ${c.stations.length} Stationen, ${c.stations.reduce((a, s) => a + s.qs.filter(q => !q.aus).length, 0)} Fragen</span></p>
  ${c.guide ? `<div class="guide"><h2>Wanderführer</h2>${lesson(c.guide)}</div>` : ''}
  ${c.stations.map(st => `<h2>${esc(st.name)}</h2>${st.sub ? `<p class="meta">${esc(st.sub)}</p>` : ''}${lesson(st.lesson)}<h3>Fragen und Lösungen</h3><ol class="qs">${qs(st)}</ol>`).join('')}
  </body></html>`;
}

/** Wanderführer im Drucksatz der App (printGuide in app-legacy/app.html), mit Seitenzahlen. */
async function exportFuehrer(browser, c, out) {
  const app = path.join(root, c.ausgabe ? `dist/ausgaben/${c.ausgabe}/Summa.html` : 'dist/Summa.html');
  const page = await browser.newPage();
  try {
    await page.goto(pathToFileURL(app).href, { waitUntil: 'load' });
    await page.evaluate(id => { window.print = () => {}; printGuide(id); }, c.id);
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.querySelectorAll('#druck img')].map(i => i.decode().catch(() => {}))]));
    const fuss = `<div style="width:100%;margin:0 17mm;display:flex;justify-content:space-between;font:7.5pt system-ui,sans-serif;color:#62625d"><span>${esc(c.name)}, Wanderführer</span><span class="pageNumber"></span></div>`;
    await page.pdf({ path: out, format: 'A4', printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: fuss });
  } finally { await page.close(); }
}

async function main() {
  const want = process.argv.slice(2);
  const cdir = path.join(root, 'content'), odir = path.join(root, 'dist/export');
  fs.mkdirSync(odir, { recursive: true });
  const dirs = fs.readdirSync(cdir).sort().filter(d => fs.existsSync(path.join(cdir, d, 'kurs.yaml')));
  const b = spawnSync(process.execPath, [path.join(root, 'tools/build.mjs')], { stdio: 'inherit' }); // Drucksatz kommt aus der gebauten App
  if (b.status) process.exit(b.status);
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    for (const d of dirs) {
      const c = readCourse(path.join(cdir, d));
      if (want.length && !want.includes(c.id)) continue;
      const errs = validateCourse(c);
      if (errs.length) throw new Error(`${c.id}: Inhaltsfehler\n${errs.join('\n')}`);
      const n = await exportApkg(c, path.join(cdir, d), path.join(odir, `${c.id}.apkg`));
      const page = await browser.newPage();
      await page.setContent(lernzettelHTML(c, path.join(cdir, d)), { waitUntil: 'load' });
      await page.pdf({ path: path.join(odir, `${c.id}.pdf`), format: 'A4', printBackground: true });
      await page.close();
      if (c.guide) await exportFuehrer(browser, c, path.join(odir, `${c.id}-wanderfuehrer.pdf`));
      console.log(`${c.id}: ${n} Anki-Karten, PDF-Lernzettel${c.guide ? ', PDF-Wanderführer' : ''}`);
    }
  } finally { await browser.close(); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) await main();
