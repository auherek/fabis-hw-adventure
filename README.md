# Fabians Hot Wheels Adventure

3D-Fahrspiel im Browser: mit Spielzeugautos frei über Straßen und durch die Landschaft fahren.

Starten: auf dem Mac `Spiel starten.command` doppelklicken, sonst `npm start` und die angezeigte Adresse öffnen (braucht Node.js). Ein Doppelklick auf index.html reicht nicht, der Browser lädt Module nur über einen Webserver. Ein Build ist nicht nötig.

Tests: `npm test`. Screenshots: einmalig `npm install`, dann `npm run shots`.

Weiterarbeiten: [CLAUDE.md](CLAUDE.md) (Regeln und Technik), [PLAN.md](PLAN.md) (Phasen und Ideen), [TESTPLAN.md](TESTPLAN.md).

| Taste | Wirkung |
|---|---|
| Pfeiltasten oder WASD | Gas, Bremse und rückwärts, lenken |
| Leertaste | driften |
| R | zurück auf die Straße |
| C / H / M / Esc | Kamera / Hupe / Ton / Garage |

Auf Tablet und Handy erscheinen Tasten auf dem Bildschirm.

## Dateien

- js/autos.js: Baupläne und Fahrwerte der Autos (hier kommen neue Autos dazu)
- js/autobau.js: macht aus einem Bauplan ein 3D-Auto
- js/aufdrucke.js: Muster und Schriftzüge auf den Autos
- js/gelaende.js: Höhen, Straßenverlauf, See, Rampen (nur Rechnung)
- js/fahren.js: Fahrphysik und Zusammenstöße (nur Rechnung)
- js/welt.js: sichtbare Landschaft, Dorf, Bäume, Himmel
- js/klang.js: Motor, Reifen, Hupe (im Browser erzeugt)
- js/main.js: Ablauf, Eingabe, Kamera, Anzeige. Mit `#test` an der Adresse zeichnet das Spiel nur auf Abruf (`window.spiel`), für automatische Screenshots
- lib/: three.js 0.188 (MIT-Lizenz)
- fotos/: Fotos der echten Autos, siehe fotos/LIESMICH.md
- tests/: Tests für Gelände und Fahrphysik; tools/shots.mjs: Screenshots im Browser
