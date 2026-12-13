// Builds the README visuals in docs/assets/: hero (PNG), the repetition diagram (SVG) and the demo loop (GIF), light and dark.
// Run after `npm run build`: node docs/assets/make-assets.mjs   (needs Python 3 with Pillow for the GIF)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.join(root, 'docs/assets');
const ACCENT = '#3D5A80';
const THEMES = {
  light: { paper: '#FAFAF7', ink: '#1A1A1A', quiet: '#8A8A85' },
  dark: { paper: '#111111', ink: '#EDEDED', quiet: '#6E6E6A' },
};
const font = f => fs.readFileSync(path.join(root, 'assets/fonts', f)).toString('base64');
const FONTS = `@font-face{font-family:Geist;font-weight:100 900;src:url(data:font/woff2;base64,${font('geist.woff2')}) format("woff2")}
@font-face{font-family:"Geist Mono";font-weight:100 900;src:url(data:font/woff2;base64,${font('geist-mono.woff2')}) format("woff2")}`;

// seeded jitter, so every run draws the same lines
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const j = a => (rnd() - 0.5) * 2 * a;
const f1 = n => n.toFixed(1);

/** A hand-drawn line: two passes, slightly bowed, ends overshoot a little. */
function line(x1, y1, x2, y2) {
  const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  let d = '';
  for (let k = 0; k < 2; k++) {
    const o = Math.min(5, len * 0.04);
    const ax = x1 - ux * o * rnd() + j(1.2), ay = y1 - uy * o * rnd() + j(1.2), bx = x2 + ux * o * rnd() + j(1.2), by = y2 + uy * o * rnd() + j(1.2);
    const bow = j(Math.min(3, len * 0.015) + 0.5);
    d += `M${f1(ax)} ${f1(ay)}Q${f1((ax + bx) / 2 - uy * bow)} ${f1((ay + by) / 2 + ux * bow)} ${f1(bx)} ${f1(by)}`;
  }
  return d;
}
const rect = (x, y, w, h) => line(x, y, x + w, y) + line(x + w, y, x + w, y + h) + line(x + w, y + h, x, y + h) + line(x, y + h, x, y);
/** A hand-drawn curve through points (Catmull-Rom), drawn twice. */
function curve(pts) {
  let d = '';
  for (let k = 0; k < 2; k++) {
    const p = pts.map(([x, y]) => [x + j(2), y + j(2)]);
    d += `M${f1(p[0][0])} ${f1(p[0][1])}`;
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
      d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
    }
  }
  return d;
}
const head = (x, y, ang) => [-1, 1].map(s => line(x, y, x - 13 * Math.cos(ang + s * 0.45), y - 13 * Math.sin(ang + s * 0.45))).join('');

/** Diagram: the Leitner boxes as the app uses them (BOX = [0, 1, 2, 4, 8, 16] days, exam cap below box 4). */
function diagram(t) {
  seed = 11;
  const W = 1040, H = 440, bw = 104, gap = 34, x0 = 40, y0 = 150, bh = 84;
  const days = ['today', '1 day', '2 days', '4 days', '8 days', '16 days'];
  const bx = i => x0 + i * (bw + gap);
  let ink = '', acc = '', txt = '';
  days.forEach((d, i) => {
    ink += rect(bx(i), y0, bw, bh);
    txt += `<text x="${bx(i) + bw / 2}" y="${y0 + 50}" class="m" text-anchor="middle">${d}</text>`;
    txt += `<text x="${bx(i) + bw / 2}" y="${y0 + bh + 30}" class="q" text-anchor="middle">box ${i}</text>`;
    if (i < 5) { // right answer: one box up
      const a = bx(i) + bw * 0.62, b = bx(i + 1) + bw * 0.38;
      ink += curve([[a, y0 - 8], [(a + b) / 2, y0 - 34], [b, y0 - 8]]) + head(b, y0 - 8, Math.PI * 0.32);
    }
  });
  txt += `<text x="${bx(0) + bw * 0.62}" y="${y0 - 62}" class="t">right answer: one box up, the gap doubles</text>`;
  // wrong answer: back to box 0
  const L = bx(0) + bw / 2, R = bx(5) + bw / 2, yb = y0 + bh + 48;
  ink += curve([[R, yb], [R - 60, yb + 62], [(L + R) / 2, yb + 82], [L + 60, yb + 62], [L, yb + 4]]) + head(L, yb + 4, -Math.PI * 0.42);
  txt += `<text x="${(L + R) / 2}" y="${yb + 120}" class="t" text-anchor="middle">wrong answer: back to box 0, it comes back today</text>`;
  // the summit is the exam
  const sx = bx(5) + bw + 70, sy = y0 + bh;
  acc += `<path d="M${sx - 52} ${sy}L${sx} ${sy - 96}L${sx + 52} ${sy}Z" fill="${ACCENT}" fill-opacity=".9" stroke="none"/>`;
  ink += line(sx - 52, sy, sx, sy - 96) + line(sx, sy - 96, sx + 52, sy) + line(sx + 52, sy, sx - 52, sy);
  txt += `<text x="${sx}" y="${sy + 30}" class="q" text-anchor="middle">exam</text>`;
  txt += `<text x="${sx}" y="${y0 - 62}" class="t" text-anchor="middle">below box 4: due by</text><text x="${sx}" y="${y0 - 36}" class="t" text-anchor="middle">6 am on exam day</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<style>${FONTS}
text{font-family:Geist,sans-serif;fill:${t.ink}}.t{font-size:19px}.q{font-size:16px;fill:${t.quiet}}.m{font-family:"Geist Mono",monospace;font-size:19px}</style>
<rect width="${W}" height="${H}" fill="${t.paper}"/>
${acc}<path d="${ink}" fill="none" stroke="${t.ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
${txt}
</svg>
`;
}

/** Contour lines of one mountain, the app's picture of a course. */
function mountain(t, cx, cy) {
  seed = 5;
  const ph = [rnd() * 6, rnd() * 6, rnd() * 6];
  let s = '';
  for (let k = 8; k >= 0; k--) {
    const r = 26 + k * 25, pts = [];
    for (let a = 0; a < 360; a += 4) {
      const th = a * Math.PI / 180, q = 1 + 0.13 * Math.sin(2 * th + ph[0] + k * 0.15) + 0.07 * Math.sin(3 * th + ph[1] - k * 0.1) + 0.035 * Math.sin(5 * th + ph[2]);
      pts.push(`${f1(cx + r * q * Math.cos(th) * 1.15)},${f1(cy + r * q * Math.sin(th) * 0.82)}`);
    }
    s += `<polygon points="${pts.join(' ')}" fill="${ACCENT}" fill-opacity="${(0.07 + (8 - k) * 0.035).toFixed(3)}" stroke="${ACCENT}" stroke-opacity="${k % 2 ? 0.45 : 0.85}" stroke-width="${k % 2 ? 1 : 1.6}"/>`;
  }
  s += `<path d="M${cx - 13} ${cy + 8}L${cx} ${cy - 14}L${cx + 13} ${cy + 8}Z" fill="${t.ink}"/>`;
  return s;
}

function heroHTML(t) {
  return `<!doctype html><html><head><style>${FONTS}
*{margin:0}body{width:1280px;height:640px;background:${t.paper};color:${t.ink};font-family:Geist,sans-serif;position:relative;overflow:hidden}
.name{position:absolute;left:96px;top:82px;font-size:24px;color:${t.quiet}}
h1{position:absolute;left:96px;top:150px;font-size:62px;font-weight:400;line-height:1.12;letter-spacing:-0.02em}
.tag{position:absolute;left:96px;top:330px;font-size:28px;color:${t.quiet}}
svg{position:absolute;left:0;top:0}
</style></head><body>
<svg width="1280" height="640">${mountain(t, 1040, 500)}</svg>
<div class="name">summa</div>
<h1>how do i keep 25 courses<br>in my head until the exam?</h1>
<div class="tag">all about learning, memory and games.</div>
</body></html>`;
}

async function demo(browser, theme) {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 720 }, colorScheme: theme, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { let s = 42; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; });
  const page = await ctx.newPage();
  await page.goto('file://' + path.join(root, 'dist/Summa.html'));
  await page.waitForTimeout(1800); // intro animation of the logo
  const dir = fs.mkdtempSync(path.join(out, '.frames-'));
  const frames = [];
  const cdp = await ctx.newCDPSession(page);
  cdp.on('Page.screencastFrame', async f => {
    frames.push({ t: f.metadata.timestamp, file: `${String(frames.length).padStart(4, '0')}.png` });
    fs.writeFileSync(path.join(dir, frames[frames.length - 1].file), Buffer.from(f.data, 'base64'));
    await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });
  const opt = right => page.evaluate(r => { const n = FBY[G.q.code].n; return [...document.querySelectorAll('.opt')].findIndex(o => o.textContent.includes(n) === r); }, right);
  await page.waitForTimeout(900);
  await page.click('text=Weitergehen'); await page.waitForTimeout(1300);
  await page.click(`.opt >> nth=${await opt(true)}`); await page.waitForTimeout(1500); // right: +5 Hm
  await page.getByRole('button', { name: 'Weiter', exact: true }).click(); await page.waitForTimeout(1100);
  await page.click(`.opt >> nth=${await opt(false)}`); await page.waitForTimeout(2600); // wrong: the look-alikes, and it comes back
  const end = Date.now() / 1000;
  await cdp.send('Page.stopScreencast');
  await ctx.close();
  const list = frames.map((f, i) => [f.file, Math.round(((frames[i + 1] ? frames[i + 1].t : end) - f.t) * 1000)]);
  fs.writeFileSync(path.join(dir, 'frames.json'), JSON.stringify(list));
  const r = spawnSync('python3', [path.join(out, 'gif.py'), dir, path.join(out, `demo-${theme}.gif`)], { stdio: 'inherit' });
  fs.rmSync(dir, { recursive: true, force: true });
  if (r.status) throw new Error('gif.py failed');
}

const browser = await chromium.launch();
for (const [name, t] of Object.entries(THEMES)) {
  fs.writeFileSync(path.join(out, `loop-${name}.svg`), diagram(t));
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 } });
  await page.setContent(heroHTML(t)); await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(out, `hero-${name}.png`) });
  await page.close();
  if (!process.argv.includes('--no-demo')) await demo(browser, name);
}
await browser.close();
console.log('docs/assets: hero, loop and demo, light and dark');
