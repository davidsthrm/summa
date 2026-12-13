// Lädt Kursinhalte aus content/<kurs>/ (kurs.yaml + stationen/NN-id.md) und prüft das Format.
import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';

const TYPES = ['mc', 'tf', 'match', 'bin', 'ord', 'num', 'tap', 'karte'];

/** Liest eine Station: YAML-Frontmatter (id, name, sub, tags, qs) + Markdown/HTML-Körper (Crashkurs). */
export function readStation(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: Frontmatter fehlt (--- ... ---)`);
  const meta = yaml.load(m[1]);
  const lesson = m[2].trim();
  return { ...meta, lesson: lesson || undefined };
}

/** Liest einen Kurs mit allen Stationen (Reihenfolge = Dateiname), dem optionalen Wanderführer (zusammenfassung.md: HTML, Kapitel als <section data-weg="station-id"><h2>)
 *  und der optionalen Q&A-Vorbereitung (qa.md: gleiches Format, je Frage ein Kapitel, Antwort in <details class="qa">). */
export function readCourse(dir) {
  const kurs = yaml.load(fs.readFileSync(path.join(dir, 'kurs.yaml'), 'utf8'));
  const sdir = path.join(dir, 'stationen');
  const files = fs.existsSync(sdir) ? fs.readdirSync(sdir).filter(f => f.endsWith('.md')).sort() : [];
  kurs.stations = files.map(f => ({ ...readStation(path.join(sdir, f)), datei: f }));
  const bdir = path.join(dir, 'bilder');
  kurs.bilder = fs.existsSync(bdir) ? fs.readdirSync(bdir).filter(f => /\.(webp|png|jpe?g|svg)$/i.test(f)).sort() : [];
  const gf = path.join(dir, 'zusammenfassung.md');
  if (fs.existsSync(gf)) kurs.guide = fs.readFileSync(gf, 'utf8').trim() || undefined;
  const qf = path.join(dir, 'qa.md');
  if (fs.existsSync(qf)) kurs.qa = fs.readFileSync(qf, 'utf8').trim() || undefined;
  // Antippen (t: tap): Zonen stehen in viewBox-Einheiten der SVG, die App braucht deren Breite und Höhe
  for (const s of kurs.stations) for (const q of s.qs || []) {
    if (q.t !== 'tap' || !kurs.bilder.includes(q.img) || !q.img.endsWith('.svg')) continue;
    const vb = fs.readFileSync(path.join(bdir, q.img), 'utf8').match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    if (vb) q.vb = [+vb[1], +vb[2]];
  }
  return kurs;
}

/** Prüft einen Kurs. Gibt eine Liste von Fehlermeldungen zurück (leer = in Ordnung). */
export function validateCourse(c) {
  const errs = [];
  const where = (s, i) => `${c.id}/${s.id || '?'}${i != null ? ` Frage ${i + 1}` : ''}`;
  if (!c.id || !/^[a-z0-9_-]+$/.test(c.id)) errs.push(`Kurs-id ungültig: ${c.id}`);
  if (!c.name) errs.push(`${c.id}: name fehlt`);
  const ids = new Set((c.stations || []).map(s => s.id));
  for (const [doc, name] of [['guide', 'Wanderführer'], ['qa', 'Q&A-Vorbereitung']]) {
    const h = c[doc] || '';
    for (const m of h.matchAll(/src="bilder\/([^"]+)"/g)) if (!(c.bilder || []).includes(m[1])) errs.push(`${c.id} ${name}: Bild ${m[1]} fehlt in bilder/`);
    for (const m of h.matchAll(/data-weg="([^"]*)"/g)) if (!ids.has(m[1])) errs.push(`${c.id} ${name}: Wegpunkt ${m[1]} gibt es nicht`);
    if (h && !/<section[^>]*>\s*<h2/.test(h)) errs.push(`${c.id} ${name}: Kapitel als <section><h2>…</h2>…</section> schreiben`);
  }
  ids.clear();
  const ue = new Set(); // Übungen aus dem Übungsblatt: [id, Nummer, Titel], id je Kurs eindeutig (Schlüssel im Lernstand)
  for (const s of c.stations || []) for (const u of s.ue || []) {
    if (!Array.isArray(u) || u.length !== 3 || !u.every(x => typeof x === 'string' && x)) errs.push(`${where(s)}: Übung ${JSON.stringify(u)} als [id, Nummer, Titel] schreiben`);
    else if (ue.has(u[0])) errs.push(`${where(s)}: Übung ${u[0]} doppelt`);
    else ue.add(u[0]);
  }
  for (const s of c.stations || []) {
    if (!s.id || ids.has(s.id)) errs.push(`${where(s)}: Stations-id fehlt oder doppelt`);
    ids.add(s.id);
    if (!s.name) errs.push(`${where(s)}: name fehlt`);
    for (const m of (s.lesson || '').matchAll(/src="bilder\/([^"]+)"/g)) if (!(c.bilder || []).includes(m[1])) errs.push(`${where(s)}: Bild ${m[1]} fehlt in bilder/`);
    if (!Array.isArray(s.qs) || !s.qs.length) { errs.push(`${where(s)}: keine Fragen (qs)`); continue; }
    s.qs.forEach((q, i) => {
      const w = where(s, i);
      if (!TYPES.includes(q.t)) errs.push(`${w}: unbekannter Typ ${q.t}`);
      if (!q.q) errs.push(`${w}: Fragetext q fehlt`);
      if (!q.x) errs.push(`${w}: Erklärung x fehlt`);
      if (q.t === 'mc' && (!Array.isArray(q.a) || q.a.length < 2 || new Set(q.a).size !== q.a.length)) errs.push(`${w}: a braucht mind. 2 verschiedene Antworten`);
      else if (q.t === 'mc' && !s.frei && q.a[0].length > 1.5 * Math.max(...q.a.slice(1).map(x => x.length))) errs.push(`${w}: richtige Antwort ${(q.a[0].length / Math.max(...q.a.slice(1).map(x => x.length))).toFixed(1)}-mal so lang wie die längste falsche (höchstens 1,5), verrät sich`);
      if (q.t === 'karte' && (typeof q.b !== 'string' || !q.b.trim())) errs.push(`${w}: karte braucht eine Rückseite b`);
      if (q.t === 'tf' && typeof q.v !== 'boolean') errs.push(`${w}: v muss true/false sein`);
      if (q.t === 'match') {
        if (!Array.isArray(q.p) || q.p.length < 2 || q.p.some(p => !Array.isArray(p) || p.length !== 2)) errs.push(`${w}: p braucht Paare`);
        else if (new Set(q.p.map(p => p[0])).size !== q.p.length || new Set(q.p.map(p => p[1])).size !== q.p.length) errs.push(`${w}: doppelte Begriffe in p`);
      }
      if (q.t === 'bin' && (!q.l || !q.r || !Array.isArray(q.it) || q.it.some(x => ![0, 1].includes(x[1])))) errs.push(`${w}: l, r und it [[text, 0|1]] nötig`);
      if (q.t === 'ord' && (!Array.isArray(q.it) || q.it.length < 2 || new Set(q.it).size !== q.it.length)) errs.push(`${w}: it braucht mind. 2 verschiedene Einträge`);
      if (q.t === 'num') {
        const f = q.f || [[q.e || 'Ergebnis', q.v]];
        if (!f.length || f.some(p => !Array.isArray(p) || p.length !== 2 || typeof p[1] !== 'number')) errs.push(`${w}: num braucht v (Zahl) oder f [[Bezeichnung, Zahl], ...]`);
        if (q.tol != null && !(q.tol >= 0)) errs.push(`${w}: tol muss >= 0 sein`);
      }
      if (q.t === 'tap') {
        // z: [[Bezeichnung, x, y, Breite, Höhe, 1 = richtig | 0], ...] in viewBox-Einheiten; Mindestgröße 40 (28 pt auf dem iPhone)
        const z = Array.isArray(q.z) ? q.z : [];
        if (!q.img || !q.vb) errs.push(`${w}: tap braucht ein SVG-Bild (img) mit viewBox`);
        if (z.some(r => !Array.isArray(r) || r.length !== 6 || typeof r[0] !== 'string' || r.slice(1, 5).some(v => typeof v !== 'number') || ![0, 1].includes(r[5]))) errs.push(`${w}: z braucht [[Bezeichnung, x, y, Breite, Höhe, 0|1], ...]`);
        else {
          if (!z.some(r => r[5]) || !z.some(r => !r[5])) errs.push(`${w}: z braucht mindestens eine richtige (1) und eine falsche (0) Zone`);
          if (new Set(z.map(r => r[0])).size !== z.length) errs.push(`${w}: doppelte Bezeichnungen in z`);
          z.forEach(([l, x, y, b, h]) => {
            if (b < 40 || h < 40) errs.push(`${w}: Zone „${l}“ kleiner als 40 × 40`);
            if (q.vb && (x < 0 || y < 0 || x + b > q.vb[0] || y + h > q.vb[1])) errs.push(`${w}: Zone „${l}“ ragt aus dem Bild`);
          });
          z.forEach((a, i) => z.slice(i + 1).forEach(o => { if (a[1] < o[1] + o[3] && o[1] < a[1] + a[3] && a[2] < o[2] + o[4] && o[2] < a[2] + a[4]) errs.push(`${w}: Zonen „${a[0]}“ und „${o[0]}“ überlappen`); }));
        }
      }
      if (q.img && !(c.bilder || []).includes(q.img)) errs.push(`${w}: Bild ${q.img} fehlt in bilder/`);
      if (JSON.stringify(q).includes(' · ')) errs.push(`${w}: mittiger Punkt als Trenner (bitte Komma)`);
    });
  }
  return errs;
}

