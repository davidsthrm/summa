// Führt zwei Lernstände zusammen (Gerät A, Gerät B). Eine Quelle für App und Server (functions/api/stand.js).
// Regeln: je Frage gewinnt der weitere Stand (mehr Antworten, bei Gleichstand der spätere Termin);
// gemeldete Fragen werden vereinigt, je Meldung gewinnt die spätere Änderung; Gipfelbuch und Tourenbuch: Vereinigung, je Eintrag das früheste Datum;
// Zähler und Bestwerte nehmen das Maximum; Einstellungen kommen vom zuletzt geänderten Stand (upd).
export function mergeState(a, b) {
  if (!a) return b;
  if (!b) return a;
  const max = (x, y) => Math.max(x || 0, y || 0);
  const maxMap = (x = {}, y = {}) => { const o = { ...x }; for (const k in y) o[k] = max(o[k], y[k]); return o; };
  const pickQ = (x, y) => (!x ? y : !y ? x : (y.n || 0) > (x.n || 0) || ((y.n || 0) === (x.n || 0) && (y.d || 0) > (x.d || 0)) ? y : x);
  const newer = (b.upd || 0) > (a.upd || 0) ? b : a;
  const out = { ...newer };
  out.upd = max(a.upd, b.upd);
  out.xp = max(a.xp, b.xp);
  out.q = { ...(a.q || {}) };
  for (const k in b.q || {}) out.q[k] = pickQ(out.q[k], b.q[k]);
  out.day = maxMap(a.day, b.day);
  out.pomoDay = maxMap(a.pomoDay, b.pomoDay);
  out.tot = maxMap(a.tot, b.tot);
  out.rec = maxMap(a.rec, b.rec);
  out.ach = { ...(a.ach || {}), ...(b.ach || {}) };
  out.c = {};
  for (const id of new Set([...Object.keys(a.c || {}), ...Object.keys(b.c || {})])) {
    const x = (a.c || {})[id] || {}, y = (b.c || {})[id] || {}, n = newer === b ? y : x;
    const boss = x.boss == null ? y.boss : y.boss == null ? x.boss : Math.max(x.boss, y.boss);
    out.c[id] = { ...x, ...y, ...n, stars: maxMap(x.stars, y.stars), best: maxMap(x.best, y.best), boss: boss ?? null };
  }
  // Gemeldete Fragen: Vereinigung nach Meldungs-ID, bei gleicher ID gewinnt die spätere Änderung (u)
  if (a.rep || b.rep) {
    out.rep = { ...(a.rep || {}) };
    for (const k in b.rep || {}) {
      const x = out.rep[k], y = b.rep[k];
      if (!x || (y.u || 0) > (x.u || 0) || ((y.u || 0) === (x.u || 0) && JSON.stringify(y) > JSON.stringify(x))) out.rep[k] = y;
    }
  }
  // Gipfelbuch (Hütten und Gipfel) und Tourenbuch (bekannte Gipfel): Vereinigung, je Eintrag zählt der erste Besuch
  for (const key of ['gb', 'tb']) {
    if (!a[key] && !b[key]) continue;
    out[key] = { ...(a[key] || {}) };
    for (const k in b[key] || {}) out[key][k] = out[key][k] ? Math.min(out[key][k], b[key][k]) : b[key][k];
  }
  // Prüfungsgespräch (talk), Aus dem Gedächtnis (abruf), Übungen (ue: erledigt, gemerkt): je Eintrag gewinnt die spätere Änderung
  for (const key of ['talk', 'abruf', 'ue']) {
    if (!a[key] && !b[key]) continue;
    out[key] = { ...(a[key] || {}) };
    for (const k in b[key] || {}) if (!out[key][k] || (b[key][k].t || 0) > (out[key][k].t || 0)) out[key][k] = b[key][k];
  }
  // Verwechslungen: je Frage und gewählter Antwort der höhere Zähler
  if (a.wr || b.wr) {
    out.wr = { ...(a.wr || {}) };
    for (const k in b.wr || {}) out.wr[k] = maxMap(out.wr[k], b.wr[k]);
  }
  const sa = a.streak || {}, sb = b.streak || {};
  const later = (sb.last || '') > (sa.last || '') || ((sb.last || '') === (sa.last || '') && (sb.n || 0) > (sa.n || 0)) ? sb : sa;
  out.streak = { ...later, best: max(sa.best, sb.best) };
  return out;
}
