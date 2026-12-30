# CLAUDE.md: Fabians Hot Wheels Adventure

Einstieg für jede Folgesitzung, auch mit einem anderen Account. Alles Wichtige steht in diesem Repo, nichts davon nur in einem Chat.

- [README.md](README.md): Start, Tasten, Dateien
- [PLAN.md](PLAN.md): Ziele, Phasen, Entscheidungen, offene Fragen
- [TESTPLAN.md](TESTPLAN.md): automatische Prüfungen und Abhakliste für Geräte
- [fotos/LIESMICH.md](fotos/LIESMICH.md): so werden die echten Autos fotografiert

## Projekt

Im Browser spielbares 3D-Spiel: mit Spielzeugautos über Straßen und durch eine Landschaft fahren. Die Fahrzeuge sollen nach Fotos echter Matchbox- und Hot-Wheels-Autos modelliert werden. Später kommen spannende und witzige Elemente dazu.

## Regeln

- **Sprache:** Alles auf Deutsch: Spieltexte, Doku, Commits und auch Namen im Code (ohne Umlaute: `hoehe`, `strasse`). Im sichtbaren Text typografische Zeichen „ “ ’ … verwenden.
- **Kein Build:** ES-Module direkt im Browser, alle Pfade relativ, keine Laufzeit-Abhängigkeit außer `lib/` (three.js 0.188, unverändert, nicht bearbeiten). `playwright` ist nur für Screenshots da.
- **Rechnung und Darstellung trennen:** `gelaende.js`, `fahren.js`, `autos.js`, `themen.js`, `sammeln.js`, `luft.js`, `tauchen.js`, `bahn.js`, `baeume.js`, `talente.js`, `muster.js`, `gewoelbe.js`, `parcours.js`, `stafette.js`, `kette.js` und `haeuser.js` bleiben ohne Browser und ohne three.js, damit sie in Node testbar sind.
- **Eigene Bilder und Töne:** Texturen und Geräusche werden im Code erzeugt. Fremdes Material nur mit passender Lizenz.
- **Tablet und Handy mitdenken:** Alles muss auch per Touch gehen, Tippflächen mindestens 44 px, viele gleiche Körper über `instanzen()` in `formen.js` zeichnen.
- **Commits nur nach Aufforderung:** Nie eigenständig committen, sondern erst, wenn der Nutzer es sagt.
- **Vor jedem Commit:** `npm test`. Bei sichtbaren Änderungen zusätzlich `npm run shots` und die Übersichten in `tools/shots/` ansehen.
- **Nach jeder Phase:** PLAN.md und TESTPLAN.md nachführen.
- **Name:** „Hot Wheels“ ist eine Marke von Mattel. Privat in Ordnung, vor einer öffentlichen Veröffentlichung umbenennen. Keine Markenlogos nachbauen.
- **Fotos** nicht mit veröffentlichen, sie sind nur Vorlage.

## Technische Fallstricke

- **Achsen:** Meter, y nach oben. Fahrtrichtung bei Gierwinkel `w` ist `(sin w, cos w)` in `(x, z)`. Rechts ist dabei `-x`, rechts lenken macht `w` also **kleiner**. Die Karte ist entsprechend gespiegelt.
- **Höhe:** `hoehe()` enthält Rampen, `bodenHoehe()` nur den Boden. Die Interpolation nutzt dieselbe Dreiecksdiagonale wie das sichtbare Netz in `welt.js`. Wer eine Seite ändert, muss die andere mitziehen.
- **Kreuzungen:** Straßen liegen immer auf `grund(x, z)`, das nur vom Ort abhängt. Deshalb treffen sie sich ohne Sonderfälle auf gleicher Höhe. Neue Straßen nur in `PLAN` in `gelaende.js` eintragen, am Ende (Dorf, Scheune und Looping greifen über die Nummer zu).
- **Sprünge** entstehen von selbst, wenn der Boden schneller abfällt als das Auto. Es gibt keinen eigenen Sprungcode.
- **Looping** fährt nicht über `hoehe()`, sondern auf einer festen Bahn (`#imLooping` in `fahren.js`). `LOOPING` und `loopingSpur()` in `gelaende.js` gelten für Physik und Bild, `loopingLage()` setzt beide Achsen auf die Bahn. Rundherum macht `grund()` das Gelände eben.
- **Fliegen** beginnt nur, wenn das Auto von einer Rampe abhebt und `fluegelBereit` gesetzt ist. Der Vorrat liegt in `Sammlung`, nicht im Fahrzeug, und bleibt beim Autowechsel erhalten. Ringe, Wolken und Ballons regelt `luft.js`; Strecken dort in `RUNDEN`, hinter jeder Rampe muss eine davon in Flugrichtung vorbeiführen.
- **Tauchen** steckt als `tauch` im Fahrzeug, wie `flug`. Ob ein See taucht, zurücksetzt oder frei ist, sagt `umwelt.see` in `themen.js`.
- **Achterbahn:** `Bahn` in `bahn.js` rechnet Runde (Züge) und Weg (Auto) und muss nach `praege()` neu angelegt werden. Kuppen nicht zu spitz machen, sonst kippt die Lage auf den Kopf; der Test zählt die Überschläge.
- **Talente:** Daten in `talente.js`, Wirkung in `nutzeTalent()` und über `this.kraft` in `fahren.js`, Bild in `Kraftbild` (`dinge.js`). In der Fahrphysik `this.boden()` statt `hoehe()` nehmen, sonst trägt der Eiszauber nicht.
- **Tunnel und Höhle:** Das Höhenfeld kennt nur eine Höhe je Ort. Ob ein Auto drinnen oder oben auf dem Hügel ist, entscheidet `Gewoelbe.drin()` nach seiner Höhe. Orte in `PLAN` in `gewoelbe.js`, nicht unter Rampenflügen; der Test fährt alles in beide Richtungen ab. Abzweigungen sind eigene Röhren mit `ast` und `offen`: Das Ende ohne Portal liegt auf der Mitte einer anderen Röhre, die Hauptröhre steht in der Liste davor. Innen gilt die Vereinigung aller Röhren, `wand()` rechnet den Anstoß, `tunnelbau.js` beschneidet die Netze mit `ausserhalb()`. Wer in `main.js` ein `Fahrzeug` anlegt, muss `gewoelbe` setzen.
- **Parcours:** Plätze stehen als Listen `[Straße, Stelle, …]` oben in `parcours.js`; der Test meldet, was im Tunnel, im Sprung oder auf einer Kreuzung steht. Pfeilflächen suchen sich ihre Plätze selbst. Wegschleudern geht über `#schleudre()`; der Überschlag (`wirbel`) ist nur im Bild, die Physik kennt ihn nicht. Alles Flache auf der Straße braucht ein stärkeres `polygonOffset` als die Straßen, sonst verschwindet es darunter.
- **Stafette:** Der Zeitversatz der Tore folgt aus Solltempo und Abstand (`versatz()`). Der Test fährt mit falschem und richtigem Tempo und misst die Quote; wer Takt oder Abstand ändert, sieht dort, ob es noch schaffbar ist.
- **Kettenreaktion:** `kette.js` hält das Auto über `fahrzeug.halt` fest und bewegt es selbst, die Kamera folgt dann `blick()`. Plätze in `GEHEIM` in `gelaende.js`, der Test prüft sie in jeder Welt. Neues Finale: Eintrag in `FINALE`, Aussehen in `Verkleidung` (`kettenbild.js`), dort auch wieder zurücknehmen.
- **Weltgröße:** `GROESSE` und `RAND` in `gelaende.js`; dazu passen die Zahlen für Berge und Meer dort, `orte` in `welt.js`, `platz()` und `zimmer` in `deko.js` und `KARTE` in `main.js`.
- **Oberflächen:** Muster stehen in `muster.js` und müssen sich nahtlos wiederholen (nur ganzzahlige Streckungen, Test prüft es). In `verschmelze()` ist das dritte Feld je Teil der Name des Musters. Ein neuer `ShaderMaterial`-Eingriff gehört nach `oberflaeche.js`; alle Muster liegen in einem Bildstapel, damit keine Zeichenaufrufe dazukommen.
- **Bäume:** Was umfällt, steht mit Höhe in `FAELLT` (`baeume.js`). Das Hindernis trägt dann `baum` mit Netz und Nummer im gemeinsamen Netz.
- **Ich-Sicht:** Die Augenhöhe misst `augenhoehe()` in `main.js` am fertigen Auto, neue Autos brauchen nichts extra.
- **Häuser** haben neben dem Netz einen Bauplan (`bauten` in `welt.js`), aus dem `haeuser.js` Risse und Trümmer berechnet. Wer `hausGeo()` ändert, muss Maße im Bauplan mitziehen. Eingestürzt heißt `hindernis.weg = true`.
- **Welten:** `oeffneWelt()` in `main.js` ruft `praege(T.relief)` auf (formt das eine Höhenfeld um, `LOOPING.y` und `SEE.y` ändern sich mit) und baut dann alles in die Gruppe `boden` neu. Was zur Welt gehört, muss in diese Gruppe, sonst bleibt es beim Wechsel stehen. Nie Höhen beim Laden eines Moduls merken.
- **Touch-Knöpfe** lösen bei `pointerdown` aus, weil `click` ausbleibt, solange ein anderer Finger auf dem Gas liegt.
- **Physik** läuft mit festem Schritt (`SCHRITT`, 1/120 s), unabhängig von der Bildrate.
- **Zufall** beim Weltaufbau immer über `zufall(saat)`, damit die Welt gleich bleibt.
- **Radkästen:** Der Bogen wird aus der Karosserie ausgespart. Die Oberkante im `profil` muss über den Rädern höher liegen als `2 × r + 0,05` (vorn zählt `rVorn`, falls gesetzt).
- **Testmodus:** Mit `#test` an der Adresse zeichnet das Spiel nur auf Abruf (`window.spiel.bilder(n)`).

## Neue Welt

1. Eintrag in `THEMEN` in `js/themen.js` samt `muster`, Felder sind am Dateianfang erklärt.
2. Neue Pflanzen in `FORMEN` (`formen.js`), Schaustücke in `DEKO` (`deko.js`), Haus- und Turmaufbauten in `welt.js`.
3. `npm test` prüft Fahrbarkeit mit jedem Auto, `npm run shots -- welten` macht Bilder und nennt Aufbauzeit und Zeichenaufwand.

## Neues Auto nach Fotos

1. Fotos in `fotos/<name>/` ansehen: links, rechts, vorne, hinten, oben.
2. In der Seitenansicht Umriss, Kabine und Radmitten abmessen und auf rund 4,3 m Länge umrechnen (z = 0 ist die Automitte).
3. Eintrag in `AUTOS` in `js/autos.js` ergänzen, mit `foto: '<name>'` für das Vergleichsbild und eigenem `talent`. Aufbau siehe Kommentar am Dateianfang. Vorbilder: `van` (kantig, mit Anbauplatten), `flitzer` (geschwungen, `mulde` und Aufdrucke), `katze` (Figur aus `schlauch`-Teilen, ohne `profil`). Aufdrucke in Foto-Pixeln in `js/aufdrucke.js` zeichnen.
4. Fehlt eine Form, in `anbau()` in `js/autobau.js` ergänzen.
5. `npm test` prüft jedes Auto automatisch auf Ringstraße und Rampen. Danach `npm run shots` und `tools/shots/_vergleich-<name>.png` ansehen: oben Foto, darunter Modell.

## Online-Fassung

Privates Artifact: https://claude.ai/artifact/R3faFMKChgxNnvEC8VFqVL

- Bei Änderungen dieses Artifact aktualisieren, kein zweites anlegen. Es gehört dem Account, der es angelegt hat. Von einem anderen Account aus ist es eventuell nicht erreichbar: dann neu anlegen und den Link hier ersetzen.
- Hochgeladen werden `index.html`, `css/`, `js/` und `lib/`. Nicht: `fotos/`, `tests/`, `tools/`, die Markdown-Dateien.
- Das Spiel läuft genauso auf jedem anderen Webspace, einfach dieselben Dateien hochladen.
