---
id: bilanz
name: Bilanz und GuV
sub: Aktiva, Passiva, Erfolg
qs:
  - t: match
    q: "Beschrifte die Bilanz: Was steht an den Ziffern 1 bis 4?"
    img: bilanz-aufbau.svg
    alt: Bilanz als T-Konto, links Aktiva mit den Blöcken 1 und 2, rechts Passiva mit den Blöcken 3 und 4, beide Seiten 500.000 Euro
    p:
      - [Anlagevermögen, Ziffer 1]
      - [Umlaufvermögen, Ziffer 2]
      - [Eigenkapital, Ziffer 3]
      - [Fremdkapital, Ziffer 4]
    x: Aktiva (links) zeigen das Vermögen, oben das langfristige Anlagevermögen, darunter das Umlaufvermögen. Passiva (rechts) zeigen die Herkunft des Kapitals, oben Eigenkapital, darunter Fremdkapital.
  - t: bin
    q: Anlagevermögen oder Umlaufvermögen?
    l: Anlagevermögen
    r: Umlaufvermögen
    it:
      - [Grundstück, 0]
      - [Maschine, 0]
      - [Firmenwagen, 0]
      - [Vorräte, 1]
      - [Forderungen aus Lieferungen, 1]
      - [Bankguthaben, 1]
    x: Anlagevermögen dient dem Betrieb dauerhaft. Umlaufvermögen ist zum Verbrauch, Verkauf oder als Zahlungsmittel da und wechselt laufend.
  - t: mc
    q: Was zeigt die Passivseite der Bilanz?
    a:
      - woher das Kapital stammt
      - wofür das Kapital verwendet wird
      - welche Erträge angefallen sind
      - wie viel Bargeld vorhanden ist
    x: Passiva = Mittelherkunft (Eigenkapital, Fremdkapital). Aktiva = Mittelverwendung (Anlage- und Umlaufvermögen).
  - t: tf
    q: Die Bilanz ist eine Zeitraumrechnung über das ganze Geschäftsjahr.
    v: false
    x: Die Bilanz zeigt Bestände an einem Stichtag. Die Gewinn- und Verlustrechnung (GuV) rechnet über den Zeitraum.
  - t: mc
    q: Wie berechnet man die Eigenkapitalquote?
    a:
      - Eigenkapital geteilt durch Gesamtkapital
      - Eigenkapital geteilt durch Fremdkapital
      - Gewinn geteilt durch Eigenkapital
      - Fremdkapital geteilt durch Gesamtkapital
    x: Eigenkapitalquote = Eigenkapital / Gesamtkapital × 100 %. Gewinn durch Eigenkapital ist die Eigenkapitalrentabilität, Fremdkapital durch Gesamtkapital die Fremdkapitalquote.
  - t: ord
    q: Ordne die Aktivseite wie in der Bilanz, von wenig flüssig zu sehr flüssig.
    it: [Grundstücke, Maschinen, Vorräte, Forderungen, Bankguthaben]
    x: Die Aktivseite ist nach steigender Liquidität geordnet, die Passivseite nach Fristigkeit.
  - t: match
    q: Ordne zu.
    p:
      - [Bilanz, Bestände an einem Stichtag]
      - [GuV, Erträge und Aufwendungen eines Zeitraums]
      - [Jahresüberschuss, Erträge minus Aufwendungen]
    x: Die GuV ermittelt den Erfolg des Jahres. Der Jahresüberschuss erhöht das Eigenkapital in der Bilanz.
  - t: tf
    q: Aktivseite und Passivseite einer Bilanz sind immer gleich groß.
    v: true
    x: Bilanzgleichung. Vermögen = Eigenkapital + Fremdkapital, jedes Vermögensteil ist aus einer Quelle finanziert.
---
<div class="lc"><h3>Aufbau</h3>
<p><b>Bilanz:</b> Bestände an einem Stichtag. <b>Aktiva</b> = Mittelverwendung, <b>Passiva</b> = Mittelherkunft.</p>
<img src="bilder/bilanz-aufbau.svg" alt="Bilanz als T-Konto mit Anlage- und Umlaufvermögen links, Eigen- und Fremdkapital rechts, beide Seiten 500.000 Euro">
<ol><li><b>Anlagevermögen:</b> dauerhaft im Betrieb, etwa Grundstücke, Gebäude, Maschinen, Fahrzeuge.</li>
<li><b>Umlaufvermögen:</b> wechselt laufend, etwa Vorräte, Forderungen, Bankguthaben, Kasse.</li>
<li><b>Eigenkapital:</b> von den Eigentümern, einschließlich einbehaltener Gewinne.</li>
<li><b>Fremdkapital:</b> Schulden, etwa Darlehen, Verbindlichkeiten gegenüber Lieferanten, Rückstellungen.</li></ol>
<p>Aktiva nach steigender Liquidität geordnet, Passiva nach Fristigkeit. <b>Bilanzgleichung:</b> Aktiva = Passiva.</p></div>
<div class="lc"><h3>Bilanz und GuV</h3>
<div class="vs"><div class="hd b">Bilanz</div><div class="hd b">GuV</div>
<div class="r">Stichtag, Bestände</div><div class="r">Zeitraum, Erträge und Aufwendungen</div>
<div class="r">Vermögen und Kapital</div><div class="r">Jahresüberschuss oder Jahresfehlbetrag</div></div>
<p><b>Eigenkapitalquote</b> = Eigenkapital / Gesamtkapital × 100 %. Im Bild: 150.000 € / 500.000 € = 30 %.</p>
<div class="donkey"><b>Eselsbrücke</b>Passiva sagen, woher das Geld kommt, Aktiva, wo es arbeitet.</div></div>
