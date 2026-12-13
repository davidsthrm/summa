// Gemeinsame Test-Helfer: Browser starten (deterministischer Zufall), Prüfungen sammeln, Fragen beantworten.
const path = require('path');
const { chromium } = require('playwright');

const FILE = path.resolve(process.argv[2] || 'dist/Summa.html');
const SHOTS = process.env.SHOTS || ''; // Ordner für Screenshots (optional)
let failed = 0;

function check(ok, msg) {
  console.log(`${ok ? '  ok ' : '  FEHLER'}  ${msg}`);
  if (!ok) { failed++; process.exitCode = 1; }
}
const done = () => { console.log(failed ? `\n${failed} Prüfung(en) fehlgeschlagen` : '\nalles grün'); };

async function open({ width = 390, height = 844, hash = '' } = {}) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: SHOTS ? 2 : 1 });
  // fester Zufall: gleiche Fragenreihenfolge bei jedem Lauf
  await ctx.addInitScript(() => { let s = 42; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => d.accept());
  await page.goto('file://' + FILE + hash);
  return { browser, page, errors };
}
async function shot(page, name, opts = {}) { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png'), ...opts }); }
const gameOver = page => page.evaluate(() => !G);

/** Beantwortet die aktuelle Frage (richtig oder absichtlich falsch). Freitext wird wirklich getippt. */
async function answer(page, wrong = false) {
  const st = await page.evaluate(() => (G ? { t: G.q.t, free: G.isFree, boss: G.mode === 'boss' } : null));
  if (!st) return null;
  if (st.free) {
    const v = await page.evaluate(w => {
      const q = G.q;
      if (q.t === 'flag') return { fIn: w ? 'Atlantis' : FBY[q.code].n };
      if (q.t === 'mc') return { fIn: w ? 'keine Ahnung' : q.a[0] };
      if (q.t === 'bin') return { fIn: w ? 'weiß nicht' : q.it.filter(x => x[1] === 0).map(x => x[0]).join('\n') };
      if (q.t === 'match') return { fi: q.p.map((p, k) => [k, w ? 'xyz' : p[0]]) };
      if (q.t === 'ord') return { fo: q.it.map((t, i) => [i, w ? 'xyz' : t]) };
      if (q.t === 'num') return { fn: numFields(q).map(([, x], k) => [k, w ? String(x * 3 + 7) : String(x).replace('.', ',')]) };
    }, wrong);
    if (v.fIn != null) await page.fill('#fIn', v.fIn);
    for (const [k, x] of v.fi || []) await page.fill(`[data-fi="${k}"]`, x);
    for (const [i, x] of v.fo || []) await page.fill(`[data-fo="${i}"]`, x);
    for (const [k, x] of v.fn || []) await page.fill(`[data-fn="${k}"]`, x);
    await page.click('#fCheck');
    if (st.boss) { await page.waitForTimeout(300); return st; }
    await page.waitForSelector('#sheet.show');
    const btn = (await page.$(`#sheet [data-commit="${wrong ? 0 : 1}"]`)) || (await page.$('#nextBtn'));
    await btn.click(); await page.waitForTimeout(40); return st;
  }
  await page.evaluate(async w => {
    const q = G.q, A = s => [...document.querySelectorAll(s)], sleep = ms => new Promise(r => setTimeout(r, ms));
    if (q.t === 'flag') { const k = G.fopts.findIndex(c => (w ? c !== q.code : c === q.code)); A('[data-fl]')[k].click(); }
    if (q.t === 'mc') A('[data-o]')[w ? G.opts.findIndex(o => !o.ok) : G.opts.findIndex(o => o.ok)].click();
    if (q.t === 'tf') document.querySelector(`[data-tf="${(w ? !q.v : q.v) ? 1 : 0}"]`).click();
    if (q.t === 'match') { if (w) { document.querySelector('[data-l="0"]').click(); document.querySelector('[data-r="1"]').click(); }
      for (let i = 0; i < q.p.length; i++) { document.querySelector(`[data-l="${i}"]`).click(); document.querySelector(`[data-r="${i}"]`).click(); } }
    if (q.t === 'ord') { const o = [...q.it.keys()]; if (w) o.reverse(); for (const i of o) document.querySelector(`#pool [data-p="${i}"]`).click(); document.querySelector('#ordCheck').click(); }
    if (q.t === 'tap') { const hits = q.z.map((z, k) => (z[5] ? k : -1)).filter(k => k >= 0); for (const k of w ? [q.z.findIndex(z => !z[5]), ...hits.slice(1)] : hits) document.querySelector(`[data-z="${k}"]`).click(); document.querySelector('#tapCheck').click(); }
    if (q.t === 'karte') { document.querySelector('#kAuf').click(); document.querySelector(`[data-kw="${w ? 0 : 1}"]`).click(); }
    if (q.t === 'bin') { const n = G.items.length; for (let i = 0; i < n; i++) { while (G.binBusy) await sleep(50); binPick(w && i === 0 ? 1 - G.items[G.bi][1] : G.items[G.bi][1]); await sleep(400); } }
  }, wrong);
  if (st.boss) { await page.waitForTimeout(320); return st; }
  await page.waitForSelector('#nextBtn'); await page.click('#nextBtn'); await page.waitForTimeout(40); return st;
}
/** Spielt die laufende Runde zu Ende; die ersten wrongN Antworten absichtlich falsch. */
async function playAll(page, wrongN = 0) { const seen = []; for (let k = 0; k < 120; k++) { if (await gameOver(page)) break; seen.push(await answer(page, k < wrongN)); } return seen.filter(Boolean); }

module.exports = { FILE, SHOTS, check, done, open, shot, answer, playAll, gameOver };
