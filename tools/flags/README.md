# Flaggendaten neu erzeugen

`content/flaggen/flags.json` ist generiert. Neu erzeugen (z. B. bei neuer Paketversion):

```bash
mkdir -p /tmp/summa-pkgs && cd /tmp/summa-pkgs
npm pack world-countries@5.1.0 flag-icons@7.6.0
for f in *.tgz; do d="${f%.tgz}"; mkdir -p "$d" && tar -xzf "$f" -C "$d"; done
cd -   # zurück ins Repo
node tools/flags/select.cjs /tmp/summa-pkgs /tmp/summa-pkgs/sel.json
node tools/flags/build_flags.cjs /tmp/summa-pkgs /tmp/summa-pkgs/sel.json content/flaggen/flags.json
```

- `select.cjs` wählt die Staaten (UN-Mitglieder + Vatikan, Palästina, Kosovo, Taiwan) und Regionen.
- `build_flags.cjs` setzt deutsche Namen und Varianten, minifiziert die SVGs und berechnet die **Ablenker**:
  Pixelvergleich aller Flaggen (32×24, Farbe + Anordnung) plus bekannte Verwechslungsgruppen (`GROUPS`), die Vorrang haben.
- Danach `npm run check`; `tests/flags.test.cjs` prüft Darstellung und Namenserkennung.
