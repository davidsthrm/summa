// Freitext-Prüfung (alle Kurse außer Flaggen): Musterantworten werden erkannt, falsche Antworten nicht als richtig gewertet.
const { check, done, open } = require('./helpers.cjs');
(async () => {
  const { browser, page, errors } = await open();
  const r = await page.evaluate(() => {
    const km = ALLQ.filter(q => q.t !== 'flag'), out = { selfFail: [], leak: [], free: {}, kmMc: ALLQ.filter(q => q.c === 'km' && q.t === 'mc' && freeSafe(q)).length, hasKm: ALLQ.some(q => q.c === 'km') };
    km.forEach(q => { out.free[q.t] = out.free[q.t] || [0, 0]; out.free[q.t][1]++; if (freeSafe(q)) out.free[q.t][0]++; });
    km.filter(q => q.t === 'mc').forEach(q => { if (verdict(gradeText(q.a[0], q.a[0])) !== 'ok') out.selfFail.push(q.q); });
    km.filter(q => freeSafe(q)).forEach(q => {
      if (q.t === 'mc') q.a.slice(1).forEach(d => { if (verdict(gradeText(q.a[0], d)) === 'ok') out.leak.push(q.id + ': ' + q.q + ' <- ' + d); });
      if (q.t === 'match') q.p.forEach(([t], k) => q.p.forEach(([o], j) => { if (j !== k && verdict(gradeText(t, o)) === 'ok') out.leak.push(t + ' <- ' + o); }));
    });
    const cases = [['Externalisierung', 'externalisirung', 'ok'], ['Std. der Fähigkeiten', 'Fähigkeiten standardisieren', 'ok'], ['Expertokratie', 'Adhokratie', 'no'],
      ['6', 'sechs', 'ok'], ['6', '4', 'no'], ['Sozialisation', 'Kombination', 'no'], ['Wissensbewahrung', 'Bewahrung', 'ok'], ['Search', 'Signals', 'no'],
      ['Maschinenbürokratie', 'Maschinenbuerokratie', 'ok'], ['Technostruktur', 'Hilfsstab', 'no'], ['Externalisierung', 'Internalisierung', 'no'], ['Organisation', 'Interorganisational', 'no']];
    out.cases = cases.map(([e, a, want]) => [a, verdict(gradeText(e, a)), want]);
    return out;
  });
  console.log('Freitext-fähig je Typ [ja, gesamt]:', JSON.stringify(r.free));
  check(r.selfFail.length === 0, `Musterantwort wird immer erkannt (${r.selfFail.length} Ausnahmen)`);
  check(r.leak.length === 0, `keine Fehlwertung in Freitext-Fragen (${r.leak.length})` + (r.leak.length ? ': ' + r.leak.join(' | ') : ''));
  r.cases.forEach(([a, got, want]) => check(got === want, `„${a}“ → ${got} (erwartet ${want})`));
  if (r.hasKm) check(r.kmMc >= 80, `genug MC-Fragen in Wissensmanagement freitextfähig (${r.kmMc})`);
  check(errors.length === 0, 'keine JS-Fehler ' + errors.join(' | '));
  await browser.close(); done();
})();
