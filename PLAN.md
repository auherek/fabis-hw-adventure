# Plan: Fabians Hot Wheels Adventure

Stand: 30.12.2026. Jede Phase ergibt eine lauffähige Version, die einzeln committet wird.

## Ziele

Vorgabe:

1. Ein im Web spielbares 3D-Spiel, in dem man mit Autos über Straßen und durch eine Landschaft fährt.
2. Die Fahrzeuge werden nach Fotos echter Spielzeugautos modelliert.
3. Später kommen spannende und witzige Elemente dazu.

## Übersicht

| Phase | Inhalt | Stand |
|---|---|---|
| 1 | Grundspiel: Welt, Fahrphysik, drei Platzhalter-Autos, Garage, Touch, Ton | fertig, Gerätetest offen |
| 2 | Drei echte Autos nach Fotos: Blauer Van, Roter Flitzer, Gelbe Katze | fertig, Aussehen abgenommen, Namen offen |
| 3 | Weitere echte Autos, Platzhalter ersetzen oder behalten | geplant |
| 4a | Sammeln, Superboost, Fliegen, Looping, fünf neue Straßen | fertig, Praxistest offen |
| 4b | Himmelsrunde: Ringe, Gewitterwolken, Ballons, Flügel stapeln | fertig, Praxistest offen |
| 4c | Häuser bekommen Risse und stürzen ein | fertig, Praxistest offen |
| 4d | Zehn Welten | fertig, Praxistest offen |
| 4e | Weitere spannende und witzige Elemente | Ideensammlung, Auswahl offen |
| 4j bis 4l | Tunnel mit Abzweigungen, Höhlen, größere Welt, Pfeilflächen, viele Hindernisse, Stafetten, geheime Kettenreaktionen | fertig, Praxistest offen |
| 5 | Feinschliff | Ideensammlung |
| 6 | Verkehr, mehr Autos, Flügelstufen, Grafik, Schaden und Ersatzteile, Quests | vorgemerkt |

## Phase 1: Grundspiel

- [x] Landschaft 900 × 900 m mit Bergen als Rand, See, Dorf, Scheune, Windmühle
- [x] Ringstraße (rund 2 km), Dorfstraße, Feldweg, drei Sprungrampen
- [x] Fahrphysik mit Driften, Sprüngen, Zusammenstößen, Zurücksetzen aus dem See
- [x] Autos aus Bauplänen: Roter Blitz (Sportwagen), Kraxler (Monstertruck), Schleckermobil (Eiswagen), mit unterschiedlichen Fahrwerten
- [x] Garage, Karte, Tacho, drei Kameras, Hupe, Motorgeräusch
- [x] Tastatur und Touch-Tasten
- [ ] Auf echtem Tablet und Handy prüfen (TESTPLAN.md, Abschnitte 2 bis 5)

## Phase 2: Echte Autos nach Fotos

- [x] Drei Autos fotografiert
- [x] Baukasten erweitert: Räder vorn und hinten verschieden groß, Mulde zwischen Kotflügeln, Aufdrucke, frei geformte Teile (`platte`, `schlauch`)
- [x] Van, Flitzer und Katze gebaut und mit den Fotos verglichen (`npm run shots`, `_vergleich-…`)
- [x] Aussehen abgenommen: Die Ähnlichkeit reicht (29.12.2026)
- [ ] Namen aussuchen (bisher die Ordnernamen)

Ziel ist ein erkennbarer, leicht vereinfachter Nachbau, kein exakter 3D-Scan.

## Phase 4a: Sammeln, Fliegen, Looping (29.12.2026)

- [x] Blitze: Superboost, bis zu drei auf Vorrat, einer zum Start, selbst zünden
- [x] Sterne: je 10 gesammelte ein Superboost
- [x] Flügel: Der nächste Rampensprung wird für 9 Sekunden zum lenkbaren Flug, danach sanftes Gleiten
- [x] Looping auf der orangen Rennbahn, aus beiden Richtungen, zu langsam = zurückrollen oder herunterfallen
- [x] Neue Straßen: Rennbahn, Seestraße, Ostufer, Bergstraße, Waldweg (zusammen 4,3 km)
- [ ] Mit Fabian ausprobieren: Flugdauer, Boost-Stärke, Zahl der Sterne (Werte: `BOOST`, `FLUG` in `fahren.js`, `STERNE_…` in `sammeln.js`)

## Phase 4b: Himmelsrunde (29.12.2026)

- [x] Flügel stapeln: bis zu drei Paare, Flug dauert 9, 14 oder 19 Sekunden; mehr Flügel auch auf den Straßen
- [x] 31 Ringe als geschlossene Runde hinter allen drei Rampen: Gold verlängert den Flug, Blau beschleunigt
- [x] Gewitterwolken kosten Flugzeit und Tempo, Ballons werfen nach oben
- [x] Zielhilfe für die Höhe, automatisches Umkehren am Weltrand
- [x] Rückmeldung „Kamera im Looping gut, Räder scheinen durch die Bahn“: Räder stehen jetzt auf der Bahn
- [x] Kein endloser Flug: Jeder weitere Ring bringt weniger Zeit, nach 45 Sekunden ist in jedem Fall Schluss (perfekter Flug: 27 bis 39 Sekunden)
- [x] Flugzeugflügel mit Propellern statt Federflügeln
- [x] Flügel mit Sternen kaufen: 10 Sterne je Paar, Taste F oder Knopf; einzelne liegen noch auf den Straßen, vor den Rampen nicht mehr
- [ ] Mit Fabian ausprobieren: Preis (`FLUEGEL_PREIS`), Flugdauer (`FLUG`, `RING.schwund`)

## Phase 4c: Häuser zum Umfahren (29.12.2026)

- [x] Jeder Rumms gegen ein Haus macht Risse, die mehr und länger werden; das Haus wackelt und steht schief
- [x] Nach fünf Treffern stürzt es ein, ab rund 58 km/h zählt ein Treffer doppelt (`ABRISS` in `haeuser.js`)
- [x] Gilt auch für Scheune und Windmühle; Trümmer fliegen weg, wenn man hindurchfährt
- [x] Nach einer Minute steht das Haus wieder, sobald das Auto 40 m weg ist
- [ ] Mit Fabian ausprobieren: Zahl der Treffer, Wiederaufbau

## Phase 4d: Welten (29.12.2026)

- [x] Zehn Welten, in der Garage wählbar: Land, Stadt, Weltraum, Wüste, Winter, Achterbahn, Wolkenland, Unter Wasser, dazu als eigene Ideen Dinoland und Bonbonland
- [x] Jede mit eigenem Relief, Himmel, Licht, Straßenbelag, Pflanzen, Gebäuden, Schaustücken und teils Wetter
- [x] Fahrgefühl: wenig Schwerkraft im Weltraum, in den Wolken und unter Wasser, rutschiger Winter mit befahrbarem Eissee, wellige Straßen in der Achterbahn-Welt
- [x] Sterne, Boosts und Flügel bleiben beim Wechsel erhalten
- [ ] Mit Fabian ausprobieren: Lieblingswelten, Bildrate auf Tablet und Handy

Straßennetz, Rampen und Looping sind in allen Welten gleich. Weitere Ideen: Ritterland; eigene Strecken je Welt.

## Vier weitere Fotoautos (29.12.2026)

- [x] Bat-Jeep, Blaues Monster, Graues Cabrio, Schwarzer Renner nach den Fotos gebaut; damit zehn Autos
- [x] Fledermaus-Zeichen selbst entworfen, keine Markenlogos übernommen
- [x] Blauer Van: Aufdruck „SB-1“ am Heck (Wunsch, eigener Entwurf)
- [x] Graues Cabrio: Frontscheibe gewölbt und niedriger (gechoppt)
- [x] Graues Cabrio: breite schwarze Linien und große, unregelmäßig überlappende Dreiecke mit schmalem Rand auf Seiten, Haube und Heck (Wunsch, nicht auf dem Foto)
- [ ] Graues Cabrio: Foto von links fehlt, linke Seite ist gespiegelt
- [ ] Mit Fabian vergleichen: Umriss, Farben (Fotos sind bei wenig Licht entstanden)

## Phase 4f: Tauchen, Achterbahn, drei Welten (29.12.2026)

- [x] Autos heißen wie die Fotoordner (Vorgabe)
- [x] Im See taucht das Auto statt zurückgesetzt zu werden: 15 Sekunden Luft, sieben Blasen geben je 5 Sekunden (jede einmal je Tauchgang), Sterne auf dem Grund (`LUFT` in `fahren.js`, `tauchen.js`)
- [x] Unterwasserwelt ohne Luftgrenze; Lava im Dinoland setzt weiter zurück, der Eissee im Winter bleibt befahrbar
- [x] Achterbahn zum Mitfahren (`bahn.js`): Tor am See, zwei Überschläge, Landung auf der Wiese
- [x] Neue Welten: Kinderzimmer, Spukland, Pirateninsel
- [ ] Mit Fabian ausprobieren: Luftvorrat, Kamera auf der Achterbahn, ob das Spukland zu gruselig oder zu dunkel ist

## Phase 4g: Bäume fällen, Ich-Sicht (29.12.2026)

- [x] Angefahrene Bäume, Palmen, Kakteen, Buntstifte und Lutscher kippen in Fahrtrichtung um und wachsen nach 45 Sekunden nach, sobald das Auto weg ist (`BAUM` in `baeume.js`)
- [x] Vierte Kamera: Ich-Sicht mit Lenkrad, auch im Looping, unter Wasser und auf der Achterbahn
- [ ] Mit Fabian ausprobieren: Wird in der Ich-Sicht jemandem schwindlig? Bremsen Bäume genug?

## Phase 4h: Talente (29.12.2026)

- [x] Jedes der zehn Autos hat ein eigenes Talent (`talente.js`), Taste E oder runder Knopf, danach lädt es wieder auf; Anzeige in der Garage
- [x] Van: Sternenmagnet, Roter Flitzer: Raketenstart, Katze: Katzensprung, Bat-Jeep: Nachtflug, Blaues Monster: Riesenwuchs, Cabrio: Tarnkappe, Schwarzer Renner: Donnerschlag, Roter Blitz: Blitzsprung, Kraxler: Kletterkralle, Schleckermobil: Eiszauber
- [ ] Mit Fabian ausprobieren: Passt jedes Talent zum Auto? Dauer und Ladezeit (`dauer`, `laden`)

## Phase 4i: Oberflächen (29.12.2026)

- [x] 22 berechnete Muster mit Relief (`muster.js`): Putz, Ziegel, Naturstein, Holz, Dachziegel, Stroh, Blech, Lehm, Fels, Gras, Sand, Asphalt und mehr
- [x] Jede Welt hat eigene Fassaden, Dächer, Böden und Beläge (Feld `muster` in `themen.js`), auch Pflanzen, Steine und große Schaustücke
- [x] Fensterkreuze, Fensterbänke, Türknauf, Schornsteinkappe, spiegelnde Scheiben
- [ ] Ladezeit und Bildrate auf echten Tablets und Handys prüfen

## Phase 4j: Unterwegs mehr erleben (29.12.2026)

- [x] Zwei Tunnel auf der Ringstraße und eine Kristallhöhle mit Schatz am Waldweg (`gewoelbe.js`), innen dunkler mit Lampe, Hupe mit Echo, oben überfahrbar
- [x] Feuerreifen hinter allen Rampen, zwei neue Rampen (Seestraße, Rennbahn), Kartonwände (`parcours.js`)
- [x] Turbo-Fläschchen auf allen Straßen (in 4k durch Pfeilflächen ersetzt)
- [x] Rückmeldung: Die Höhle ist hell genug, mehr Hindernisse und längere Tunnel gewünscht

## Phase 4k: Größere Welt, Abzweigungen, Pfeilflächen (30.12.2026)

- [x] Welt 1200 × 1200 m statt 900 × 900 m, sechs neue Straßen: Panoramastraße außen herum (3 km), Kristallstollen, Stollenweg, Klippenweg, Passstraße, Südstraße
- [x] Drei lange Tunnel (rund 210 bis 300 m) mit je einer Abzweigung im Berg; der Kristallstollen ist eine zweite Höhle mit eigener Truhe
- [x] Pfeilflächen statt Fläschchen: animiert, fest am Boden, mit den Pfeilen Schwung (grün), dagegen Bremse (rot)
- [x] Neue Hindernisse: Fässer, Kegel-Slalom, Abrissbirnen, Drehkreuze, Trampoline, mehr Kartonwände
- [x] Drei weitere Rampen mit Feuerreifen und eine zweite Himmelsrunde über der Panoramastraße
- [x] Boden in Kacheln, damit nur gezeichnet wird, was im Blick ist
- [ ] Auf Tablet und Handy prüfen: rund ein Drittel mehr Zeichenaufrufe und ein Viertel mehr Dreiecke als vor Phase 4j
- [x] Rückmeldung umgesetzt: Die Abrissbirne schleudert das Auto mit Überschlag weg, das Drehkreuz lässt sich wie eine Drehtür aufdrücken und bremst nicht mehr
- [ ] Mit Fabian ausprobieren: Bremsen die roten Pfeile zu stark? Fliegt man bei der Abrissbirne weit genug?

## Phase 4l: Stafetten und Geheimnisse (30.12.2026)

- [x] Zwei Stafetten auf der Panoramastraße (`stafette.js`): fünf Abrissbirnen bei 70 km/h, fünf Stampfer bei 50 km/h. Grüne Welle aus beiden Richtungen, Schild, Ampeln, Zieltempo am Tacho, Tipp nach einem Treffer, 8 Sterne
- [x] Drei geheime Kettenreaktionen abseits der Straßen (`kette.js`): versteckte Platte, Domino, Kugelbahn, Wippe mit Glocke, Aufzug. Finale: Katapult, Regenbogenlack (60 s), Schrumpfstrahl (45 s). 15 Sterne beim ersten Mal, das Gerät merkt sich die Funde
- [ ] Mit Fabian ausprobieren: Findet man die Geheimnisse? Stafetten zu leicht oder zu schwer?
- Ideen für weitere Geheimnisse: Riesenräder, goldenes Auto, Geheimtür im Fels, Musikstraße, Ufo

## Phase 4e: Ideen (noch nicht entschieden)

- Steilkurven und zweiter Looping
- Umwerfbare Heuballen
- Kühe auf der Straße, die muhen und ausweichen
- Mit Sternen auch neue Autos oder Lackfarben kaufen, Sterne über den Spielstart hinaus behalten
- Riesenfön
- Zeitrennen auf der Ringstraße, Geisterauto der besten Runde
- Sprungwertung: Weite und Luftzeit
- Zu zweit am geteilten Bildschirm

## Phase 5: Ideen für den Feinschliff

- Grafik automatisch vereinfachen, wenn ein Gerät ruckelt
- Gamepad
- Installierbar und offline spielbar
- Tageszeiten und Wetter, Bremsspuren

## Phase 6: Vorgemerkt für später (Vorgabe vom 30.12.2026)

Noch nicht begonnen, Reihenfolge offen.

1. **Verkehr:** Weitere Fahrzeuge fahren zufällig herum und parken vor den Häusern.
2. **Mehr Fahrzeuge**, auch ausgefallene.
3. **Flügel je Stufe:** Die Stufen der Flügel sehen unterschiedlich aus, gegebenenfalls eigens je Fahrzeug.
4. **Realistischere Grafik** insgesamt.
5. **Schaden und Ersatzteile:** Bei Kollisionen kann das Fahrzeug Schaden nehmen. Dann muss man zum Beispiel Ersatzteile auf der Karte finden, eventuell mit Hinweis-Items, die bei der Suche helfen.
6. **Weitere Quests**, die das Spiel interessant machen.

## Entscheidungen

| Datum | Entscheidung | Grund |
|---|---|---|
| 29.12.2026 | three.js ohne Build | wie bei den anderen Projekten: einfach zu starten und zu ändern |
| 29.12.2026 | Eigene, einfache Fahrphysik statt Physik-Bibliothek | gutmütiges Spielzeug-Gefühl, klein, in Node testbar |
| 29.12.2026 | Autos aus Bauplänen statt fertiger 3D-Dateien | lassen sich von Fotos abmessen, kleine Dateien, leicht zu ändern |
| 29.12.2026 | Aufdrucke im Code nachzeichnen, ohne Hot-Wheels-Logo | scharf aus der Nähe, keine Fotos und keine Markenlogos im Spiel |
| 29.12.2026 | Sterne sind die Währung, Flügel kosten 10 Sterne, kein Endlosflug | Vorgabe; Sammeln bekommt einen Zweck |
| 29.12.2026 | Eingestürzte Häuser stehen nach einer Weile wieder | sonst ist das Dorf schnell leer |
| 29.12.2026 | Alle Welten teilen sich ein Straßennetz | Rampen, Looping, Ringe und Sterne sind so überall geprüft und fahrbar |
| 29.12.2026 | Welt aus fester Zufallssaat | immer gleiche Landschaft, keine großen Dateien |
| 30.12.2026 | Pfeilflächen fest auf der Straße statt Turbo-Fläschchen | Vorgabe; wer rechts fährt, wird schneller, auf der Gegenspur bremsen die Pfeile |
| 30.12.2026 | Tunnelwände werden gerechnet statt aus Kästen gebaut | nur so passen Abzweigungen; das Bild wird an derselben Form beschnitten |
| 29.12.2026 | Name „Fabians Hot Wheels Adventure“ | Vorgabe; bei öffentlicher Veröffentlichung umbenennen (Marke) |

## Offene Fragen

- Was aus Phase 6 oder 4e zuerst?
- Auf welchem Gerät wird hauptsächlich gespielt?
- Bleiben die drei Platzhalter-Autos im Spiel?
