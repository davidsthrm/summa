---
id: rechtsformen
name: Rechtsformen
sub: Haftung, Mindestkapital, Organe
qs:
  - t: mc
    q: Wie hoch ist das Mindeststammkapital einer GmbH?
    a: ["25.000 €", "50.000 €", "12.500 €", "100.000 €"]
    x: "GmbH: mindestens 25.000 € Stammkapital, bei der Anmeldung muss mindestens die Hälfte (12.500 €) eingezahlt sein."
  - t: mc
    q: Wer haftet in einer KG nur bis zur Höhe seiner Einlage?
    a: [der Kommanditist, der Komplementär, der Geschäftsführer, der Prokurist]
    x: Die KG hat mindestens einen Komplementär, der unbeschränkt haftet, und mindestens einen Kommanditisten, dessen Haftung auf die Einlage beschränkt ist.
  - t: bin
    q: Personengesellschaft oder Kapitalgesellschaft?
    l: Personengesellschaft
    r: Kapitalgesellschaft
    it:
      - [GbR, 0]
      - [OHG, 0]
      - [KG, 0]
      - [GmbH, 1]
      - [AG, 1]
      - [UG (haftungsbeschränkt), 1]
    x: Bei Personengesellschaften haftet mindestens ein Gesellschafter persönlich. Kapitalgesellschaften sind juristische Personen, es haftet das Gesellschaftsvermögen.
  - t: match
    q: Ordne die Organe der AG ihren Aufgaben zu.
    p:
      - [Vorstand, leitet die Gesellschaft]
      - [Aufsichtsrat, bestellt und überwacht den Vorstand]
      - [Hauptversammlung, Versammlung der Aktionäre]
    x: Der Vorstand leitet, der Aufsichtsrat bestellt und überwacht ihn, die Hauptversammlung der Aktionäre wählt die Vertreter der Anteilseigner in den Aufsichtsrat und beschließt über den Gewinn.
  - t: tf
    q: In einer OHG haften alle Gesellschafter unbeschränkt, auch mit ihrem Privatvermögen.
    v: true
    x: "OHG: alle Gesellschafter haften unbeschränkt, unmittelbar und gesamtschuldnerisch, also jeder für die ganze Schuld."
  - t: mc
    q: Welche haftungsbeschränkte Gesellschaft kann man schon mit 1 € Stammkapital gründen?
    a: [Unternehmergesellschaft, Gesellschaft mit beschränkter Haftung, Aktiengesellschaft, Kommanditgesellschaft auf Aktien]
    x: Die Unternehmergesellschaft (haftungsbeschränkt), kurz UG, ist eine GmbH mit geringerem Stammkapital. Sie muss ein Viertel ihres Jahresüberschusses zurücklegen, bis 25.000 € erreicht sind.
  - t: mc
    q: Wie hoch ist das Mindestgrundkapital einer AG?
    a: ["50.000 €", "25.000 €", "100.000 €", "500.000 €"]
    x: "AG: Grundkapital mindestens 50.000 €, aufgeteilt in Aktien."
  - t: tf
    q: Ein Einzelunternehmer haftet nur mit dem Vermögen seines Betriebs.
    v: false
    x: Der Einzelunternehmer haftet unbeschränkt, also auch mit seinem Privatvermögen. Betrieb und Person sind rechtlich nicht getrennt.
---
<div class="lc"><h3>Haftung entscheidet</h3>
<p><b>Personengesellschaft:</b> mindestens ein Gesellschafter haftet persönlich. <b>Kapitalgesellschaft (juristische Person):</b> es haftet das Gesellschaftsvermögen.</p>
<div class="vs"><div class="hd b">Rechtsform</div><div class="hd b">Haftung, Kapital</div>
<div class="r"><b>Einzelunternehmen</b></div><div class="r">Inhaber unbeschränkt, kein Mindestkapital</div>
<div class="r"><b>GbR</b></div><div class="r">alle Gesellschafter unbeschränkt, kein Mindestkapital</div>
<div class="r"><b>OHG</b></div><div class="r">alle unbeschränkt, unmittelbar, gesamtschuldnerisch</div>
<div class="r"><b>KG</b></div><div class="r">Komplementär unbeschränkt, Kommanditist bis zur Einlage</div>
<div class="r"><b>GmbH</b></div><div class="r">Gesellschaftsvermögen, Stammkapital 25.000 €, davon 12.500 € bei Gründung eingezahlt</div>
<div class="r"><b>UG (haftungsbeschränkt)</b></div><div class="r">ab 1 €, ein Viertel des Jahresüberschusses in die Rücklage bis 25.000 €</div>
<div class="r"><b>AG</b></div><div class="r">Gesellschaftsvermögen, Grundkapital 50.000 €</div></div></div>
<div class="lc"><h3>Organe der AG</h3>
<ul><li><b>Vorstand:</b> leitet die Gesellschaft.</li>
<li><b>Aufsichtsrat:</b> bestellt und überwacht den Vorstand.</li>
<li><b>Hauptversammlung:</b> Versammlung der Aktionäre, beschließt über den Gewinn.</li></ul>
<p>GmbH: Geschäftsführer und Gesellschafterversammlung, Gesellschaftsvertrag beim Notar, Eintrag ins Handelsregister.</p>
<div class="donkey"><b>Eselsbrücke</b>Kommanditist kommt mit begrenztem Einsatz, der Komplementär komplett.</div></div>
