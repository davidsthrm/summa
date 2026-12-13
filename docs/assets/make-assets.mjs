// Builds the README visuals in docs/assets/: hero (PNG), three sketches (SVG: trail, repetition loop, skill) and the demo loop (GIF), light and dark.
// Run after `npm run build`: node docs/assets/make-assets.mjs   (needs Python 3 with Pillow for the GIF)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.join(root, 'docs/assets');
// Portfolio palette: summa's own orange; acc for graphics, accText for text in the accent; dark SVGs have no background (bg: false)
const THEMES = {
  light: { paper: '#FAFAF7', ink: '#1A1A1A', quiet: '#8A8A85', acc: '#FF5A1F', accText: '#B43B0A', bg: true },
  dark: { paper: '#0D1117', ink: '#E6EDF3', quiet: '#8B949E', acc: '#FF6B2C', accText: '#FF6B2C', bg: false },
};
const FILL = 0.2; // accent fills in sketches, 15 to 25 %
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
  acc += `<path d="M${sx - 52} ${sy}L${sx} ${sy - 96}L${sx + 52} ${sy}Z" fill="${t.acc}" fill-opacity="${FILL}" stroke="none"/>`;
  ink += line(sx - 52, sy, sx, sy - 96) + line(sx, sy - 96, sx + 52, sy) + line(sx + 52, sy, sx - 52, sy);
  txt += `<text x="${sx}" y="${sy + 30}" class="q" text-anchor="middle">exam</text>`;
  txt += `<text x="${sx}" y="${y0 - 62}" class="t" text-anchor="middle">below box 4: due by</text><text x="${sx}" y="${y0 - 36}" class="t" text-anchor="middle">6 am on exam day</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<style>${FONTS}
text{font-family:Geist,sans-serif;fill:${t.ink}}.t{font-size:19px}.q{font-size:16px;fill:${t.quiet}}.m{font-family:"Geist Mono",monospace;font-size:19px}</style>
${t.bg ? `<rect width="${W}" height="${H}" fill="${t.paper}"/>` : ''}
${acc}<path d="${ink}" fill="none" stroke="${t.ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
${txt}
</svg>
`;
}

const svg = (t, W, H, acc, ink, txt, quiet = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<style>${FONTS}
text{font-family:Geist,sans-serif;fill:${t.ink}}.t{font-size:19px}.q{font-size:16px;fill:${t.quiet}}.m{font-family:"Geist Mono",monospace;font-size:17px}</style>
${t.bg ? `<rect width="${W}" height="${H}" fill="${t.paper}"/>` : ''}
${acc}<path d="${quiet}" fill="none" stroke="${t.quiet}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${ink}" fill="none" stroke="${t.ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
${txt}
</svg>
`;
const T = (x, y, s, c = 't', a = 'start') => `<text x="${x}" y="${y}" class="${c}" text-anchor="${a}">${s}</text>`;

/** Sketch: one course from the first waypoint to the exam, and afterwards in the Fundus. */
function trail(t) {
  seed = 23;
  const W = 1040, H = 470, G = 400;
  let ink = '', quiet = '', acc = '', txt = '';
  // the mountain and the ground
  ink += curve([[40, G], [150, 330], [260, 250], [360, 150], [440, 82], [520, 150], [610, 290], [700, G]]);
  ink += line(30, G, 1010, G);
  // trail with four waypoints up to the summit
  const wp = [[170, 360], [270, 300], [330, 215], [400, 150]];
  // the trail stops at each waypoint ring, so no dash runs through a digit (dark has no fill behind the rings)
  acc += `<mask id="wp"><rect width="${W}" height="${H}" fill="#fff"/>${wp.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="18" fill="#000"/>`).join('')}</mask>`;
  acc += `<path d="${curve([[120, G - 4], ...wp, [440, 92]])}" mask="url(#wp)" fill="none" stroke="${t.acc}" stroke-width="2.4" stroke-dasharray="3 7" stroke-linecap="round"/>`;
  wp.forEach(([x, y], i) => {
    acc += `<circle cx="${x}" cy="${y}" r="13" fill="${t.bg ? t.paper : 'none'}" stroke="${t.acc}" stroke-width="2.4"/>`;
    txt += `<text x="${x}" y="${y + 5.5}" class="m" text-anchor="middle" style="font-size:15px;fill:${t.accText}">${i + 1}</text>`;
  });
  // flag on the summit
  ink += line(440, 82, 440, 38);
  acc += `<path d="M441 39L474 49L441 60Z" fill="${t.acc}"/>`;
  txt += T(486, 56, 'summit: the exam');
  // what happens at a waypoint
  txt += T(40, 150, 'at each waypoint:') + T(40, 176, 'read the chapter,') + T(40, 202, 'then play its quiz');
  ink += curve([[150, 214], [190, 256], [238, 294]]) + head(238, 294, Math.PI * 0.22);
  // after the exam: down into the Fundus
  ink += curve([[560, 120], [660, 130], [740, 190]]) + head(740, 190, Math.PI * 0.27);
  txt += T(586, 104, 'after the exam');
  // the Fundus: old courses, resting
  quiet += curve([[740, G], [790, 330], [830, 300], [870, 330], [920, G]]) + curve([[860, G], [910, 345], [950, 330], [1000, G]]);
  // fog over a waypoint that is due again
  const fx = 830, fy = 300;
  acc += `<circle cx="${fx}" cy="${fy}" r="9" fill="${t.bg ? t.paper : 'none'}" stroke="${t.acc}" stroke-width="2.2"/>`;
  quiet += [0, 1, 2].map(k => curve([[fx - 46 + k * 8, fy - 22 - k * 13], [fx - 20 + k * 8, fy - 30 - k * 13], [fx + 6 + k * 8, fy - 22 - k * 13], [fx + 32 + k * 8, fy - 30 - k * 13], [fx + 54 + k * 8, fy - 22 - k * 13]])).join('');
  txt += T(870, G + 34, 'the Fundus', 't', 'middle');
  txt += T(774, 266, 'fog: due again', 'q', 'end');
  txt += T(40, G + 34, 'before the exam', 'q') + T(40, G + 58, 'guide and quiz, waypoint by waypoint', 'q');
  txt += T(1000, G + 58, 'long-term review brings them back', 'q', 'end');
  return svg(t, W, H, acc, ink, txt, quiet);
}

/** Sketch: how a course comes to be, lecture script -> Claude skill -> course. */
function skill(t) {
  seed = 31;
  const W = 1040, H = 340;
  let ink = '', quiet = '', acc = '', txt = '';
  // three sheets of paper
  [[60, 70], [80, 88], [100, 106]].forEach(([x, y]) => { ink += line(x, y, x + 90, y) + line(x + 90, y, x + 110, y + 20) + line(x + 110, y + 20, x + 110, y + 140) + line(x + 110, y + 140, x, y + 140) + line(x, y + 140, x, y); });
  [0, 1, 2, 3].forEach(k => { quiet += line(118, 150 + k * 18, 190, 150 + k * 18); });
  txt += T(135, 284, 'slides, exercise sheet,', 't', 'middle') + T(135, 310, 'mock exam', 't', 'middle');
  // arrow, the skill, arrow
  ink += curve([[240, 170], [300, 162], [362, 170]]) + head(362, 170, 0.1);
  ink += rect(390, 92, 280, 156);
  txt += T(530, 134, 'claude skill', 't', 'middle') + T(530, 166, 'lernkurs-aus-skript', 'm', 'middle');
  txt += T(530, 202, 'outline, chapters, quizzes,', 'q', 'middle') + T(530, 226, 'then check every number', 'q', 'middle');
  ink += curve([[694, 170], [750, 162], [806, 170]]) + head(806, 170, 0.1);
  // the course: a mountain with a trail
  acc += `<path d="M820 236L895 96L970 236Z" fill="${t.acc}" fill-opacity="${FILL}"/>`;
  ink += line(820, 236, 895, 96) + line(895, 96, 970, 236) + line(970, 236, 820, 236);
  txt += T(895, 284, 'guide, waypoints,', 't', 'middle') + T(895, 310, 'exercise list', 't', 'middle');
  return svg(t, W, H, acc, ink, txt, quiet);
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
    s += `<polygon points="${pts.join(' ')}" fill="${t.acc}" fill-opacity="${(0.04 + (8 - k) * 0.026).toFixed(3)}" stroke="${t.acc}" stroke-opacity="${k % 2 ? 0.45 : 0.85}" stroke-width="${k % 2 ? 1 : 1.6}"/>`;
  }
  s += `<path d="M${cx - 13} ${cy + 8}L${cx} ${cy - 14}L${cx + 13} ${cy + 8}Z" fill="${t.ink}"/>`;
  return s;
}

function heroHTML(t) {
  return `<!doctype html><html><head><style>${FONTS}
*{margin:0}body{width:1280px;height:640px;background:${t.paper};color:${t.ink};font-family:Geist,sans-serif;position:relative;overflow:hidden}
.name{position:absolute;left:96px;top:82px;font-size:24px;color:${t.quiet}}
h1{position:absolute;left:96px;top:140px;font-size:56px;font-weight:400;line-height:1.12;letter-spacing:-0.02em}
.tag{position:absolute;left:96px;top:370px;font-size:26px;color:${t.quiet}}
svg{position:absolute;left:0;top:0}
</style></head><body>
<svg width="1280" height="640">${mountain(t, 1040, 500)}</svg>
<div class="name">summa</div>
<h1>how do i climb to the exam<br>and still know the trail<br>a year later?</h1>
<div class="tag">all about exam prep, games and getting knowledge back.</div>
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
  // index of a right or wrong option for the current question (mc: first answer is right, tf: v)
  const opt = right => page.evaluate(r => { const q = G.q, ok = q.t === 'tf' ? (q.v ? 'Richtig' : 'Falsch') : q.a[0]; return [...document.querySelectorAll('.opt')].findIndex(o => (o.textContent.replace(/^\d/, '').trim() === ok) === r); }, right);
  await page.waitForTimeout(900);
  await page.click('text=Weitergehen'); await page.waitForTimeout(1300);
  await page.click(`.opt >> nth=${await opt(true)}`); await page.waitForTimeout(1500); // right: +5 Hm
  await page.getByRole('button', { name: 'Weiter', exact: true }).click(); await page.waitForTimeout(1100);
  await page.click(`.opt >> nth=${await opt(false)}`); await page.waitForTimeout(2800); // wrong: the explanation, and it comes back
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
  fs.writeFileSync(path.join(out, `trail-${name}.svg`), trail(t));
  fs.writeFileSync(path.join(out, `skill-${name}.svg`), skill(t));
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 } });
  await page.setContent(heroHTML(t)); await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(out, `hero-${name}.png`) });
  await page.close();
  if (!process.argv.includes('--no-demo')) await demo(browser, name);
}
await browser.close();
console.log('docs/assets: hero, sketches and demo, light and dark');
