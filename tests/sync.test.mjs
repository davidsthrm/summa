// Sync: Zusammenführen zweier Lernstände und die Pages Function (Access-Token-Prüfung, D1) mit Testschlüssel und Speicher-Attrappe.
import { mergeState } from '../shared/merge.js';
import { onRequestGet, onRequestPut, deps } from '../functions/api/stand.js';
import { onRequest as guard } from '../functions/_middleware.js';
let bad = 0;
const check = (ok, msg) => { console.log(`${ok ? '  ok ' : '  FEHLER'}  ${msg}`); if (!ok) bad++; };

// --- Zusammenführen
const A = { upd: 1, xp: 120, theme: 'dark', q: { 'k/a-0': { b: 2, d: 50, n: 3 }, 'k/a-1': { b: 1, d: 10, n: 1 } }, day: { '2026-12-01': 40 }, tot: { right: 5, ans: 8, free: 1 }, rec: { combo: 4 }, ach: { s3: 1 }, c: { k: { stars: { a: 2 }, best: { a: 7 }, boss: 12, keep: true } }, streak: { n: 3, last: '2026-12-01', best: 5 } };
const B = { upd: 2, xp: 90, theme: 'light', q: { 'k/a-0': { b: 0, d: 60, n: 4 }, 'k/a-2': { b: 3, d: 70, n: 2 } }, day: { '2026-12-01': 25, '2026-12-02': 30 }, tot: { right: 7, ans: 9, free: 0 }, rec: { combo: 2 }, ach: { s7: 1 }, c: { k: { stars: { a: 1, b: 3 }, best: { a: 9 }, boss: null } }, streak: { n: 4, last: '2026-12-02', best: 4 } };
const M = mergeState(A, B);
check(M.q['k/a-0'].n === 4 && M.q['k/a-0'].b === 0, 'je Frage gewinnt der Stand mit mehr Antworten');
check(M.q['k/a-1'] && M.q['k/a-2'], 'Fragen von beiden Geräten bleiben erhalten');
check(M.xp === 120 && M.tot.right === 7 && M.tot.ans === 9 && M.rec.combo === 4, 'Zähler nehmen das Maximum');
check(M.day['2026-12-01'] === 40 && M.day['2026-12-02'] === 30, 'Tages-XP je Tag als Maximum');
check(M.theme === 'light' && M.upd === 2, 'Einstellungen vom zuletzt geänderten Gerät');
check(M.c.k.stars.a === 2 && M.c.k.stars.b === 3 && M.c.k.best.a === 9 && M.c.k.boss === 12 && M.c.k.keep === true, 'Kursstand: Sterne, Bestwerte, Simulation, Langzeit-Schalter');
check(M.streak.n === 4 && M.streak.last === '2026-12-02' && M.streak.best === 5, 'Serie vom späteren Tag, Bestwert als Maximum');
check(M.ach.s3 && M.ach.s7, 'Erfolge von beiden Geräten');
const norm = q => JSON.stringify(Object.keys(q).sort().map(k => [k, q[k]]));
check(norm(mergeState(A, B).q) === norm(mergeState(B, A).q), 'Reihenfolge der Geräte egal (Fragen)');
check(mergeState(null, B) === B && mergeState(A, null) === A, 'leerer Stand auf einer Seite');

// --- Gemeldete Fragen
const RA = { ...A, rep: { r1: { q: 'k/a-0', k: 'falsch', n: '', t: 10, u: 10, done: 0 }, r2: { q: 'k/a-1', k: 'unklar', n: 'x', t: 11, u: 11, done: 0 } } };
const RB = { ...B, rep: { r1: { q: 'k/a-0', k: 'falsch', n: '', t: 10, u: 30, done: 30 }, r3: { q: 'k/a-2', k: 'bild', n: '', t: 12, u: 12, done: 0 } } };
const RM = mergeState(RA, RB);
check(Object.keys(RM.rep).sort().join() === 'r1,r2,r3', 'Meldungen von beiden Geräten bleiben erhalten');
check(RM.rep.r1.done === 30, 'abgehakt auf Gerät B gewinnt (spätere Änderung)');
check(norm(mergeState(RA, RB).rep) === norm(mergeState(RB, RA).rep), 'Reihenfolge der Geräte egal (Meldungen)');
check(mergeState(A, RB).rep.r3 && mergeState(RA, B).rep.r2, 'alter Stand ohne Meldungen verliert nichts');
check(!('rep' in mergeState(A, B)), 'ohne Meldungen bleibt der Stand unverändert (kein neues Feld)');

// --- Pages Function mit Testschlüssel
const TEAM = 'test.cloudflareaccess.com', AUD = 'aud123', env = { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, HAUPT_EMAILS: 'haupt@example.org, Lerner@Example.org', AUSGABEN: 'gast@example.org=gub' };
const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const pub = { ...(await crypto.subtle.exportKey('jwk', kp.publicKey)), kid: 'k1', alg: 'RS256' };
deps.fetch = async url => { check(url === `https://${TEAM}/cdn-cgi/access/certs`, 'Zertifikate vom Access-Team geladen'); return new Response(JSON.stringify({ keys: [pub] })); };
const b64u = x => Buffer.from(x).toString('base64url');
async function token(claims, kid = 'k1', key = kp.privateKey) {
  const h = b64u(JSON.stringify({ alg: 'RS256', kid })), p = b64u(JSON.stringify(claims));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(h + '.' + p));
  return h + '.' + p + '.' + b64u(new Uint8Array(sig));
}
const good = { aud: [AUD], iss: `https://${TEAM}`, email: 'Lerner@Example.org', exp: Math.floor(Date.now() / 1000) + 3600 };
const store = new Map();
env.DB = { prepare: sql => ({ bind: (...a) => ({ first: async () => (/^SELECT/.test(sql) && store.has(a[0]) ? { data: store.get(a[0]) } : null), run: async () => { if (/^INSERT/.test(sql)) store.set(a[0], a[1]); } }), run: async () => {} }) };
const req = (t, method = 'GET', body) => ({ request: new Request('https://summa.example/api/stand', { method, headers: t ? { 'Cf-Access-Jwt-Assertion': t } : {}, body }), env });

check((await onRequestGet(req(null))).status === 401, 'ohne Token: 401');
const t = await token(good);
let r = await onRequestGet(req(t)); let j = await r.json();
check(r.status === 200 && j.email === 'lerner@example.org' && j.data === null, 'gültiges Token: leerer Stand, E-Mail klein geschrieben');
r = await onRequestPut(req(t, 'PUT', JSON.stringify({ data: A }))); j = await r.json();
check(r.status === 200 && j.data.xp === 120 && store.has('lerner@example.org'), 'PUT speichert den Stand');
r = await onRequestPut(req(t, 'PUT', JSON.stringify({ data: B }))); j = await r.json();
check(j.data.q['k/a-1'] && j.data.q['k/a-2'] && j.data.q['k/a-0'].n === 4, 'zweites Gerät wird serverseitig zusammengeführt');
check((await onRequestGet(req(await token({ ...good, aud: ['fremd'] })))).status === 401, 'falsche Audience: 401');
check((await onRequestGet(req(await token({ ...good, iss: 'https://boese.example' })))).status === 401, 'falscher Aussteller: 401');
check((await onRequestGet(req(await token({ ...good, exp: 1 })))).status === 401, 'abgelaufenes Token: 401');
const other = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
check((await onRequestGet(req(await token(good, 'k1', other.privateKey)))).status === 401, 'fremde Signatur: 401');
check((await onRequestPut(req(t, 'PUT', JSON.stringify({ data: 5 })))).status === 400, 'Unsinn wird abgelehnt: 400');
r = await onRequestPut(req(t, 'PUT', JSON.stringify({ data: { upd: 9, xp: 0, q: {} }, reset: true }))); j = await r.json();
check(j.data.xp === 0 && Object.keys(j.data.q).length === 0, 'Zurücksetzen ersetzt den Stand auf dem Server');
check((await onRequestGet({ request: new Request('https://x/api/stand', { headers: { 'Cf-Access-Jwt-Assertion': t } }), env: { DB: env.DB } })).status === 401, 'ohne Access-Konfiguration: 401');

// --- Middleware vor allen Anfragen
const ctx = (tk) => ({ request: new Request('https://summa.example/', { headers: tk ? { 'Cf-Access-Jwt-Assertion': tk } : {} }), env, data: {}, next: async () => new Response('Seite') });
let g = await guard(ctx(null));
check(g.status === 403 && !/Projektarbeit 2|Nutzwert/.test(await g.text()), 'Middleware: ohne Token kein Inhalt (403)');
const c2 = ctx(t); g = await guard(c2);
check(g.status === 200 && (await g.text()) === 'Seite' && c2.data.email === 'lerner@example.org', 'Middleware: mit Token geht die Anfrage durch');
// Eine App, Kurse je E-Mail: Ausgabe nur unter /a/<name>/, Hauptausgabe nicht unter /a/, Unbekannte gar nicht
{ const at = async (email, pfad, e = env) => { const c = { request: new Request('https://summa.example' + pfad, { headers: { 'Cf-Access-Jwt-Assertion': await token({ ...good, email }) } }), env: e, data: {}, next: async () => new Response('Seite') };
    const res = await guard(c); return { s: res.status, loc: res.headers.get('location') || '', body: res.status === 200 ? await res.text() : '' }; };
  let x = await at('Gast@Example.org', '/');
  check(x.s === 302 && x.loc === 'https://summa.example/a/gub/', `Ausgabe: Startadresse leitet nach /a/gub/ (${x.s} ${x.loc})`);
  check((await at('gast@example.org', '/a/gub/')).body === 'Seite' && (await at('gast@example.org', '/a/gub/bilder/gesundheit-biologie/nephron.svg')).body === 'Seite', 'Ausgabe: eigene Seite und Bilder');
  check((await at('gast@example.org', '/api/stand')).body === 'Seite', 'Ausgabe: Sync erreichbar');
  for (const p of ['/index.html?x=1', '/sw.js', '/bilder/projektarbeit-2/kosten.svg', '/manifest.webmanifest', '/a/fremd/', '/a/gubx/', '/a/gub/../../bilder/x.svg', '/a/gub/%2e%2e/%2e%2e/bilder/x.svg', '/a/gub/..%2f..%2fbilder%2fx.svg', '/a/gub/%2E%2E%2Fsw.js', '/a/gub/..%5c..%5csw.js', '/api/..%2fbilder%2fprojektarbeit-2%2fkosten.svg', '/cdn-cgi/..%2f..%2fsw.js'])
    { const r = await at('gast@example.org', p); check(r.s !== 200 || p === '/index.html?x=1' && r.s === 302, `Ausgabe: kein Zugriff auf ${p} (${r.s})`); }
  check((await at('haupt@example.org', '/')).body === 'Seite' && (await at('haupt@example.org', '/bilder/projektarbeit-2/kosten.svg')).body === 'Seite', 'Hauptausgabe: Seite und Bilder');
  check((await at('haupt@example.org', '/a/gub/')).s === 404 && (await at('haupt@example.org', '/a/gub/index.html')).s === 404, 'Hauptausgabe: keine Ausgabe unter /a/');
  check((await at('fremd@example.org', '/')).s === 403 && (await at('fremd@example.org', '/api/stand')).s === 403, 'unbekannte E-Mail trotz gültigem Token: 403');
  check((await at('gast@example.org', '/', { ...env, AUSGABEN: '' })).s === 403, 'fehlt die Zuordnung, sieht die Ausgabe-Person nichts (nicht die Hauptausgabe)');
  check((await at('haupt@example.org', '/', { ...env, HAUPT_EMAILS: undefined })).s === 403, 'ohne HAUPT_EMAILS kein Zugang zur Hauptausgabe');
  // so tippt man die Variablen im Dashboard: Leerzeichen, Anführungszeichen, Doppelpunkt, Großbuchstaben, Zeilen
  for (const v of ['gast@example.org = gub', '"gast@example.org=gub"', 'gast@example.org: gub', ' GAST@example.org=gub ', 'x@example.org=gub\ngast@example.org=gub', "'gast@example.org'='gub'"])
    check((await at('gast@example.org', '/', { ...env, AUSGABEN: v })).loc.endsWith('/a/gub/'), `AUSGABEN als ${JSON.stringify(v)} erkannt`);
  check((await at('haupt@example.org', '/', { ...env, HAUPT_EMAILS: '"Haupt@Example.org"; x@example.org' })).body === 'Seite', 'HAUPT_EMAILS mit Anführungszeichen und Semikolon erkannt');
  const abgelehnt = await guard({ request: new Request('https://summa.example/', { headers: { 'Cf-Access-Jwt-Assertion': await token({ ...good, email: 'fremd@example.org' }) } }), env, data: {}, next: async () => new Response('Seite') });
  check((await abgelehnt.text()).includes('fremd@example.org'), 'Ablehnung nennt die eigene angemeldete Adresse'); }
// Gipfelbuch: Vereinigung, je Eintrag der erste Besuch; Reihenfolge egal; alter Stand ohne gb
{ const X = { upd: 5, gb: { 'k': 300, 'k/a': 100 } }, Y = { upd: 9, gb: { 'k/a': 50, 'm/b': 70 } };
  const m1 = mergeState(X, Y), m2 = mergeState(Y, X);
  check(JSON.stringify(m1.gb) === JSON.stringify({ k: 300, 'k/a': 50, 'm/b': 70 }) && JSON.stringify(m2.gb) === JSON.stringify({ 'k/a': 50, 'm/b': 70, k: 300 }), 'Gipfelbuch: Vereinigung, frühestes Datum je Eintrag');
  check(mergeState({ upd: 1 }, X).gb.k === 300 && !('gb' in mergeState({ upd: 1 }, { upd: 2 })), 'Gipfelbuch: alter Stand ohne Eintrag bleibt ohne'); }
// Tourenbuch: wie das Gipfelbuch, je Gipfel das früheste Datum
{ const m = mergeState({ upd: 5, tb: { 0: 300, 1: 400 } }, { upd: 9, tb: { 0: 100 } });
  check(m.tb[0] === 100 && m.tb[1] === 400 && !('tb' in mergeState({ upd: 1 }, { upd: 2 })), 'Tourenbuch: Vereinigung, frühestes Datum je Gipfel'); }
// Prüfungsgespräch: je Frage die spätere Wertung
{ const m = mergeState({ upd: 9, talk: { 'k/1': { ok: 1, t: 5 }, 'k/2': { ok: 0, t: 9 } } }, { upd: 1, talk: { 'k/1': { ok: 0, t: 7 } } });
  check(m.talk['k/1'].ok === 0 && m.talk['k/2'].t === 9, 'Prüfungsgespräch: spätere Wertung je Frage gewinnt'); }
// Aus dem Gedächtnis: je Wegpunkt die spätere Runde
{ const m = mergeState({ upd: 9, abruf: { 'k/a': { k: 2, n: 8, t: 5 } } }, { upd: 1, abruf: { 'k/a': { k: 6, n: 8, t: 7 }, 'k/b': { k: 1, n: 5, t: 3 } } });
  check(m.abruf['k/a'].k === 6 && m.abruf['k/b'].k === 1, 'Aus dem Gedächtnis: spätere Runde je Wegpunkt gewinnt'); }
{ const m = mergeState({ upd: 9, ue: { 'k/A2': { d: 1, m: 0, t: 5 } } }, { upd: 1, ue: { 'k/A2': { d: 1, m: 1, t: 7 }, 'k/B1': { d: 1, t: 3 } } });
  check(m.ue['k/A2'].m === 1 && m.ue['k/B1'].d === 1, 'Übungen: spätere Änderung je Aufgabe gewinnt, Aufgaben beider Geräte bleiben'); }
// Verwechslungen: je Frage und Wahl der höhere Zähler
{ const m = mergeState({ upd: 9, wr: { 'k/1': { 1: 2, 2: 1 } } }, { upd: 1, wr: { 'k/1': { 1: 1, 3: 4 }, 'k/2': { '0>1': 2 } } });
  check(m.wr['k/1'][1] === 2 && m.wr['k/1'][3] === 4 && m.wr['k/1'][2] === 1 && m.wr['k/2']['0>1'] === 2 && !('wr' in mergeState({ upd: 1 }, { upd: 2 })), 'Verwechslungen: höchster Zähler je Wahl'); }
console.log(bad ? `\n${bad} Prüfung(en) fehlgeschlagen` : '\nalles grün');
if (bad) process.exitCode = 1;
