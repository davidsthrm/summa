---
id: kosten
name: Kosten und Gewinnschwelle
sub: Fixkosten, Deckungsbeitrag, Break-even
qs:
  - t: mc
    q: Welche Kosten sind fix?
    a: [Miete der Lagerhalle, Rohstoffe je Stück, Verpackung je Stück, Versand je Paket]
    x: Fixkosten fallen unabhängig von der Menge an, etwa Miete, Gehälter, Versicherungen. Material, Verpackung und Versand steigen mit jeder Einheit.
  - t: bin
    q: Fixe oder variable Kosten?
    l: fix
    r: variabel
    it:
      - [Miete, 0]
      - [Gehalt der Buchhaltung, 0]
      - [Versicherung des Gebäudes, 0]
      - [Material je Stück, 1]
      - [Verpackung je Stück, 1]
      - [Provision je verkauftem Stück, 1]
    x: Fixe Kosten hängen an der Zeit, variable an der Menge.
  - t: mc
    q: Was ist der Stückdeckungsbeitrag?
    a:
      - Preis minus variable Stückkosten
      - Preis minus gesamte Stückkosten
      - Umsatz minus Fixkosten
      - Umsatz minus Gesamtkosten
    x: db = p − k<sub>v</sub>. Er zeigt, was jedes Stück zur Deckung der Fixkosten beiträgt.
  - t: mc
    q: Wie berechnet man die Break-even-Menge?
    a:
      - Fixkosten geteilt durch Stückdeckungsbeitrag
      - Fixkosten geteilt durch Verkaufspreis
      - Gesamtkosten geteilt durch Verkaufspreis
      - variable Kosten geteilt durch Stückdeckungsbeitrag
    x: An der Gewinnschwelle decken die Deckungsbeiträge genau die Fixkosten, also x<sub>BE</sub> = K<sub>f</sub> / (p − k<sub>v</sub>).
  - t: tf
    q: Mit steigender Menge sinken die Fixkosten je Stück.
    v: true
    x: Fixkostendegression. Die Fixkosten verteilen sich auf mehr Stück, k<sub>f</sub> = K<sub>f</sub> / x sinkt.
  - t: mc
    q: Wo liegt die kurzfristige Preisuntergrenze?
    a:
      - bei den variablen Stückkosten
      - bei den gesamten Stückkosten
      - bei den fixen Stückkosten
      - beim Preis der Konkurrenz
    x: Kurzfristig fallen die Fixkosten ohnehin an. Jeder Preis über k<sub>v</sub> bringt einen positiven Deckungsbeitrag. Langfristig muss der Preis die gesamten Stückkosten decken.
  - t: tap
    q: In welchem Mengenbereich macht das Unternehmen Gewinn? Tippe ihn an.
    img: kosten-breakeven-tippen.svg
    alt: Umsatzgerade und Kostengerade über der Menge von 0 bis 1.000 Stück, die Kostengerade beginnt bei 12.000 Euro, beide schneiden sich bei 600 Stück
    z:
      - [Bereich links des Schnittpunkts, 64, 40, 188, 240, 0]
      - [Bereich rechts des Schnittpunkts, 260, 40, 124, 240, 1]
    x: Rechts vom Schnittpunkt liegt die Umsatzgerade über der Kostengeraden, dort entsteht Gewinn. Links davon decken die Deckungsbeiträge die Fixkosten noch nicht.
  - t: ord
    q: Rechne vom Umsatz zum Gewinn. Bring die Schritte in Reihenfolge.
    it: [Umsatz, variable Kosten abziehen, Deckungsbeitrag, Fixkosten abziehen, Gewinn]
    x: Deckungsbeitragsrechnung, einstufig. Umsatz − variable Kosten = Deckungsbeitrag, Deckungsbeitrag − Fixkosten = Gewinn.
  - t: karte
    q: Break-even-Menge
    b: x<sub>BE</sub> = K<sub>f</sub> / (p − k<sub>v</sub>)
    x: Fixkosten geteilt durch den Stückdeckungsbeitrag. Beispiel 12.000 € / (50 € − 30 €) = 600 Stück.
---
<div class="lc"><h3>Fix und variabel</h3>
<ul><li><b>Fixkosten (K<sub>f</sub>):</b> unabhängig von der Menge, etwa Miete, Gehälter, Versicherungen.</li>
<li><b>Variable Kosten (K<sub>v</sub> = k<sub>v</sub>⋅x):</b> steigen mit jeder Einheit, etwa Material, Verpackung, Provision.</li>
<li><b>Gesamtkosten:</b> K = K<sub>f</sub> + k<sub>v</sub>⋅x. <b>Umsatz:</b> U = p⋅x.</li>
<li><b>Fixkostendegression:</b> mehr Stück → weniger Fixkosten je Stück.</li></ul></div>
<div class="lc"><h3>Deckungsbeitrag und Gewinnschwelle</h3>
<p>Stückdeckungsbeitrag db = p − k<sub>v</sub> → Deckungsbeitrag DB = db⋅x → Gewinn G = DB − K<sub>f</sub>.</p>
<p><b>Gewinnschwelle (Break-even):</b> x<sub>BE</sub> = K<sub>f</sub> / (p − k<sub>v</sub>). Beispiel: K<sub>f</sub> = 12.000 €, p = 50 €, k<sub>v</sub> = 30 € → db = 20 € → <b>600 Stück</b>.</p>
<img src="bilder/kosten-breakeven.svg" alt="Umsatz und Kosten über der Menge: die Geraden schneiden sich bei 600 Stück und 30.000 Euro, links davon Verlust, rechts Gewinn">
<div class="vs"><div class="hd b">kurzfristige Preisuntergrenze</div><div class="hd b">langfristige Preisuntergrenze</div>
<div class="r">variable Stückkosten k<sub>v</sub></div><div class="r">gesamte Stückkosten k<sub>f</sub> + k<sub>v</sub></div></div>
<div class="donkey"><b>Eselsbrücke</b>Jedes verkaufte Stück trägt seinen Deckungsbeitrag den Berg der Fixkosten hinauf. Oben ist die Gewinnschwelle.</div></div>
