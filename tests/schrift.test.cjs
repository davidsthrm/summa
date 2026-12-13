// Schriftgröße folgt dem System: größere Standardschrift des Browsers vergrößert den Text, ohne Querscrollen.
const path = require('path');
const { chromium } = require('playwright');
const { check, done } = require('./helpers.cjs');
const FILE = 'file://' + path.resolve(process.argv[2] || 'dist/Summa.html');
(async () => {
  const browser = await chromium.launch();
  const size = async (root, width = 390) => {
    const ctx = await browser.newContext({ viewport: { width, height: 844 } });
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto(FILE + '#/'); await page.waitForTimeout(200);
    if (root) await page.evaluate(r => { document.documentElement.style.fontSize = r + 'px'; fsSync(); }, root); // steht für eine größere Standardschrift im Browser
    const out = { fs: await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--fs').trim()), body: await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize)), wide: [] };
    const cid = await page.evaluate(() => COURSES.find(c => c.stations.length).id);
    for (const h of ['#/', '#/kurse', '#/kurs/' + cid, '#/profil', '#/profil/einstellungen']) {
      await page.evaluate(h => { location.hash = h; render(); }, h); await page.waitForTimeout(150);
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) out.wide.push(h);
    }
    out.errs = errs; await ctx.close(); return out;
  };
  const a = await size(0), b = await size(20), c = await size(40), d = await size(24, 320);
  check(a.fs === '1' && a.body === 17, 'Standard: Faktor 1, Fließtext 17 px');
  check(b.fs === '1.25' && Math.abs(b.body - 21.25) < .1, 'Browser auf 20 px: Faktor 1,25, Fließtext 21,25 px');
  check(c.fs === '1.5', 'Faktor endet bei 1,5');
  for (const [n, r] of [['Standard', a], ['1,25', b], ['1,5', c], ['1,5 bei 320 px', d]]) check(r.wide.length === 0, `kein Querscrollen, ${n}` + (r.wide.length ? ': ' + r.wide.join(' ') : ''));
  check([a, b, c, d].every(r => r.errs.length === 0), 'keine Skriptfehler');
  await browser.close(); done();
})();
