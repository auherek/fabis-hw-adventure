// Die Welten: reine Daten. Straßennetz, Rampen und Looping sind überall gleich, alles andere steht hier.
//
// relief:  grund = Hügel, über die auch Straßen führen; huegel = Gelände daneben; berge = Rand der Welt (jeweils Faktor),
//          wellen = Achterbahn-Wellen in Metern, krater = Anzahl, eis = See ist zugefroren und befahrbar,
//          meer = Insel: statt Bergen fällt das Land am Rand ins Meer (Farbe in meer)
// umwelt:  schwerkraft und griff als Faktor, eis = Griff auf dem zugefrorenen See,
//          see = 'tauchen' (Vorgabe, mit Luftvorrat), 'heiss' (zurück auf die Straße) oder 'frei' (einfach hindurchfahren)
// bahn:    Achterbahn zum Mitfahren (bahn.js); sterne = Sternenhimmel
// himmel:  [oben, unten]; nebel: [Farbe, ab, bis]; licht: [Sonne, Stärke, von oben, von unten, Stärke]
// see:     leuchtet = Glut, dick = undurchsichtig und matt (Lava, Schokolade), eis = gefroren, keine = nur die Mulde ohne Wasserfläche
// boden:   Farben; gipfel ab Höhe gipfelAb
// strasse: asphalt [Belag, Linien], erde [Belag, Spur], bahn [Belag, Rand, Linie]; regenbogen = bunte Streifen
// dorf:    art 'giebel' oder 'flach'; hoch = mögliche Traufhöhen; zier = Aufbau; strassen = [Nr., Schritt] zusätzlich zur Dorfstraße
// muster:  Oberflächen aus muster.js: waende (passend zu dorf.waende), dach, halle und turm [Wand, Dach], boden [Fläche, steiler Hang], asphalt und erde
// pflanzen: [Form, Anzahl, Abstand zur Straße, Ort, [kleinste, größte], Farben, Radius als Hindernis]
const GRUEN = { wiese: '#6fb23c', hell: '#a3cc4e', dunkel: '#47902f', fels: '#8d8578', gipfel: '#f6fafc', gipfelAb: 62, ufer: '#e6d49a', saum: '#b7a56c' };
const STRASSE = { asphalt: ['#565a60', '#f4f4ee'], erde: ['#b48a58', '#6ea03c'], bahn: ['#ff6a13', '#1a55c8', '#ffd23c'] };
const TAG = { himmel: ['#2583e0', '#cdeafa'], nebel: ['#cdeafa', 200, 950], licht: ['#fff3d6', 2.6, '#d8efff', '#7d9a4a', 0.9], wolken: '#ffffff' };
const WASSER = { farbe: '#2f9fc4', text: 'Platsch! Achte auf die Luft' };

export const THEMEN = [
  { id: 'land', name: 'Land', punkt: '#6fb23c', ...TAG, relief: {}, umwelt: {}, boden: GRUEN, strasse: STRASSE, see: WASSER, staub: '#c9a873',
    muster: { waende: ['putz', 'ziegel', 'putz', 'holz', 'ziegel', 'holz', 'putz'], dach: 'dachziegel', halle: ['bretter', 'blech'], turm: ['putz', 'dachziegel'], boden: ['gras', 'fels'], asphalt: 'asphalt', erde: 'kies' },
    dorf: { art: 'giebel', name: 'Das Haus', hoch: [3.4, 6], waende: ['#f3e3c0', '#f0b98a', '#cfe0e6', '#f7d774', '#e9a59a', '#dfe7c9', '#ffffff'], daecher: ['#b5482f', '#8e3b2c', '#c96a38', '#5d6470'] },
    halle: { name: 'Die Scheune', wand: '#b23a2a', dach: '#5d6470' }, turm: { name: 'Die Windmühle', wand: '#fbf3e0', dach: '#b5482f', rotor: 'muehle' },
    pflanzen: [['tanne', 750, 4.5, 'wald', [0.8, 1.7], null, 0.4], ['laub', 330, 4.5, 'licht', [0.8, 1.5], null, 0.4], ['busch', 420, 2, '', [0.45, 1]], ['stein', 170, 2.5, '', [0.4, 1.9], null, 0.9], ['blume', 900, 1.2, 'wiese', [0.8, 1.5]]],
    reihe: ['pfosten', 12, 1.2], deko: ['voegel'] },

  { id: 'stadt', name: 'Stadt', punkt: '#7d8894', himmel: ['#3f86cc', '#dfe6ea'], nebel: ['#dfe6ea', 130, 800], licht: ['#ffedd0', 2.5, '#dbe8f5', '#8a8d88', 1], wolken: '#ffffff', relief: { huegel: 0.35, berge: 0.7 }, umwelt: {},
    boden: { ...GRUEN, wiese: '#9ba39b', hell: '#8fb163', dunkel: '#8b9296', saum: '#c6c4bd' }, strasse: { ...STRASSE, asphalt: ['#44484e', '#ffffff'], erde: ['#a9a397', '#8d877c'] }, see: WASSER, staub: '#bdb7aa',
    muster: { waende: ['platten', 'ziegel', 'platten', 'stein', 'ziegel', 'platten', 'putz'], dach: 'kies', halle: ['ziegel', 'blech'], turm: ['platten', 'blech'], boden: ['asphalt', 'fels'], asphalt: 'asphalt', erde: 'kies' },
    dorf: { art: 'flach', name: 'Das Hochhaus', hoch: [9, 14, 19, 26, 32], breit: [11, 14], zier: 'technik', waende: ['#c9d3da', '#d9b99b', '#8fa3b5', '#e6dccb', '#b4694f', '#7f8c99', '#f1efe8'], daecher: ['#5d6470', '#777e87'], scheiben: '#2f6d99', strassen: [[0, 15], [4, 11], [5, 11], [6, 11]] },
    halle: { name: 'Die Feuerwache', wand: '#c8281e', dach: '#4c535c' }, turm: { name: 'Der Fernsehturm', wand: '#e8ebee', dach: '#d23a2e', rotor: 'kugel' },
    pflanzen: [['laub', 260, 4, 'licht', [0.6, 1.1], null, 0.4], ['tanne', 260, 12, 'rand', [0.9, 1.6], null, 0.4], ['busch', 200, 2, '', [0.4, 0.8]], ['kiste', 120, 2.2, '', [0.8, 1.2], ['#d98a2b', '#3d7bd0', '#58a55c'], 0.7]],
    reihe: ['laterne', 14, 1.5, 0.2], deko: ['zeppelin'] },

  { id: 'weltraum', name: 'Weltraum', punkt: '#5b4bb8', himmel: ['#05030f', '#1d1440'], nebel: ['#1d1440', 160, 900], licht: ['#ffffff', 2.8, '#a9a2ff', '#4a3f6b', 0.9], relief: { huegel: 0.8, berge: 0.8, krater: 70 }, umwelt: { schwerkraft: 0.45 },
    boden: { wiese: '#9c96ab', hell: '#b9b3c4', dunkel: '#777189', fels: '#5f5a72', gipfel: '#d9d4ea', gipfelAb: 55, ufer: '#7fe05a', saum: '#6c6680' }, strasse: { asphalt: ['#2c2748', '#3cf0ff'], erde: ['#7b7490', '#5c5672'], bahn: ['#ff6a13', '#7a3cff', '#ffe04a'] }, see: { farbe: '#59e04a', text: 'Iiih, Weltraumschleim! Achte auf die Luft', leuchtet: 0.45, dick: true }, staub: '#b9b3c4',
    muster: { waende: ['platten'], dach: 'platten', halle: ['platten', 'blech'], turm: ['platten', 'glatt'], boden: ['kies', 'fels'], asphalt: 'platten', erde: 'kies' },
    dorf: { art: 'flach', name: 'Die Raumstation', hoch: [3.4, 5], zier: 'kuppel', waende: ['#e9ecf3', '#cfd6e6', '#f4f1ff'], daecher: ['#8a93ab', '#ff7a2e'], scheiben: '#35e0ff' },
    halle: { name: 'Der Hangar', wand: '#c5ccdc', dach: '#ff7a2e' }, turm: { name: 'Die Rakete', wand: '#f4f6fb', dach: '#e5302a', rotor: 'rakete' },
    pflanzen: [['stein', 420, 2.5, '', [0.4, 2.2], ['#8a849c', '#a59fb8'], 0.9], ['kristall', 260, 3, 'wald', [0.7, 1.9], ['#38e0ff', '#c65bff', '#ff5bb0'], 0.7], ['alienpflanze', 220, 2.5, 'licht', [0.7, 1.5], ['#6ff05a', '#ffb03c']]],
    reihe: ['leuchte', 14, 1.2, 0, ['#3cf0ff']], deko: ['planeten', 'ufos'] },

  { id: 'wueste', name: 'Wüste', punkt: '#e3b25c', himmel: ['#3a97dc', '#fbe6bb'], nebel: ['#f8e3ba', 180, 900], licht: ['#ffe9b8', 3, '#ffeccb', '#c79a55', 0.9], wolken: null, relief: { huegel: 1.15 }, umwelt: {},
    boden: { wiese: '#e6bd72', hell: '#f2d392', dunkel: '#d3a052', fels: '#b8733f', gipfel: '#e0a468', gipfelAb: 60, ufer: '#7fb04a', saum: '#d8ae68' }, strasse: { asphalt: ['#8b7f70', '#fff3d6'], erde: ['#c99350', '#a87438'], bahn: STRASSE.bahn }, see: { farbe: '#22b3b8', text: 'Platsch, in die Oase! Achte auf die Luft' }, staub: '#ecca8a',
    muster: { waende: ['lehm'], dach: 'lehm', halle: ['lehm', 'stoff'], turm: ['stein', 'dachziegel'], boden: ['sand', 'fels'], asphalt: 'asphalt', erde: 'sand' },
    dorf: { art: 'flach', name: 'Das Lehmhaus', hoch: [3.4, 4.6, 6], zier: 'zinnen', waende: ['#e2b87c', '#d9a765', '#efd3a4', '#cf955a'], daecher: ['#c08a4e', '#a8713c'], scheiben: '#3d6f86' },
    halle: { name: 'Die Karawanenhalle', wand: '#cf955a', dach: '#2f7fa8' }, turm: { name: 'Der Wüstenturm', wand: '#e8c48c', dach: '#2f9fb8' },
    pflanzen: [['kaktus', 380, 3.5, '', [0.7, 1.6], ['#4f9a4a', '#5fae52'], 0.5], ['palme', 90, 4, 'see', [0.9, 1.4], null, 0.35], ['duerr', 260, 2, '', [0.6, 1.3]], ['stein', 260, 2.5, '', [0.4, 2.1], ['#c98a55', '#b8733f'], 0.9]],
    reihe: null, deko: ['pyramiden', 'kamele'], wetter: null },

  { id: 'winter', name: 'Winter', punkt: '#dcecf7', himmel: ['#6ea6d6', '#e9f2f8'], nebel: ['#e6eff6', 110, 700], licht: ['#fff4e4', 2.1, '#e2effb', '#b9cad8', 1], wolken: '#f4f8fb', relief: { eis: true }, umwelt: { griff: 0.72, eis: 0.3 },
    boden: { wiese: '#eef4f9', hell: '#fbfdff', dunkel: '#d7e5f0', fels: '#8b95a2', gipfel: '#ffffff', gipfelAb: 45, ufer: '#d5e6f2', saum: '#d3dde6' }, strasse: { asphalt: ['#7b858f', '#ffffff'], erde: ['#c9d3dc', '#a9b5c0'], bahn: STRASSE.bahn }, see: { farbe: '#7cc4ea', eis: true }, staub: '#ffffff',
    muster: { waende: ['holz'], dach: 'schnee', halle: ['bretter', 'schnee'], turm: ['holz', 'schnee'], boden: ['schnee', 'fels'], asphalt: 'asphalt', erde: 'schnee' },
    dorf: { art: 'giebel', name: 'Die Skihütte', hoch: [3.4, 6], waende: ['#9a6238', '#7d4c2a', '#b27a48', '#c9402f'], daecher: ['#f7fbff', '#eaf3fa'] },
    halle: { name: 'Die Scheune', wand: '#8c3a28', dach: '#f7fbff' }, turm: { name: 'Die Windmühle', wand: '#d8c4a4', dach: '#f7fbff', rotor: 'muehle' },
    pflanzen: [['schneetanne', 800, 4.5, 'wald', [0.8, 1.7], null, 0.4], ['schneetanne', 160, 4.5, 'licht', [0.7, 1.2], null, 0.4], ['stein', 170, 2.5, '', [0.4, 1.9], ['#b9c6d1'], 0.9], ['schneemann', 45, 3, 'wiese', [0.9, 1.4], null, 0.6], ['schneehaufen', 420, 2, '', [0.5, 1.4]]],
    reihe: ['pfosten', 12, 1.2], wetter: 'schnee' },

  { id: 'achterbahn', name: 'Achterbahn', punkt: '#ff4f8b', himmel: ['#4a7be8', '#ffd9ec'], nebel: ['#ffdfee', 200, 950], licht: ['#fff0dc', 2.6, '#ffe6f5', '#8aa055', 1], wolken: '#fff0f8', relief: { wellen: 3.4, huegel: 0.8 }, umwelt: {}, bahn: true,
    boden: { ...GRUEN, wiese: '#7cc653', hell: '#a8dd62', dunkel: '#58a840', saum: '#f0dba0' }, strasse: { asphalt: ['#ff6a13', '#ffe04a'], erde: ['#2d7be0', '#1a55c8'], bahn: ['#e8322c', '#ffd23c', '#ffffff'] }, see: WASSER, staub: '#ffd9ec',
    muster: { waende: ['bretter', 'holz'], dach: 'stoff', halle: ['bretter', 'dachziegel'], turm: ['holz', 'blech'], boden: ['gras', 'fels'], asphalt: 'asphalt', erde: 'asphalt' },
    dorf: { art: 'giebel', name: 'Die Losbude', hoch: [3.4], waende: ['#ff5a8a', '#ffd23c', '#38b6ff', '#7ed957', '#b47aff', '#ff8a3c'], daecher: ['#ffffff', '#e8322c', '#2d7be0'] },
    halle: { name: 'Die Geisterbahn', wand: '#6a3aa8', dach: '#2a1f4a' }, turm: { name: 'Das Riesenrad', wand: '#ffffff', dach: '#e8322c', rotor: 'riesenrad' },
    pflanzen: [['laub', 260, 4.5, 'licht', [0.8, 1.3], null, 0.4], ['tanne', 300, 4.5, 'rand', [0.8, 1.6], null, 0.4], ['luftballons', 130, 2.5, '', [0.9, 1.4], ['#ff4f6b', '#ffd23c', '#38b6ff']], ['busch', 260, 2, '', [0.45, 1]], ['blume', 600, 1.2, 'wiese', [0.8, 1.5]]],
    reihe: ['fahne', 12, 1.3, 0, ['#ff4f6b', '#ffd23c', '#38b6ff', '#7ed957']], deko: ['achterbahn'], wetter: 'konfetti' },

  { id: 'wolken', name: 'Wolkenland', punkt: '#bfe3ff', himmel: ['#4f9df0', '#eaf6ff'], nebel: ['#eaf6ff', 150, 850], licht: ['#fff2e0', 2.3, '#ffffff', '#cfe0ff', 1.1], wolken: '#ffffff', relief: { huegel: 1.1 }, umwelt: { schwerkraft: 0.65 },
    boden: { wiese: '#f3f8ff', hell: '#ffffff', dunkel: '#dce9fb', fels: '#d3dcf5', gipfel: '#fff3fb', gipfelAb: 40, ufer: '#d8ecff', saum: '#ffffff' }, strasse: { regenbogen: true, asphalt: ['#ff8fb0', '#ffffff'], erde: ['#ffe9a8', '#ffd46b'], bahn: ['#ffb03c', '#7a8cff', '#ffffff'] }, see: { farbe: '#6fc0ff', text: 'Platsch, in den Wolkensee! Achte auf die Luft' }, staub: '#ffffff',
    muster: { waende: ['stein'], dach: 'dachziegel', halle: ['stein', 'dachziegel'], turm: ['stein', 'dachziegel'], boden: ['schnee', 'schnee'], asphalt: 'putz', erde: 'putz' },
    dorf: { art: 'flach', name: 'Das Schloss', hoch: [5, 7], zier: 'tuerme', waende: ['#ffffff', '#ffe1ef', '#e3ecff', '#fff4cf'], daecher: ['#ff9cc4', '#8fb4ff', '#ffd46b'], scheiben: '#7fb8f0' },
    halle: { name: 'Das Wolkenschloss', wand: '#ffd9ea', dach: '#8f9cff' }, turm: { name: 'Der Zauberturm', wand: '#f2eaff', dach: '#8a5cf0' },
    pflanzen: [['ballen', 620, 3.5, 'wald', [0.8, 2.6]], ['ballen', 420, 2.5, '', [0.4, 1.1]], ['lutscher', 110, 3.5, 'licht', [0.7, 1.2], ['#ff9cc4', '#8fb4ff', '#ffd46b'], 0.3]],
    reihe: null, deko: ['regenbogen', 'voegel'] },

  { id: 'wasser', name: 'Unter Wasser', punkt: '#1578b8', himmel: ['#38b4e0', '#0c5a96'], nebel: ['#1272ab', 12, 330], licht: ['#d6fbff', 2, '#8fe6ff', '#1f6f8f', 1.15], relief: { huegel: 1.05 }, umwelt: { schwerkraft: 0.6, griff: 0.9, see: 'frei' },
    boden: { wiese: '#d9c99a', hell: '#eadfb6', dunkel: '#b9a878', fels: '#5d7f8c', gipfel: '#7fb0b8', gipfelAb: 50, ufer: '#6f8f98', saum: '#cdbb88' }, strasse: { asphalt: ['#5a7886', '#ffe9a0'], erde: ['#c2ab74', '#a18a58'], bahn: STRASSE.bahn }, see: { farbe: '#0d4a72', keine: true }, staub: '#e9ddb4',
    muster: { waende: ['stein'], dach: 'lehm', halle: ['stein', 'lehm'], turm: ['ziegel', 'dachziegel'], boden: ['sand', 'fels'], asphalt: 'stein', erde: 'sand' },
    dorf: { art: 'flach', name: 'Der Tempel', hoch: [4, 5.5], zier: 'saeulen', waende: ['#e6dfca', '#cfd8cc', '#e8cdb6'], daecher: ['#6fb0a8', '#d98a7a', '#d9cfae'], scheiben: '#1b5876' },
    halle: { name: 'Die Schatzkammer', wand: '#c9a24a', dach: '#2f8f8a' }, turm: { name: 'Der versunkene Leuchtturm', wand: '#f1ede4', dach: '#d8402f', streifen: '#d8402f' },
    pflanzen: [['koralle', 520, 3, '', [0.7, 1.9], ['#ff6f61', '#ff9f43', '#e65bb8', '#a86bff'], 0.5], ['seegras', 700, 2, 'wald', [0.8, 2.2], ['#2f9a58', '#4fb76a']], ['anemone', 260, 2, '', [0.6, 1.3], ['#ff7ab8', '#7ae0d0', '#ffd25c']], ['stein', 220, 2.5, '', [0.5, 2], ['#6d8a94', '#86a0a6'], 0.9]],
    reihe: null, deko: ['fische', 'wale'], wetter: 'blasen' },

  { id: 'dino', name: 'Dinoland', punkt: '#c4572a', himmel: ['#e07a3c', '#ffe2ad'], nebel: ['#fbd9a6', 130, 800], licht: ['#ffd9a0', 2.6, '#ffe6c4', '#6b7a35', 0.9], wolken: '#ffdcb8', relief: { huegel: 1.1 }, umwelt: { see: 'heiss' },
    boden: { wiese: '#6f9a34', hell: '#93b440', dunkel: '#4a7a2a', fels: '#6d4a3a', gipfel: '#4a3630', gipfelAb: 58, ufer: '#5a3a2c', saum: '#a07a44' }, strasse: { asphalt: ['#75685c', '#ffe3a0'], erde: ['#9a6a3c', '#74502c'], bahn: STRASSE.bahn }, see: { farbe: '#e03204', text: 'Autsch, heiße Lava! Zurück auf die Straße.', leuchtet: 0.3, dick: true }, staub: '#c79a68',
    muster: { waende: ['stein', 'fels', 'lehm'], dach: 'stroh', halle: ['bretter', 'blech'], turm: ['bretter', 'stroh'], boden: ['gras', 'fels'], asphalt: 'kies', erde: 'kies' },
    dorf: { art: 'giebel', name: 'Die Steinzeithütte', hoch: [3.4], waende: ['#a98a66', '#8f7355', '#bda27a'], daecher: ['#c9a14a', '#b08a3a'] },
    halle: { name: 'Die Forscherhalle', wand: '#7a8a52', dach: '#4c5a34' }, turm: { name: 'Der Wachturm', wand: '#b08d62', dach: '#c9a14a' },
    pflanzen: [['palme', 420, 4.5, 'wald', [0.9, 1.9], null, 0.35], ['farn', 700, 2, '', [0.7, 1.7]], ['palme', 120, 4.5, 'licht', [0.8, 1.4], null, 0.35], ['stein', 200, 2.5, '', [0.5, 2.2], ['#7a6457', '#8f7767'], 0.9], ['ei', 90, 2.5, 'wiese', [0.7, 1.3], ['#f3ead2', '#cfe3c0', '#e8cdb0'], 0.6]],
    reihe: null, deko: ['vulkan', 'dinos', 'flugsaurier'], wetter: 'asche' },

  { id: 'bonbon', name: 'Bonbonland', punkt: '#ff8fc0', himmel: ['#7ab8ff', '#ffe3f2'], nebel: ['#ffe6f3', 180, 900], licht: ['#fff0e0', 2.4, '#fff0fa', '#e0a0c0', 1], wolken: '#ffd6ea', relief: { huegel: 1 }, umwelt: {},
    boden: { wiese: '#9fe3b4', hell: '#c4f2c8', dunkel: '#7ed3a4', fels: '#c98a5a', gipfel: '#fff4fa', gipfelAb: 40, ufer: '#8a5432', saum: '#ffe9f4' }, strasse: { asphalt: ['#f58ab8', '#ffffff'], erde: ['#8a5432', '#6d3f24'], bahn: ['#ff5a7a', '#ffffff', '#fff27a'] }, see: { farbe: '#6b3a1e', text: 'Mmmh, Schokolade! Achte auf die Luft', dick: true }, staub: '#ffd6ea',
    muster: { waende: ['lehm'], dach: 'dachziegel', halle: ['lehm', 'dachziegel'], turm: ['putz', 'putz'], boden: ['schnee', 'lehm'], asphalt: 'putz', erde: 'putz' },
    dorf: { art: 'giebel', name: 'Das Lebkuchenhaus', hoch: [3.4, 6], waende: ['#b06a36', '#c47c42', '#9c5a2c'], daecher: ['#ffffff', '#ff9cc4', '#8fe0d0', '#ffe07a'] },
    halle: { name: 'Die Keksfabrik', wand: '#d9a05c', dach: '#ff7aac' }, turm: { name: 'Der Zuckerturm', wand: '#ffffff', dach: '#e8324c', streifen: '#e8324c' },
    pflanzen: [['lutscher', 380, 3.5, 'wald', [0.9, 1.9], ['#ff5a8a', '#5ab8ff', '#ffb03c', '#8a6bff'], 0.3], ['zuckerstange', 240, 3.5, 'licht', [0.8, 1.6], null, 0.3], ['gummi', 520, 2, '', [0.5, 1.5], ['#ff5a6e', '#ffd23c', '#6fdc6a', '#ff9a3c', '#b47aff'], 0.7], ['ballen', 220, 4, 'licht', [0.6, 1.4], ['#ffc4e0']]],
    reihe: ['leuchte', 12, 1.2, 0, ['#ff5a8a', '#ffd23c', '#5ab8ff']], deko: ['regenbogen'], wetter: 'zucker' },

  { id: 'zimmer', name: 'Kinderzimmer', punkt: '#ffb03c', himmel: ['#fff3da', '#ffe6bd'], nebel: ['#ffe9c8', 350, 1500], licht: ['#fff0d0', 2.3, '#fff6e6', '#b79a78', 1.1], wolken: null, relief: { grund: 0.55, huegel: 0.45, berge: 0 }, umwelt: {},
    boden: { wiese: '#62b4c4', hell: '#86cbd3', dunkel: '#4b97b5', fels: '#c79a63', gipfel: '#e9c48f', gipfelAb: 60, ufer: '#f5e6c0', saum: '#9ad4da' }, strasse: { asphalt: ['#5c6068', '#ffffff'], erde: ['#d9a866', '#b98446'], bahn: STRASSE.bahn }, see: { farbe: '#46b8ee', text: 'Platsch, ins Planschbecken! Achte auf die Luft' }, staub: '#d8eef2',
    muster: { waende: ['glatt'], dach: 'glatt', halle: ['bretter', 'bretter'], turm: ['bretter', 'bretter'], boden: ['stoff', 'stoff'], asphalt: 'stoff', erde: 'bretter' },
    dorf: { art: 'flach', name: 'Das Bausteinhaus', hoch: [3.4, 5, 6.5], zier: 'noppen', waende: ['#e5382f', '#ffd02e', '#2d7be0', '#3bab54', '#ff8a2a'], daecher: ['#e5382f', '#ffd02e', '#2d7be0', '#3bab54'], scheiben: '#e8f7ff' },
    halle: { name: 'Die Spielzeugkiste', wand: '#d29a5a', dach: '#e5382f' }, turm: { name: 'Der Bauklotzturm', wand: '#ffd02e', dach: '#e5382f', streifen: '#2d7be0' },
    pflanzen: [['klotz', 300, 4, '', [0.8, 1.9], ['#e5382f', '#2d7be0', '#3bab54', '#ffb01e'], 0.8], ['buntstift', 260, 4, 'wald', [0.9, 1.8], ['#e5382f', '#2d7be0', '#3bab54', '#ff8a2a', '#8a5cf0'], 0.4], ['murmel', 240, 2.5, '', [0.5, 1.5], ['#38b6ff', '#ff5a8a', '#7ed957', '#b47aff'], 0.7], ['spielkegel', 120, 3, 'licht', [0.8, 1.4], null, 0.4]],
    reihe: null, deko: ['zimmer', 'teddys', 'kloetze'] },

  { id: 'spuk', name: 'Spukland', punkt: '#7a4fd0', himmel: ['#0d1238', '#4a3576'], nebel: ['#43306c', 90, 620], licht: ['#b9c6ff', 2.1, '#a8a6f0', '#4a3f6e', 1.25], wolken: null, sterne: true, relief: { huegel: 1.1 }, umwelt: {},
    boden: { wiese: '#4f6a58', hell: '#6a8460', dunkel: '#3f5560', fels: '#5a5470', gipfel: '#8a86b0', gipfelAb: 60, ufer: '#5a5a48', saum: '#6a6078' }, strasse: { asphalt: ['#4a4660', '#ffb03c'], erde: ['#6d5a5e', '#54464c'], bahn: ['#7a3cff', '#ff6a13', '#7ef05a'] }, see: { farbe: '#3fae6a', text: 'Blubb, ins Geistermoor! Achte auf die Luft' }, staub: '#b9b0d8',
    muster: { waende: ['holz', 'stein', 'bretter', 'ziegel'], dach: 'dachziegel', halle: ['bretter', 'dachziegel'], turm: ['stein', 'dachziegel'], boden: ['gras', 'fels'], asphalt: 'asphalt', erde: 'kies' },
    dorf: { art: 'giebel', name: 'Das Spukhaus', hoch: [3.4, 6, 9], waende: ['#6a5a86', '#57607e', '#75607a', '#4f5870'], daecher: ['#2c2444', '#3a2a4e', '#23304a'], scheiben: '#ffd24a' },
    halle: { name: 'Die Gespensterscheune', wand: '#5c4468', dach: '#2c2444' }, turm: { name: 'Die Geistermühle', wand: '#7a7296', dach: '#3a2a4e', rotor: 'muehle' },
    pflanzen: [['kahlbaum', 420, 4.5, 'wald', [0.9, 1.8], null, 0.4], ['kahlbaum', 120, 4.5, 'licht', [0.8, 1.4], null, 0.4], ['kuerbis', 260, 2.5, '', [0.7, 1.7], null, 0.7], ['grabstein', 170, 3, 'wiese', [0.8, 1.3], ['#9a98ac', '#84829a'], 0.7], ['leuchtpilz', 420, 2, '', [0.6, 1.5], ['#ff7a5a', '#6fe0ff', '#b98aff']]],
    reihe: ['leuchte', 14, 1.2, 0, ['#ff9a2e']], deko: ['mond', 'gespenster', 'fledermaeuse'] },

  { id: 'pirat', name: 'Pirateninsel', punkt: '#17a3b8', himmel: ['#2a94e6', '#d3f2f6'], nebel: ['#cdeef3', 220, 1100], licht: ['#fff0cc', 2.8, '#e2f6ff', '#b79a5c', 0.95], wolken: '#ffffff', relief: { huegel: 0.9, berge: 0, meer: true }, umwelt: {}, meer: '#1f9fc0',
    boden: { wiese: '#8fbf52', hell: '#e9d391', dunkel: '#5fa044', fels: '#a08a6a', gipfel: '#d8c79a', gipfelAb: 60, ufer: '#f2e0a4', saum: '#ecd79a' }, strasse: { asphalt: ['#a9825a', '#f6e7c0'], erde: ['#d6b06c', '#b98d4c'], bahn: STRASSE.bahn }, see: { farbe: '#25bdbd', text: 'Platsch, in die Lagune! Achte auf die Luft' }, staub: '#ead7a0',
    muster: { waende: ['bretter', 'holz'], dach: 'stroh', halle: ['holz', 'dachziegel'], turm: ['stein', 'dachziegel'], boden: ['gras', 'fels'], asphalt: 'kies', erde: 'sand' },
    dorf: { art: 'giebel', name: 'Die Piratenhütte', hoch: [3.4, 6], waende: ['#a8764a', '#8f6038', '#bd8b58', '#7d5a3c'], daecher: ['#d9b45e', '#c79c48', '#b8323a'] },
    halle: { name: 'Die Schatzhalle', wand: '#8a4a34', dach: '#33384a' }, turm: { name: 'Der Leuchtturm', wand: '#fbf6ea', dach: '#d8322c', streifen: '#d8322c' },
    pflanzen: [['palme', 420, 4.5, 'wald', [0.9, 1.8], null, 0.35], ['palme', 170, 4.5, 'licht', [0.8, 1.4], null, 0.35], ['fass', 170, 2.5, '', [0.8, 1.3], ['#9a6436', '#7f5230'], 0.7], ['truhe', 60, 3, 'wiese', [0.9, 1.4], null, 0.8], ['farn', 360, 2, '', [0.6, 1.3]], ['stein', 170, 2.5, '', [0.4, 1.9], ['#b3a184', '#94866e'], 0.9]],
    reihe: null, deko: ['wrack', 'piratenschiffe', 'voegel'] },
];
