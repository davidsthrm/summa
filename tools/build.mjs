// Baut aus Vorlage app-legacy/app.html und allen Kursen unter content/<kurs>/kurs.yaml zwei Ausgaben:
//   dist/Summa.html  eine Offline-Datei (Bilder eingebettet, reines ASCII, Mac-sicher), wird eingecheckt
//   dist/site/       die gehostete App für Cloudflare Pages (Bilder als Dateien, Manifest, Icons, Service Worker)
// Eigene Ausgabe: npm run build -- --ausgabe <name> baut nur die Kurse mit `ausgabe: <name>` nach dist/ausgaben/<name>/,
// ohne Flaggen und ohne die mit /*<haupt>*/ … /*|*/ Ersatz /*</haupt>*/ markierten Stellen der Vorlage.
// Der normale Build lässt Kurse mit einer Ausgabe weg und legt jede Ausgabe zusätzlich unter dist/site/a/<name>/ ab:
// eine App, die Middleware (functions/_middleware.js) gibt je E-Mail nur die passende Ausgabe heraus.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { readCourse, validateCourse } from './content.mjs';
import { asciify } from './asciify.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cdir = path.join(root, 'content');
const arg = process.argv.slice(2).join('=').match(/--ausgabe=([a-z0-9-]+)/);
const AUSGABE = arg ? arg[1] : null;
if (process.argv.slice(2).some(a => a.startsWith('--ausgabe')) && !AUSGABE) { console.error('Aufruf: npm run build -- --ausgabe <name> (a-z, 0-9, -)'); process.exit(1); }
const all = fs.readdirSync(cdir).sort().filter(d => fs.existsSync(path.join(cdir, d, 'kurs.yaml'))).map(d => ({ d, c: readCourse(path.join(cdir, d)) }));
const mine = all.filter(x => (x.c.ausgabe || null) === AUSGABE);
// Davids App baut auch ohne Kurse, nur mit Flaggen: so läuft die öffentliche Kopie (tools/public-sync.mjs)
if (!mine.length && AUSGABE) { console.error(`Keine Kurse mit ausgabe: ${AUSGABE}`); process.exit(1); }
const dirs = mine.map(x => x.d), courses = mine.map(x => x.c);
const out = AUSGABE ? path.join(root, 'dist/ausgaben', AUSGABE) : path.join(root, 'dist');
const errs = courses.flatMap(validateCourse);
if (errs.length) { console.error('Inhaltsfehler:\n' + errs.join('\n')); process.exit(1); }

const flags = AUSGABE ? [] : JSON.parse(fs.readFileSync(path.join(root, 'content/flaggen/flags.json'), 'utf8'));
const fill = (html, marker, text) => {
  if (marker.startsWith('/*') && /<\/script/i.test(text)) throw new Error(`${marker}: enthält </script`); // im Skript verboten, im Kopf erlaubt
  if (html.split(marker).length !== 2) throw new Error(`Platzhalter ${marker} nicht genau einmal gefunden`);
  return html.replace(marker, () => text);
};
let base = fs.readFileSync(path.join(root, 'app-legacy/app.html'), 'utf8')
  .replace(/\/\*<haupt>\*\/([\s\S]*?)\/\*<\/haupt>\*\//g, (_, body) => { const [haupt, ersatz = ''] = body.split('/*|*/'); return AUSGABE ? ersatz : haupt; });
if (/<\/?haupt>|\/\*\|\*\//.test(base)) throw new Error('Vorlage: Abschnitt /*<haupt>*/ nicht sauber geschlossen');
base = fill(base, '/*__COURSES__*/', JSON.stringify(courses.map(({ bilder, ...c }) => ({ ...c, stations: c.stations.map(({ lesson, ...s }) => (lesson ? { ...s, lesson } : s)) }))));
base = fill(base, '/*__FLAGS__*/', JSON.stringify(flags));
// Zusammenführen des Lernstands: eine Quelle für App und Server
base = fill(base, '/*__MERGE__*/', fs.readFileSync(path.join(root, 'shared/merge.js'), 'utf8').replace(/^\/\/.*\n/gm, '').replace('export function', 'function'));

// Schrift Geist liegt im Repo (assets/fonts, OFL): kein Abruf bei Google, die App startet auch beim ersten Mal ohne Netz in ihrer Schrift
const FONTS = [['Geist', 'geist.woff2'], ['Geist Mono', 'geist-mono.woff2']];
const fontCSS = src => FONTS.map(([fam, f]) => `@font-face{font-family:"${fam}";font-style:normal;font-weight:100 900;font-display:swap;src:url(${src(f)}) format("woff2")}`).join('\n');

const MIME = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml' };
const imageFiles = dirs.flatMap((d, i) => courses[i].bilder.map(f => ({ id: courses[i].id, f, src: path.join(cdir, d, 'bilder', f) })));

// 1) Offline-Datei: Bilder als data-URI (Base64 ist ASCII)
let offline = fill(base, '/*__IMAGES__*/', JSON.stringify(Object.fromEntries(imageFiles.map(x => [`${x.id}/${x.f}`, `data:${MIME[x.f.split('.').pop().toLowerCase()]};base64,` + fs.readFileSync(x.src).toString('base64')]))));
offline = fill(offline, '<!--__SITE_HEAD__-->', '');
offline = fill(offline, '/*__FONTS__*/', fontCSS(f => 'data:font/woff2;base64,' + fs.readFileSync(path.join(root, 'assets/fonts', f)).toString('base64')));
const html = asciify(offline);
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'Summa.html'), html, 'ascii');

// 2) Gehostete App
const site = path.join(out, 'site');
fs.rmSync(site, { recursive: true, force: true });
fs.mkdirSync(path.join(site, 'icons'), { recursive: true });
let hosted = fill(base, '/*__IMAGES__*/', JSON.stringify(Object.fromEntries(imageFiles.map(x => [`${x.id}/${x.f}`, `bilder/${x.id}/${x.f}`]))));
hosted = fill(hosted, '<!--__SITE_HEAD__-->', [
  // use-credentials: hinter Cloudflare Access kommt das Manifest sonst ohne Cookie als Anmeldeseite zurück (kein Icon)
  '<link rel="manifest" href="manifest.webmanifest" crossorigin="use-credentials">',
  '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">',
  '<script>if("serviceWorker" in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").then(r=>r.update()).catch(()=>{}));</script>',
].join('\n'));
hosted = fill(hosted, '/*__FONTS__*/', fontCSS(f => 'fonts/' + f));
const index = asciify(hosted);
fs.writeFileSync(path.join(site, 'index.html'), index, 'ascii');
for (const x of imageFiles) { fs.mkdirSync(path.join(site, 'bilder', x.id), { recursive: true }); fs.copyFileSync(x.src, path.join(site, 'bilder', x.id, x.f)); }
fs.mkdirSync(path.join(site, 'fonts'), { recursive: true });
for (const [, f] of FONTS) fs.copyFileSync(path.join(root, 'assets/fonts', f), path.join(site, 'fonts', f));
const icons = fs.readdirSync(path.join(root, 'assets/icons')).filter(f => f.endsWith('.png')).sort();
for (const f of icons) fs.copyFileSync(path.join(root, 'assets/icons', f), path.join(site, 'icons', f));
fs.writeFileSync(path.join(site, 'manifest.webmanifest'), JSON.stringify({
  name: 'Summa', short_name: 'Summa', lang: 'de', start_url: './', scope: './', display: 'standalone',
  background_color: '#eceee9', theme_color: '#eceee9',
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}, null, 2));
// Service Worker: App-Kern, Schrift und alle Bilder beim Installieren vorhalten (Bilder einzeln, ein fehlendes bricht die Installation nicht ab);
// vorher kamen Bilder erst beim ersten Abruf, offline oder mit abgelaufener Anmeldung fehlten neue Bilder. /api nie aus dem Cache.
// Nur './', nie 'index.html': Cloudflare Pages leitet /index.html auf / um, und eine umgeleitete Antwort
// als Seite lehnt Safari ab („Response served by service worker has redirections“).
const core = ['./', 'manifest.webmanifest', ...icons.map(f => 'icons/' + f), ...FONTS.map(([, f]) => 'fonts/' + f)];
const version = crypto.createHash('sha256').update(index).update(imageFiles.map(x => x.f).join()).update(JSON.stringify(core) + 'nav-ohne-umleitung').digest('hex').slice(0, 12);
fs.writeFileSync(path.join(site, 'sw.js'), `// erzeugt von tools/build.mjs
const V = 'summa-${AUSGABE ? `a-${AUSGABE}-` : ''}${version}';
const CORE = ${JSON.stringify(core)};
const BILDER = ${JSON.stringify(imageFiles.map(x => `bilder/${x.id}/${x.f}`))};
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(CORE).then(() => Promise.allSettled(BILDER.map(u => c.add(u))))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && ${AUSGABE ? `k.startsWith('summa-a-${AUSGABE}-')` : `!k.startsWith('summa-a-')`}).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.startsWith('/api/') || u.pathname.startsWith('/cdn-cgi/')) return;${AUSGABE ? '' : `
  if (u.pathname.startsWith('/a/')) return; // eigene Ausgaben unter /a/<name>/ haben ihren eigenen Service Worker`}
  if (e.request.mode === 'navigate') {
    if (u.searchParams.has('anmelden')) return; // neu anmelden: an Cloudflare Access durchreichen
    e.respondWith(caches.match('./').then(r => (r && !r.redirected ? r : fetch(e.request))));
    return;
  }
  if (u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
    if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(V).then(x => x.put(e.request, c)); }
    return res;
  })));
});
`);
fs.writeFileSync(path.join(site, '_headers'), `/sw.js
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
/
  Cache-Control: no-cache
/a/:ausgabe/sw.js
  Cache-Control: no-cache
/a/:ausgabe/
  Cache-Control: no-cache
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: same-origin
  X-Frame-Options: DENY
`);

const info = courses.map(c => `${c.name} ${c.stations.length} Stationen / ${c.stations.reduce((a, s) => a + s.qs.length, 0)} Fragen`);
console.log(`${path.relative(root, out)}/Summa.html gebaut: ${(html.length / 1024).toFixed(0)} KB, ${[...info, `${flags.length} Flaggen`].join(', ')}`);
console.log(`${path.relative(root, site)} gebaut: index.html ${(index.length / 1024).toFixed(0)} KB, ${imageFiles.length} Bilder, Service Worker ${version}`);

// Eigene Ausgaben in die gehostete App: dist/site/a/<name>/ (die Middleware gibt sie nur der zugeordneten E-Mail heraus)
if (!AUSGABE) for (const a of [...new Set(all.map(x => x.c.ausgabe).filter(Boolean))].sort()) {
  const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--ausgabe', a], { stdio: 'inherit' });
  if (r.status) process.exit(r.status);
  const dst = path.join(site, 'a', a);
  fs.cpSync(path.join(root, 'dist/ausgaben', a, 'site'), dst, { recursive: true });
  fs.rmSync(path.join(dst, '_headers'));
  console.log(`${path.relative(root, dst)} übernommen`);
}
