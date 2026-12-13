// Zweite Sicherung vor allen Anfragen (Seite, Bilder, API): ohne gültiges Cloudflare-Access-Token kein Inhalt.
// Greift auch, falls Access auf der pages.dev-Adresse versehentlich fehlt (nicht alle Kurse dürfen öffentlich sein).
//
// Eine App für mehrere Personen: Welche Kurse jemand bekommt, hängt an der E-Mail (Variablen im Pages-Projekt,
// nie im Repo):
//   HAUPT_EMAILS  Davids App (alles außer /a/), z. B. "a@example.org, b@example.org"
//   AUSGABEN      eigene Ausgabe je E-Mail, z. B. "c@example.org=gub"; diese Person bekommt nur /a/gub/ (gebaut aus
//                 Kursen mit ausgabe: gub), die Startadresse leitet dorthin
// Wer in keiner Liste steht, bekommt nichts, auch wenn Access ihn durchlässt. /api/ ist für alle Zugelassenen offen,
// der Lernstand ist je E-Mail getrennt.
import { verifyAccess } from './api/stand.js';

const text = (msg, status = 403) => new Response(msg, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
// tolerant wie im Dashboard getippt: Komma, Semikolon oder Zeile als Trenner, Anführungszeichen und Leerzeichen egal
const clean = s => String(s || '').toLowerCase().replace(/["'`]/g, '');
const emails = s => clean(s).split(/[\s,;]+/).filter(Boolean);
/** Name der Ausgabe für diese E-Mail aus AUSGABEN ("mail=name, mail=name", auch "mail = name" oder "mail: name"), sonst null. */
export function ausgabeVon(email, liste) {
  for (const [, m, a] of clean(liste).matchAll(/([^\s,;=:]+@[^\s,;=:]+)\s*[=:]\s*([a-z0-9-]+)/g)) if (m === email) return a;
  return null;
}

export async function onRequest(context) {
  const email = await verifyAccess(context.request.headers.get('Cf-Access-Jwt-Assertion'), context.env);
  if (!email) return text('Kein Zugang. Summa ist privat und nur über Cloudflare Access erreichbar.');
  const url = new URL(context.request.url), p = url.pathname;
  const ausgabe = ausgabeVon(email, context.env.AUSGABEN), haupt = !ausgabe && emails(context.env.HAUPT_EMAILS).includes(email);
  if (!ausgabe && !haupt) return text(`Kein Zugang für diese Anmeldung (angemeldet als ${email}). Bitte mit der freigegebenen E-Mail-Adresse anmelden.`);
  context.data.email = email;
  if (ausgabe && /\.\.|%2e|%2f|%5c|\\/i.test(p)) return text('Nicht gefunden.', 404); // keine verschleierten Pfade aus dem eigenen Ordner heraus
  if (p.startsWith('/api/') || p.startsWith('/cdn-cgi/')) return context.next();
  if (ausgabe) {
    const dir = `/a/${ausgabe}`;
    if (p === dir || p.startsWith(dir + '/')) return context.next();
    if (p === '/' || p === '/index.html') return Response.redirect(new URL(dir + '/', url).href, 302);
    return text('Nicht gefunden.', 404);
  }
  if (p === '/a' || p.startsWith('/a/')) return text('Nicht gefunden.', 404);
  return context.next();
}
