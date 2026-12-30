# Fabians Hot Wheels Adventure

3D-Fahrspiel im Browser: mit Spielzeugautos frei über Straßen und durch die Landschaft fahren.

Starten: auf dem Mac `Spiel starten.command` doppelklicken, sonst `npm start` und die angezeigte Adresse öffnen (braucht Node.js). Ein Doppelklick auf index.html reicht nicht, der Browser lädt Module nur über einen Webserver. Ein Build ist nicht nötig.

Tests: `npm test`. Screenshots: einmalig `npm install`, dann `npm run shots`.

Weiterarbeiten: [CLAUDE.md](CLAUDE.md) (Regeln und Technik), [PLAN.md](PLAN.md) (Phasen und Ideen), [TESTPLAN.md](TESTPLAN.md).

| Taste | Wirkung |
|---|---|
| Pfeiltasten oder WASD | Gas, Bremse und rückwärts, lenken |
| Umschalt oder Enter | Superboost zünden |
| E | Talent des Autos einsetzen |
| F | Flugzeugflügel kaufen (10 Sterne) |
| Leertaste | driften |
| Pfeil hoch/runter in der Garage | Welt wählen |
| R | zurück auf die Straße |
| C / H / M / Esc | Kamera / Hupe / Ton / Garage |

Im Flug: Gas steigt, Bremse sinkt. Auf Tablet und Handy erscheinen Tasten auf dem Bildschirm.

Sammeln: Blitze geben Superboosts, 10 Sterne ebenfalls. Für 10 Sterne gibt es ein Paar Flugzeugflügel zu kaufen, selten liegt eines auf der Straße. Damit wird der nächste Rampensprung zum Flug, bis zu drei Paare machen ihn länger. In der Luft verlängern goldene Ringe den Flug (jeder weitere etwas weniger), blaue beschleunigen, Gewitterwolken kosten Zeit und Ballons werfen nach oben. Der Looping steht auf der orangen Rennbahn.

Welten: Land, Stadt, Weltraum, Wüste, Winter, Achterbahn, Wolkenland, Unter Wasser, Dinoland, Bonbonland, Kinderzimmer, Spukland und Pirateninsel, wählbar in der Garage. Das Straßennetz ist überall gleich, Landschaft und Fahrgefühl sind verschieden.

Talente (E), danach laden sie einige Sekunden auf:

| Auto | Talent | Wirkung |
|---|---|---|
| Blauer Van | Sternenmagnet | zieht Sterne und Blitze an |
| Roter Flitzer | Raketenstart | Schub ohne Superboost |
| Gelbe Katze | Katzensprung | springt aus dem Stand |
| Bat-Jeep | Nachtflug | hebt ohne Rampe und Flügel ab |
| Blaues Monster | Riesenwuchs | walzt Bäume und Häuser um |
| Graues Cabrio | Tarnkappe | fährt durch Häuser hindurch |
| Schwarzer Renner | Donnerschlag | fällt alle Bäume ringsum, Häuser bekommen Risse |
| Roter Blitz | Blitzsprung | ist plötzlich weiter vorn |
| Kraxler | Kletterkralle | rast über Wiesen und Berge |
| Schleckermobil | Eiszauber | fährt übers Wasser |

Unterwegs: drei lange Tunnel mit Abzweigungen im Berg (hupen gibt ein Echo, man kann auch oben über den Hügel fahren), Kristallhöhle und Kristallstollen mit je einer Schatztruhe, Feuerreifen hinter jeder der acht Rampen. Pfeilflächen auf der Straße geben in Pfeilrichtung Schwung (grün) und bremsen in Gegenrichtung (rot). Dazu Kartonwände, Fässer, Kegel-Slalom, Abrissbirnen, Drehkreuze und Trampoline. Tunnel und Höhlen sind auf der Karte eingezeichnet.

Stafetten auf der Panoramastraße: Das Tempo auf dem Schild halten, dann kommt man durch alle Abrissbirnen oder Stampfer. Abseits der Straßen liegen drei Geheimnisse, die auf keiner Karte stehen. (Für Eltern: Orte in `GEHEIM` in `js/gelaende.js`.)

Bäume: Wer einen Baum anfährt, wirft ihn um und wird etwas langsamer. Später wächst er nach.

Kamera: C schaltet zwischen hinter dem Auto, weit weg, ganz nah und Ich-Sicht am Steuer um.

Tauchen: Im See fährt das Auto unter Wasser weiter, solange die Luft reicht (15 Sekunden). Luftblasen füllen sie auf, jede einmal je Tauchgang. Ist sie leer, geht es zurück auf die Straße. In der Unterwasserwelt gibt es keine Luftgrenze, Lava setzt sofort zurück.

Achterbahn: In der gleichnamigen Welt führt ein Tor (gelber Punkt auf der Karte) auf die Schienen. Gas macht schneller, Bremse langsamer, R steigt aus.

Häuser: Wer gegen ein Haus, die Scheune oder die Windmühle fährt, macht Risse hinein. Nach drei bis fünf Treffern stürzt es ein, mit Schwung geht es schneller. Nach einer Minute steht es wieder.

## Dateien

- js/autos.js: Baupläne und Fahrwerte der Autos (hier kommen neue Autos dazu)
- js/autobau.js: macht aus einem Bauplan ein 3D-Auto
- js/aufdrucke.js: Muster und Schriftzüge auf den Autos
- js/gelaende.js: Höhen, Straßenverlauf, See, Rampen (nur Rechnung)
- js/fahren.js: Fahrphysik und Zusammenstöße (nur Rechnung)
- js/sammeln.js: Plätze, Vorrat und Nachwachsen der Sammelstücke (nur Rechnung)
- js/luft.js: Himmelsrunde mit Ringen, Wolken und Ballons (nur Rechnung)
- js/talente.js: Name, Dauer und Ladezeit der Talente
- js/muster.js: Oberflächen wie Ziegel, Holz, Gras (berechnet); js/oberflaeche.js bringt sie auf die Körper
- js/gewoelbe.js: Tunnel und Höhle, js/parcours.js: Feuerreifen, Pfeilflächen und alle Hindernisse (nur Rechnung); js/tunnelbau.js zeichnet Tunnel, Reifen und Umfahrbares, js/hindernisbild.js Pfeile und Bewegtes
- js/stafette.js: Stafetten mit Solltempo, js/kette.js: geheime Kettenreaktionen (nur Rechnung); js/kettenbild.js zeichnet sie und das veränderte Auto
- js/baeume.js: umfallende Bäume (nur Rechnung)
- js/tauchen.js: Luftblasen im See; js/bahn.js: Verlauf der Achterbahn (beides nur Rechnung)
- js/haeuser.js: Schaden, Risse und Trümmer der Häuser (nur Rechnung), js/abriss.js zeichnet sie
- js/themen.js: die Welten als Daten (hier kommen neue Welten dazu)
- js/formen.js: Pflanzen und kleine Körper; js/deko.js: Schaustücke, Tiere, Schnee und Blasen
- js/dinge.js: Sammelstücke, Himmelsrunde, Flügel und Flammen sichtbar machen
- js/welt.js: sichtbare Landschaft, Dorf, Bäume, Himmel
- js/klang.js: Motor, Reifen, Hupe (im Browser erzeugt)
- js/main.js: Ablauf, Eingabe, Kamera, Anzeige. Mit `#test` an der Adresse zeichnet das Spiel nur auf Abruf (`window.spiel`), für automatische Screenshots
- lib/: three.js 0.188 (MIT-Lizenz)
- fotos/: Fotos der echten Autos, siehe fotos/LIESMICH.md
- tests/: Tests für Gelände und Fahrphysik; tools/shots.mjs: Screenshots im Browser
