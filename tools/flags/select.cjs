// Liest die Länderdaten (nur JSON) und wählt alle souveränen Staaten: UN-Mitglieder + Vatikan, Palästina, Kosovo, Taiwan.
const fs = require('fs'), path = require('path');
const P = process.argv[2];
const C = JSON.parse(fs.readFileSync(path.join(P, 'world-countries-5.1.0/package/countries.json'), 'utf8'));
const extra = new Set(['VA', 'PS', 'XK', 'TW']);
const sel = C.filter(c => c.unMember || extra.has(c.cca2));
const flagDir = path.join(P, 'flag-icons-7.6.0/package/flags/4x3');
let size = 0, missing = [];
const station = c => {
  if (c.region === 'Europe') return 'europa';
  if (c.region === 'Africa') return 'afrika';
  if (c.region === 'Oceania') return 'ozeanien';
  if (c.region === 'Americas') return c.subregion === 'South America' ? 'suedamerika' : 'nordamerika';
  if (c.region === 'Asia') return ['Western Asia', 'Central Asia'].includes(c.subregion) ? 'westasien' : 'ostasien';
  return 'sonst';
};
const out = sel.map(c => {
  const code = c.cca2.toLowerCase(), f = path.join(flagDir, code + '.svg');
  if (!fs.existsSync(f)) missing.push(code); else size += fs.statSync(f).size;
  const de = c.translations && c.translations.deu || {};
  return { code, n: de.common || c.name.common, off: de.official || '', en: c.name.common, alt: c.altSpellings || [], st: station(c), sub: c.subregion };
});
const by = {}; out.forEach(o => by[o.st] = (by[o.st] || 0) + 1);
console.log('Länder:', out.length, '| je Station:', JSON.stringify(by), '| fehlende Flaggen:', missing, '| SVG-Größe:', (size / 1024).toFixed(0), 'KB');
fs.writeFileSync(process.argv[3], JSON.stringify(out));
