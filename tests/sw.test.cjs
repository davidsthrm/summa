// Service Worker der gehosteten App gegen einen Server, der sich wie Cloudflare Pages verhält
// (/index.html leitet auf / um). Safari verweigert Seiten, die der Service Worker aus einer Umleitung liefert.
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');
const { check, done } = require('./helpers.cjs');
const SITE = path.resolve('dist/site');
const TYPES = { html: 'text/html', js: 'text/javascript', webmanifest: 'application/manifest+json', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml' };
const NEU = fs.readFileSync(path.join(SITE, 'sw.js'), 'utf8');
// der Service Worker bis 03.12.: hielt index.html vor und lieferte damit eine Umleitung als Seite
const ALT = NEU.replace(/const V = '[^']+'/, "const V = 'disco-alt'").replace('const CORE = ["./",', 'const CORE = ["./","index.html",')
  .replace("caches.match('./').then(r => (r && !r.redirected ? r : fetch(e.request)))", "caches.match('index.html').then(r => r || fetch(e.request))");
let sw = NEU;

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/api/stand') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end('{"email":"lerner@example.org","data":null}'); }
  if (u.pathname === '/sw.js') { res.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-cache' }); return res.end(sw); }
  if (u.pathname.endsWith('/index.html')) { res.writeHead(308, { location: u.pathname.slice(0, -10) || '/' }); return res.end(); } // wie Cloudflare Pages
  const f = path.join(SITE, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname));
  if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' });
  res.end(fs.readFileSync(f));
});

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const open = async (u = url) => { try { await page.goto(u); await page.waitForSelector('.hub, .profile', { timeout: 3000 }); return true; } catch (e) { return false; } };

  check(await open(), 'erster Aufruf lädt die App');
  await page.evaluate(() => navigator.serviceWorker.ready);
  check(await open() && await page.evaluate(() => !!navigator.serviceWorker.controller), 'zweiter Aufruf über den Service Worker lädt die App');
  const redirected = await page.evaluate(async () => { const out = []; for (const k of await caches.keys()) { const c = await caches.open(k);
    for (const r of await c.keys()) { const res = await c.match(r); if (res.redirected) out.push(r.url); } } return out; });
  check(!redirected.length, 'kein umgeleiteter Eintrag im Cache ' + redirected.join(', '));
  await ctx.setOffline(true);
  check(await open(), 'ohne Netz startet die App aus dem Cache');
  await ctx.setOffline(false);
  check(await open(url + '#/profil'), 'Unterseite per Adresse öffnet');
  await ctx.close();

  // Gerät mit dem alten Service Worker: Seite bleibt kaputt, bis einmal ?anmelden aufgerufen wird (umgeht den alten Worker)
  sw = ALT;
  const ctx2 = await browser.newContext(); let p2 = await ctx2.newPage();
  const open2 = async u => { await p2.close(); p2 = await ctx2.newPage(); try { await p2.goto(u); await p2.waitForSelector('.hub', { timeout: 3000 }); return true; } catch (e) { return false; } }; // je Versuch ein neuer Tab: die Fehlerseite stört sonst die nächste Navigation
  await open2(url); await p2.evaluate(() => navigator.serviceWorker.ready); await p2.evaluate(() => localStorage.setItem('probe', '1'));
  check(!(await open2(url)), 'alter Service Worker: zweiter Aufruf scheitert (der gemeldete Fehler)');
  sw = NEU;
  check(await open2(url + '?anmelden=1'), 'nach dem Fix: ?anmelden lädt die App am alten Worker vorbei');
  await p2.waitForFunction(async () => !(await caches.keys()).includes('disco-alt'), null, { timeout: 8000 }).catch(() => {}); // neuer Worker aktiv, alter Cache weg
  check(await open2(url) && await open2(url), 'danach öffnet die App wieder normal');
  check(await p2.evaluate(() => localStorage.getItem('probe')) === '1', 'lokaler Lernstand bleibt erhalten');

  check(!errors.length, 'keine JS-Fehler ' + errors.join(' | '));
  await browser.close(); server.close(); done();
})();
