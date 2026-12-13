# Inhaltsformat

Jeder Kurs ist ein Ordner: `kurs.yaml` plus eine Markdown-Datei pro Station in `stationen/`.
Die Reihenfolge der Stationen folgt dem Dateinamen (`01-…`, `02-…`).

## kurs.yaml
```yaml
id: km                      # kurz, nur a-z, 0-9, - und _
name: Wissensmanagement
kind: pruefung              # pruefung | interesse | spass | archiv
thema: Daten und KI         # Gruppe im Fundus (Mathematik und Statistik, Informatik und Programmierung, Daten und KI,
                            # Recht und Sicherheit, Management und Organisation)
semester: 4                 # Etikett am Kurs im Fundus
color: '#ff5a1f'
exam: '2026-12-02'          # optional, aktiviert Rückwärtsplan und Generalprobe
examInfo: Kurztest
desc: Ein Satz, worum es geht.
boss: { n: 20, time: 600, label: Kurztest-Simulation }
prep: { e20: 4, seci: 5 }   # optional: Fragen je Station in der Generalprobe
quellen: [Skript, Eigene Notizen]
ausgabe: gub                # optional: nur in der eigenen Ausgabe (npm run build -- --ausgabe gub), nicht in Davids App
```

## Station (`stationen/07-seci.md`)
```markdown
---
id: seci
name: SECI & Wissensspirale
sub: Nonaka & Takeuchi, Ba
tags: [Kap. 5, Problemzone]        # Kap. X wird angezeigt, „Problemzone“ wird gewichtet, „Zusatz“ fliegt aus der Generalprobe
qs:
  - t: mc                           # erste Antwort ist richtig und Musterantwort für Freitext
    q: Welche Phase macht implizites Wissen explizit?
    a: [Externalisierung, Sozialisation, Kombination, Internalisierung]
    x: Metaphern und Konzepte machen Bauchgefühl besprechbar.
  - t: tf
    q: Sozialisation lässt sich gut über ein Wiki abbilden.
    v: false
    x: Sozialisation braucht gemeinsame Erfahrung am physischen Ort.
  - t: match                        # [Begriff, Beschreibung]; im Freitext wird der Begriff abgefragt
    q: Ordne zu.
    p:
      - [Sozialisation, implizit → implizit]
      - [Externalisierung, implizit → explizit]
    x: Das Herz des Modells.
  - t: bin                          # 0 = links, 1 = rechts
    q: Implizit oder explizit?
    l: Implizit
    r: Explizit
    it:
      - [Teamkultur, 0]
      - [Projekthandbuch, 1]
    x: …
  - t: ord
    q: Bring die SECI-Phasen in Reihenfolge.
    it: [Sozialisation, Externalisierung, Kombination, Internalisierung]
    x: …
---
<div class="lc"><h3>Crashkurs-Abschnitt</h3><p>Text mit <b>Fettdruck</b>.</p>
<div class="donkey"><b>Eselsbrücke</b>Merksatz</div></div>
```

Wichtig: **neue Fragen hinten anhängen** (der Fortschritt hängt an der Position). Danach `npm run check`.
