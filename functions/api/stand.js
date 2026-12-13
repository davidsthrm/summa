// Cloudflare Pages Function: Lernstand je Nutzer lesen (GET) und zusammenführen (PUT).
// Identität kommt aus Cloudflare Access: Das Token im Header Cf-Access-Jwt-Assertion wird gegen die
// Team-Zertifikate geprüft (Signatur RS256, Aussteller, Audience, Ablauf). Speicher: D1 (Binding DB).
// Einstellungen im Pages-Projekt: ACCESS_TEAM_DOMAIN (z. B. <team>.cloudflareaccess.com), ACCESS_AUD (Application Audience Tag).
import { mergeState } from '../../shared/merge.js';

const MAX_BYTES = 2_000_000;
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)), c => c.charCodeAt(0));
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

let certCache = { team: '', at: 0, keys: [] };
export const deps = { fetch: (...a) => fetch(...a), now: () => Date.now() };

async function accessKeys(team) {
  if (certCache.team === team && deps.now() - certCache.at < 3_600_000 && certCache.keys.length) return certCache.keys;
  const r = await deps.fetch(`https://${team}/cdn-cgi/access/certs`);
  if (!r.ok) throw new Error('certs ' + r.status);
  const { keys = [] } = await r.json();
  certCache = { team, at: deps.now(), keys };
  return keys;
}

/** Gibt die E-Mail aus einem gültigen Access-Token zurück, sonst null. */
export async function verifyAccess(token, env) {
  if (!token || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  let header, payload;
  try { header = JSON.parse(new TextDecoder().decode(b64u(parts[0]))); payload = JSON.parse(new TextDecoder().decode(b64u(parts[1]))); } catch { return null; }
  if (header.alg !== 'RS256') return null;
  const jwk = (await accessKeys(env.ACCESS_TEAM_DOMAIN)).find(k => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
  if (!ok) return null;
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes(env.ACCESS_AUD)) return null;
  if (payload.iss !== `https://${env.ACCESS_TEAM_DOMAIN}`) return null;
  if (!payload.exp || payload.exp * 1000 < deps.now()) return null;
  return typeof payload.email === 'string' ? payload.email.toLowerCase() : null;
}

async function ready(db) {
  await db.prepare('CREATE TABLE IF NOT EXISTS stand (email TEXT PRIMARY KEY, data TEXT NOT NULL, updated INTEGER NOT NULL)').run();
}

async function who(request, env) {
  return verifyAccess(request.headers.get('Cf-Access-Jwt-Assertion'), env);
}

export async function onRequestGet({ request, env }) {
  const email = await who(request, env);
  if (!email) return json({ error: 'nicht angemeldet' }, 401);
  await ready(env.DB);
  const row = await env.DB.prepare('SELECT data FROM stand WHERE email = ?').bind(email).first();
  return json({ email, data: row ? JSON.parse(row.data) : null });
}

export async function onRequestPut({ request, env }) {
  const email = await who(request, env);
  if (!email) return json({ error: 'nicht angemeldet' }, 401);
  const text = await request.text();
  if (text.length > MAX_BYTES) return json({ error: 'zu groß' }, 413);
  let incoming, reset = false;
  try { const body = JSON.parse(text); incoming = body.data; reset = body.reset === true; } catch { return json({ error: 'kein JSON' }, 400); }
  if (!incoming || typeof incoming !== 'object' || typeof incoming.q !== 'object') return json({ error: 'kein Lernstand' }, 400);
  await ready(env.DB);
  const row = await env.DB.prepare('SELECT data FROM stand WHERE email = ?').bind(email).first();
  // reset: "Fortschritt zurücksetzen" ersetzt den gespeicherten Stand, statt ihn zusammenzuführen
  const merged = reset ? incoming : mergeState(row ? JSON.parse(row.data) : null, incoming);
  await env.DB.prepare('INSERT INTO stand (email, data, updated) VALUES (?, ?, ?) ON CONFLICT(email) DO UPDATE SET data = excluded.data, updated = excluded.updated')
    .bind(email, JSON.stringify(merged), deps.now()).run();
  return json({ email, data: merged });
}
