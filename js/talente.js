// Jedes Auto hat ein eigenes Talent (Feld talent in autos.js). Wirkung in fahren.js, sichtbar gemacht in dinge.js.
// dauer = Sekunden Wirkung (0 = sofort vorbei), laden = Sekunden bis zum nächsten Mal, farbe = Knopf und Ring
export const TALENTE = {
  magnet: { name: 'Sternenmagnet', kurz: 'Magnet', text: 'Zieht Sterne und Blitze aus der ganzen Umgebung an.', dauer: 10, laden: 15, farbe: '#ffb636' },
  rakete: { name: 'Raketenstart', kurz: 'Rakete', text: 'Schießt sofort los, ganz ohne Superboost.', dauer: 3.5, laden: 11, farbe: '#ff5a3c' },
  sprung: { name: 'Katzensprung', kurz: 'Sprung', text: 'Springt aus dem Stand hoch über Bäume und Zäune.', dauer: 0, laden: 5, farbe: '#ffc62e' },
  flug: { name: 'Nachtflug', kurz: 'Fliegen', text: 'Hebt überall ab, auch ohne Rampe und Flügel.', dauer: 0, laden: 20, farbe: '#7a86ff' },
  riese: { name: 'Riesenwuchs', kurz: 'Riese', text: 'Wird riesengroß und walzt Bäume und Häuser um.', dauer: 8, laden: 18, farbe: '#a06bff' },
  geist: { name: 'Tarnkappe', kurz: 'Tarnung', text: 'Fast unsichtbar: fährt mitten durch Häuser hindurch.', dauer: 7, laden: 13, farbe: '#b9c9c4' },
  donner: { name: 'Donnerschlag', kurz: 'Donner', text: 'Ein Blitz, und ringsum fallen die Bäume um.', dauer: 0, laden: 13, farbe: '#ffd23c' },
  blitz: { name: 'Blitzsprung', kurz: 'Blitz', text: 'Ist plötzlich ein ganzes Stück weiter vorn.', dauer: 0, laden: 6, farbe: '#38d0ff' },
  klettern: { name: 'Kletterkralle', kurz: 'Klettern', text: 'Rast über Wiesen und die steilsten Berge hinauf.', dauer: 12, laden: 13, farbe: '#7ed957' },
  eis: { name: 'Eiszauber', kurz: 'Eis', text: 'Friert den Boden ein und fährt übers Wasser.', dauer: 12, laden: 14, farbe: '#9fe8ff' },
};
export const MAGNET = 24, DONNER = 26, RIESE = 2.1, BLITZSPRUNG = 42;
