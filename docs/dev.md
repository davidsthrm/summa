# dev notes

The app is German, and so are the code comments, test output and the content format.

## run it

```bash
npm ci
npx playwright install chromium
npm run build     # dist/Summa.html (offline file) and dist/site/ (hosted app)
npm test          # content check, free-text grading, flags, sync merge, service worker, fonts
npm run check     # both
```

Open `dist/Summa.html` with a double click. Progress lives in the browser's local storage; Profil → Sichern and Laden move it between devices.

## layout

| path | what |
|---|---|
| `app-legacy/app.html` | the whole app, one file, vanilla JS; the build fills in courses, flags, fonts and images |
| `tools/build.mjs` | builds `dist/Summa.html` (images and fonts inlined, pure ASCII so Safari reads local files right) and `dist/site/` (manifest, icons, service worker) |
| `tools/content.mjs` | reads and checks a course; the format is in `content/README.md` |
| `content/bwl/` | business basics, a demo course written for this repo (general knowledge, no lecture material) |
| `content/flaggen/flags.json` | the flags course, generated (`tools/flags/README.md`) |
| `functions/`, `shared/merge.js` | optional sync for the hosted app: Cloudflare Pages Functions behind Cloudflare Access, progress in D1 |
| `tests/` | Playwright and Node tests against `dist/Summa.html` |
| `docs/assets/` | README images and their generator |

## add a course

A course is a folder `content/<id>/` with `kurs.yaml` and one Markdown file per waypoint in `stationen/`, optionally a guide in `zusammenfassung.md` and figures in `bilder/`. Every folder with a `kurs.yaml` is built. Format and question types: `content/README.md`; `content/bwl/` is a complete example. Then `npm run check`.

## demo on github pages

`.github/workflows/pages.yml` builds the app and publishes `dist/Summa.html` as `index.html`; `dist/` is not committed. It needs Settings → Pages → Source: GitHub Actions. The offline file never syncs, also when served over https.

## hosted app with sync (optional)

`dist/site/` goes to a Cloudflare Pages project behind Cloudflare Access. Variables: `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, `HAUPT_EMAILS` (who gets the main app), `AUSGABEN` as `mail=name` pairs for separate editions (`ausgabe:` in `kurs.yaml`); D1 binding `DB`. Email addresses live in Cloudflare only, never in the repo.

## images

```bash
npm run build
node docs/assets/make-assets.mjs   # hero, three sketches, demo loop; the GIF needs Python 3 with Pillow
```

## where this repo comes from

The engine is developed in a private repository together with the lecture-based courses. `tools/public-sync.mjs` there copies the engine, the flags course and the tests that run without lecture content into this repo. Files that exist only here (README, NOTICE, docs, Pages workflow, the business demo course) are never touched by it.
