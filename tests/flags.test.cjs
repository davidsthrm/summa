// Flaggen der Welt: alle Flaggen darstellbar, Namenserkennung, beide Richtungen, Speed-Quiz, Fortschritt.
const { check, done, open, shot, answer, playAll, gameOver } = require('./helpers.cjs');
(async () => {
  const { browser, page, errors } = await open();
  check(await page.evaluate(() => FLAGS.length) === 197, '197 Staaten');
  const broken = await page.evaluate(async () => { const bad = []; for (const f of FLAGS) { const i = new Image(); i.src = flagURL(f.c); try { await i.decode(); if (!i.naturalWidth) bad.push(f.c); } catch (e) { bad.push(f.c); } } return bad; });
  check(broken.length === 0, 'alle Flaggen darstellbar ' + broken.join(','));
  const cases = [['de', 'deutschlnd', 'ok'], ['us', 'USA', 'ok'], ['ci', 'Elfenbeinküste', 'ok'], ['gb', 'Großbritannien', 'ok'], ['iq', 'Iran', 'no'], ['iq', 'Irak', 'ok'],
    ['cd', 'Kongo', 'part'], ['kr', 'Korea', 'part'], ['ne', 'Nigeria', 'no'], ['at', 'Austria', 'ok'], ['ml', 'Malta', 'no'], ['ie', 'Island', 'no'], ['is', 'Island', 'ok'],
    ['zm', 'Gambia', 'no'], ['gm', 'Gambja', 'ok'], ['at', 'Australien', 'no'], ['sz', 'Swasiland', 'ok'], ['nl', 'Holland', 'ok']];
  const got = await page.evaluate(cs => cs.map(([c, a]) => gradeFlag({ code: c }, a).v), cases);
  cases.forEach(([c, a, want], i) => check(got[i] === want, `Flagge ${c}: „${a}“ → ${got[i]} (erwartet ${want})`));
  const near = await page.evaluate(() => ({ td: FBY.td.near.slice(0, 3), no: FBY.no.near.slice(0, 3) }));
  check(near.td.includes('ro') && near.no.includes('is'), 'Ablenker sind Verwechslungskandidaten (Tschad→Rumänien, Norwegen→Island)');
  await page.goto('file://' + require('./helpers.cjs').FILE + '#/kurs/flaggen'); await page.waitForTimeout(200);
  check(/von 197 Flaggen sicher/.test(await page.textContent('.unitbar.big')), 'Fortschritt „x von 197 Flaggen sicher“ sichtbar');
  // vier Runden Europa: beide Fragerichtungen
  const kinds = new Set();
  for (let r = 0; r < 4; r++) { await page.click('[data-act="play"][data-s="europa"]');
    for (let k = 0; k < 20; k++) { if (await gameOver(page)) break; kinds.add(await page.evaluate(() => (G.isFree ? 'frei' : G.fv))); await answer(page, false); }
    await page.click('[data-res="close"]'); }
  check(kinds.has('name') && kinds.has('pick'), 'beide Richtungen kommen vor: ' + [...kinds].join(', '));
  check(await page.evaluate(() => cQs(course('flaggen')).filter(q => S.q[q.id] && S.q[q.id].b >= 1).length) >= 46, 'Runden decken alle Europa-Flaggen ab');
  await shot(page, 'flaggen');
  // Speed-Quiz
  await page.click('[data-act="boss"]'); let sheet = false;
  for (let k = 0; k < 25; k++) { if (await gameOver(page)) break; await answer(page, k < 2); sheet = sheet || (await page.evaluate(() => document.querySelector('#sheet').classList.contains('show'))); }
  await page.waitForTimeout(250);
  check(!sheet && /von 20/.test(await page.textContent('.result h2')), 'Speed-Quiz: 20 Flaggen ohne Feedback');
  check(errors.length === 0, 'keine JS-Fehler ' + errors.join(' | '));
  await browser.close(); done();
})();
