// Erzeugt flags.json: Name, Aliase, Region, optisch ähnlichste Flaggen (per Pixelvergleich), minifiziertes SVG
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const [, , PKG, SEL, OUT] = process.argv;
const sel = JSON.parse(fs.readFileSync(SEL, 'utf8'));
const dir = path.join(PKG, 'flag-icons-7.6.0/package/flags/4x3');
// Anzeigenamen und zusätzliche deutsche Varianten
const NAME = { cd: 'DR Kongo', cg: 'Republik Kongo', sz: 'Eswatini', ci: 'Elfenbeinküste', us: 'USA', gb: 'Vereinigtes Königreich', va: 'Vatikanstadt', tl: 'Osttimor', mk: 'Nordmazedonien', cv: 'Kap Verde', fm: 'Mikronesien', kn: 'St. Kitts und Nevis', lc: 'St. Lucia', vc: 'St. Vincent und die Grenadinen', st: 'São Tomé und Príncipe' };
const ALIAS = { cd: ['Demokratische Republik Kongo', 'Kongo-Kinshasa'], cg: ['Kongo-Brazzaville'], sz: ['Swasiland'], ci: ["Côte d'Ivoire"], us: ['Vereinigte Staaten', 'Amerika', 'Vereinigte Staaten von Amerika'], gb: ['Großbritannien', 'UK'], ae: ['VAE', 'Emirate'], mm: ['Birma', 'Burma'], tl: ['Timor-Leste'], cv: ['Cabo Verde'], kp: ['Nordkorea'], kr: ['Südkorea'], cz: ['Tschechische Republik'], nl: ['Holland'], va: ['Vatikan'], ba: ['Bosnien'], cf: ['Zentralafrika'], do: ['Dom. Republik'], tw: ['Republik China'], ps: ['Palästinensische Gebiete'], fm: ['Föderierte Staaten von Mikronesien'] };
const minify = s => s.replace(/<\?xml[^>]*>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').replace(/>\s+</g, '><').replace(/(\d+\.\d{2})\d+/g, '$1').trim();
(async () => {
  const flags = sel.map(c => ({ ...c, svg: minify(fs.readFileSync(path.join(dir, c.code + '.svg'), 'utf8')) }));
  const b = await chromium.launch(); const p = await b.newPage();
  const W = 32, H = 24;
  const px = await p.evaluate(async ({ list, W, H }) => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d', { willReadFrequently: true }); const res = {};
    for (const f of list) { const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(f.svg); await img.decode().catch(() => {});
      x.clearRect(0, 0, W, H); x.drawImage(img, 0, 0, W, H); res[f.code] = Array.from(x.getImageData(0, 0, W, H).data); }
    return res; }, { list: flags.map(f => ({ code: f.code, svg: f.svg })), W, H });
  await b.close();
  // Distanz: Pixel-RGB (Layout + Farbe) plus Farbhistogramm (gleiche Farben, andere Anordnung = auch verwechselbar)
  const hist = a => { const h = new Float64Array(27); for (let i = 0; i < a.length; i += 4) h[Math.min(2, a[i] >> 6 >> 0 > 2 ? 2 : (a[i] / 86) | 0) * 9 + Math.min(2, (a[i + 1] / 86) | 0) * 3 + Math.min(2, (a[i + 2] / 86) | 0)]++; const n = a.length / 4; return h.map(v => v / n); };
  const H_ = {}; for (const k in px) H_[k] = hist(px[k]);
  const dist = (a, b) => { let s = 0; const A = px[a], B = px[b]; for (let i = 0; i < A.length; i += 4) { const dr = A[i] - B[i], dg = A[i + 1] - B[i + 1], db = A[i + 2] - B[i + 2]; s += dr * dr + dg * dg + db * db; }
    let h = 0; for (let i = 0; i < 27; i++) h += Math.abs(H_[a][i] - H_[b][i]); return Math.sqrt(s / (A.length / 4)) / 441 + h * 0.35; };
  const codes = flags.map(f => f.code);
  // Bekannte Verwechslungsgruppen (Vorrang vor dem Pixelvergleich)
  const GROUPS = [['no','is','dk','se','fi'],['ro','td','ad','md'],['id','mc','pl','sg'],['au','nz','fj','tv'],['ie','ci','it','mx'],['nl','lu','hr','py','ru'],['co','ec','ve'],['sn','ml','gn','cm'],['si','sk','ru','rs'],['hn','ni','sv','gt'],['jo','ps','sd','kw','ae'],['eg','iq','sy','ye'],['gh','bo','lt','et'],['ht','li'],['at','lv','lb'],['hu','bg','ir','tj'],['cl','us','cu'],['lr','my','us'],['qa','bh'],['jp','bd','pw'],['tr','tn'],['ne','in'],['be','de'],['ar','uy','sv'],['cn','vn'],['ws','tw'],['ga','sl'],['bj','gw'],['dz','pk'],['ug','mw'],['bf','ss','ke'],['ck','au'],['gq','ss'],['cz','ph'],['mv','dz'],['by','md'],['pe','ca','lb'],['ua','ss'],['kh','th'],['mn','me'],['ee','bw'],['to','ge','ch'],['cd','cg','tz','na'],['kp','kr','jp']];
  const curated = {}; GROUPS.forEach(g => g.forEach(c => { curated[c] = [...new Set([...(curated[c] || []), ...g.filter(x => x !== c)])]; }));
  flags.forEach(f => { const auto = codes.filter(c => c !== f.code).map(c => [c, dist(f.code, c)]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
    f.near = [...new Set([...(curated[f.code] || []).filter(c => codes.includes(c)), ...auto])].slice(0, 8); });
  const out = flags.map(f => { const name = NAME[f.code] || f.n;
    const al = [...new Set([f.n, f.off, f.en, ...(ALIAS[f.code] || []), ...f.alt.filter(a => a.length >= 3 && /^[\p{L} .'’-]+$/u.test(a))].filter(a => a && a !== name))];
    return { c: f.code, n: name, a: al, s: f.st, near: f.near, svg: f.svg }; });
  fs.writeFileSync(OUT, JSON.stringify(out));
  const by = Object.fromEntries(out.map(f => [f.c, f]));
  ['td', 'id', 'au', 'ie', 'nl', 'sn', 'no', 'si', 'hn', 'jo', 'de', 'jp', 'ch', 'us', 'cd'].forEach(c => console.log(by[c].n.padEnd(20), '→', by[c].near.slice(0, 5).map(x => by[x].n).join(', ')));
  console.log('Größe JSON:', (fs.statSync(OUT).size / 1024).toFixed(0), 'KB');
})();
