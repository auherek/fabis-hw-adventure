# Testplan: Fabians Hot Wheels Adventure

Stand: 29.12.2026, Phase 4d

## 1. Automatische Prüfungen

Vor jedem Commit ausführen.

- `npm test` (Node, rund 10 Sekunden, mehrere Dateien gleichzeitig): Steigung und Lage der Straßen, Lenkrichtung, Bremsen und Rückwärtsfahren, Stillstand, Hindernisse, See. Für **jedes** Auto: Sprung über jede Rampe Looping aus beiden Richtungen, Flug mit Flügeln und eine Runde Ringstraße per Autopilot (nie länger als 3 Sekunden neben der Straße). `welten.test.js` wiederholt Runde, Rampen und Looping für jedes Auto in jeder Welt.
- `npm run shots` (Browser, rund 40 Sekunden, einzelne Gruppen mit `npm run shots -- momente handy`, einmalig vorher `npm install`): lädt das Spiel, meldet JavaScript-Fehler, prüft, dass das Auto in der echten Spielschleife losfährt, und legt Bilder in `tools/shots/` ab. Nutzt das installierte Chrome, sonst `npx playwright install chromium`.

Die Bilder selbst muss jemand ansehen, am schnellsten `_autos.png`, `_orte.png`, `_momente.png`, `_haus.png`, `_welten.png`, `_bildschirme.png` und je Fotoauto `_vergleich-….png`:

- Räder stehen auf dem Boden, nichts Dunkles ragt durch die Karosserie, Streifen und Scheiben sitzen richtig
- Kein Gras auf der Fahrbahn, keine flackernden Flächen an Kreuzungen
- Titel, Tasten und Karte überlappen sich nicht

## 2. Von Hand

Was die Automatik nicht sieht. Der Reihe nach abhaken, Abweichungen unten unter „Befunde“ eintragen.

**Geräte:** R = Rechner, T = Tablet, H = Handy.

### 2.1 Start

- [ ] 2.1.1 (R, T, H) Garage erscheint nach wenigen Sekunden, Auto dreht sich flüssig
- [ ] 2.1.2 Autos mit den Pfeilen wechseln, Werte ändern sich, die Auswahl ist nach Neuladen noch da
- [ ] 2.1.3 (R) Pfeiltasten und Enter bedienen die Garage

### 2.2 Fahren

- [ ] 2.2.1 (R) Gas, Bremse, rückwärts, lenken, driften fühlen sich gut an, auch bei Höchsttempo
- [ ] 2.2.2 (T, H) Gas und Lenken gleichzeitig mit zwei Daumen, keine Taste bleibt hängen, die Seite zoomt und scrollt nicht
- [ ] 2.2.3 Kind kommt ohne Hilfe zurecht: Dorf, Ringstraße, Rampe
- [ ] 2.2.4 Alle drei Rampen: Sprung klappt, Landung wirkt glaubwürdig, Luftzeit wird gemeldet
- [ ] 2.2.5 Gegen Haus, großen Stein und an den Weltrand fahren: Auto prallt ab und bleibt nicht stecken
- [ ] 2.2.18 Mehrmals gegen Haus, Scheune und Windmühle fahren: Risse sind zu sehen, Ton passt, Einsturz macht Spaß und ruckelt nicht (T, H)
- [ ] 2.2.19 Durch die Trümmer fahren, wegfahren, nach einer Minute zurückkommen: Haus steht wieder
- [ ] 2.2.6 In den See fahren: Auto taucht, Luftbalken ist verständlich, Blasen helfen, Herausfahren klappt; ohne Luft zurück auf die Straße
- [ ] 2.2.7 Im steilen Gelände anhalten und wieder anfahren

### 2.2a Sammeln, Boost, Looping, Fliegen

- [ ] 2.2.8 Blitz und Sterne einsammeln: Anzeige zählt mit, Ton passt, nach einer Weile sind sie wieder da
- [ ] 2.2.9 Boost zünden: spürbar schneller, Auto bleibt lenkbar; (T, H) auch mit einem Finger auf „Gas“
- [ ] 2.2.10 Looping mit Schwung aus beiden Richtungen, Kamera zeigt ihn gut und kommt ruhig zurück
- [ ] 2.2.11 Looping zu langsam: Auto rollt zurück oder fällt, danach geht es normal weiter
- [ ] 2.2.12 Flügel kaufen (Taste F oder Knopf, 10 Sterne) und über die Rampe: Flug beginnt von selbst, lenken, steigen und sinken sind verständlich, Landung klappt überall
- [ ] 2.2.14 Durch die Ringe fliegen: gut zu treffen, Zeitbalken wächst, Blau beschleunigt, Töne steigen an
- [ ] 2.2.17 Der Flug endet spürbar, das Ausgleiten ist verständlich und nicht frustrierend
- [ ] 2.2.15 Gewitterwolke und Ballon: Wirkung ist verständlich und macht Spaß
- [ ] 2.2.16 Räder im Looping stehen sichtbar auf der Bahn
- [ ] 2.2.13 Kind findet Looping und Flügel ohne Hilfe

### 2.2b Welten

- [ ] 2.2.20 Alle dreizehn Welten in der Garage durchblättern: Wechsel geht schnell, nichts flackert (R, T, H)
- [ ] 2.2.21 In jeder Welt eine Runde fahren und einmal fliegen: läuft flüssig, vor allem Stadt und Unter Wasser (T, H)
- [ ] 2.2.22 Fahrgefühl passt: Weltraum hüpft, Winter rutscht, Eissee ist befahrbar, Achterbahn-Straßen machen Spaß
- [ ] 2.2.23 Karte ist auch in hellen Welten gut lesbar

- [ ] 2.2.24 Unter Wasser: See ohne Luftgrenze; Dinoland: Lava setzt zurück
- [ ] 2.2.25 Achterbahn: Tor ist über den gelben Punkt auf der Karte zu finden, Fahrt macht Spaß, niemandem wird schwindlig
- [ ] 2.2.26 Spukland ist hell genug und nicht zu gruselig

- [ ] 2.2.27 Baum anfahren: fällt in Fahrtrichtung um, Ton passt, Auto fährt weiter; im Wald ruckelt nichts (T, H)
- [ ] 2.2.28 Ich-Sicht (Kamera viermal wechseln): Lenkrad dreht richtig herum, niemandem wird schwindlig

- [ ] 2.2.29 Talent jedes Autos mit E und (T, H) mit dem runden Knopf auslösen: Wirkung ist verständlich, der Ring zeigt Dauer und Aufladen
- [ ] 2.2.30 In jeder Welt dicht an ein Haus fahren: Muster ist scharf, nicht verzerrt und flimmert beim Fahren nicht
- [ ] 2.2.31 (T, H) Laden dauert nicht störend länger, das Fahren bleibt flüssig
- [ ] 2.2.32 Durch alle drei Tunnel, ihre Abzweigungen und beide Höhlen fahren, alle Kameras: Kamera bleibt drinnen, Hupe hallt, oben drüberfahren geht
- [ ] 2.2.33 Feuerreifen und Kartonwände auf mehreren Straßen ausprobieren, Schatz in beiden Höhlen finden
- [ ] 2.2.34 Pfeilflächen in beide Richtungen überfahren: Grün und Rot sind verständlich, die Bremse ist nicht zu hart
- [ ] 2.2.35 Fässer, Slalom, Abrissbirne, Drehkreuz und Trampolin: machbar, witzig, man bleibt nirgends hängen
- [ ] 2.2.37 Von der Abrissbirne treffen lassen, alle Kameras: Überschlag sieht gut aus, danach geht es normal weiter
- [ ] 2.2.38 Beide Stafetten aus beiden Richtungen: Schild, Ampeln und Zieltempo sind verständlich, mit etwas Übung schaffbar (auch per Touch)
- [ ] 2.2.39 Alle drei Geheimnisse finden und auslösen: Kamera zeigt die Maschine gut, Finale klappt, das Auto wird danach wieder normal
- [ ] 2.2.36 Einmal ganz um die Panoramastraße: läuft flüssig, die kleine Karte ist noch lesbar (T, H)

### 2.3 Anzeige und Ton

- [ ] 2.3.1 Pfeil auf der Karte zeigt in Fahrtrichtung und stimmt mit der Straße überein
- [ ] 2.3.2 Alle vier Kameras, die Kamera taucht nicht in Hügel oder Häuser ein
- [ ] 2.3.3 Motor, Reifen, Hupe je Auto und Stummschalten; Lautstärke angenehm
- [ ] 2.3.4 (T, H) Ton kommt nach „Losfahren“ (auf iPhone und iPad auch mit Stummschalter prüfen)

### 2.4 Geräte

- [ ] 2.4.1 (T, H) Läuft flüssig, auch im Dorf und im Wald; Gerät wird nicht zu heiß
- [ ] 2.4.2 (T, H) Hochkant und quer, Drehen während der Fahrt
- [ ] 2.4.3 (T, H) App wechseln und zurück: Spiel läuft weiter, keine hängende Taste
- [ ] 2.4.4 Safari, Chrome und Firefox

### 2.5 Neues Auto nach Fotos (je Auto)

- [ ] 2.5.1 Neben das Foto gehalten: Umriss, Farbe und Räder passen
- [ ] 2.5.2 Fabian erkennt es ohne Hinweis

## Befunde

| Datum | Punkt | Gerät | Beschreibung | Stand |
|---|---|---|---|---|
| 29.12.2026 | – | – | Bisher nur automatisch und über Screenshots geprüft (Chromium mit Software-Grafik). Bildrate und Ton sind auf echten Geräten noch ungeprüft | offen |
| 29.12.2026 | 2.1 | R (Mac) | Spiel startet lokal, die drei Fotoautos sehen gut aus. Fahren, Ton, Tablet und Handy noch nicht zurückgemeldet | in Ordnung |
| 29.12.2026 | 2.2.10 | R (Mac) | Kamera im Looping gut. Räder schienen durch die Bahn | behoben, bitte noch einmal ansehen |
