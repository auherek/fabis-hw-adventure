// Aufdrucke der Autos, nachgezeichnet nach den Fotos. Gezeichnet wird in Foto-Pixeln der linken
// Seitenansicht (oder der Ansicht von oben); die Umrechnung in Meter steht im Bauplan.
// k = Zeichenfläche, text() schreibt auf beiden Fahrzeugseiten lesbar.

const flaeche = (k, farbe, ...p) => { k.fillStyle = farbe; k.beginPath(); p.forEach(([x, y], i) => k[i ? 'lineTo' : 'moveTo'](x, y)); k.closePath(); k.fill(); };
const linie = (k, farbe, dick, ...p) => { k.strokeStyle = farbe; k.lineWidth = dick; k.lineCap = k.lineJoin = 'round'; k.beginPath(); p.forEach(([x, y], i) => k[i ? 'lineTo' : 'moveTo'](x, y)); k.stroke(); };

export const ZEICHNER = {
  van(k, text) {
    const tuerkis = '#1f93b4';
    flaeche(k, tuerkis, [470, 405], [515, 405], [672, 530], [608, 622], [582, 622], [632, 535]);
    flaeche(k, tuerkis, [530, 405], [548, 405], [690, 525], [622, 622], [614, 622], [678, 528]);
    flaeche(k, '#f3cf1c', [572, 402], [612, 402], [690, 468], [722, 404], [762, 404], [690, 500]);
    flaeche(k, '#e9edf2', [638, 624], [700, 560], [772, 622], [734, 622], [700, 594], [674, 624]);
    flaeche(k, '#d9781c', [800, 402], [1010, 392], [985, 440], [850, 462], [808, 520], [800, 575], [768, 572], [706, 520]);
    flaeche(k, '#d9781c', [798, 597], [1022, 594], [1015, 612], [815, 614]);
    linie(k, tuerkis, 5, [1190, 560], [1345, 365], [1400, 470], [1590, 372]);
    linie(k, tuerkis, 5, [1200, 520], [1345, 365], [1440, 420], [1700, 372]);
    for (let i = 0; i < 9; i++) linie(k, tuerkis, 3.5, [1195 + i * 24, 395 + i * 9], [1185 + i * 7, 470 + i * 14]);
    for (let i = 0; i < 8; i++) linie(k, tuerkis, 3.5, [1460 + i * 32, 372], [1430 + i * 26, 425 - i * 3]);
    text('SB-1', 985, 532, 'italic 900 132px "Arial Black", Arial, sans-serif', '#f2f4f7', 370);
  },
  flitzerSeite(k, text) {
    const gelb = '#e0a81e', schwarz = '#19141a';
    flaeche(k, schwarz, [495, 285], [690, 290], [800, 408], [495, 415]);
    for (let i = 0; i < 4; i++) flaeche(k, schwarz, [712 + i * 62, 325 + i * 8], [748 + i * 60, 325 + i * 8], [830 + i * 58, 405 - i * 2], [780 + i * 58, 405 - i * 2]);
    flaeche(k, gelb, [495, 425], [880, 415], [700, 462], [495, 475]);
    flaeche(k, gelb, [450, 232], [540, 240], [570, 262], [470, 254]);
    k.fillStyle = schwarz; k.beginPath(); k.arc(615, 370, 74, 0, 7); k.fill();
    k.fillStyle = gelb; k.beginPath(); k.arc(615, 370, 58, 0, 7); k.fill();
    k.strokeStyle = '#6b4710'; k.lineWidth = 6; k.beginPath(); k.arc(615, 370, 42, 0, 7); k.stroke();
    for (let i = 0; i < 6; i++) { const w = i * Math.PI / 3; linie(k, '#6b4710', 6, [615, 370], [615 + 40 * Math.cos(w), 370 + 40 * Math.sin(w)]); }
    flaeche(k, schwarz, [545, 425], [690, 418], [690, 470], [545, 476]);
    text('2016', 618, 448, '900 52px "Arial Black", Arial, sans-serif', '#f4f4f4', 145);
    // Schlangenlinien und Ringe
    const schlange = (x, y, n, dx, dy, lx, ly) => { const p = []; for (let i = 0; i < n; i++) { const a = [x + i * dx, y + i * dy], b = [a[0] + lx, a[1] + ly]; p.push(...(i % 2 ? [b, a] : [a, b])); } linie(k, gelb, 8, ...p); };
    schlange(975, 305, 8, 20, 6, 28, -36); schlange(1270, 300, 8, 19, -8, 24, 36); schlange(1290, 335, 8, 19, -8, 22, 34); schlange(1690, 95, 9, 23, 7, 22, -38);
    k.strokeStyle = gelb; k.lineWidth = 8; for (const [x, y, r] of [[1558, 78, 24], [1100, 275, 16], [1200, 275, 20]]) { k.beginPath(); k.arc(x, y, r, 0, 7); k.stroke(); }
  },
  flitzerHaube(k) {
    const gelb = '#f0b41c', schwarz = '#1b171a';
    // unten im Foto = linke Seite; Mitte bei y = 485
    for (const s of [-1, 1]) {
      const m = y => 485 + s * y;
      flaeche(k, gelb, [0, m(60)], [0, m(125)], [600, m(285)], [590, m(268)]);
      flaeche(k, schwarz, [0, m(0)], [0, m(82)], [545, m(228)], [650, m(196)], [470, m(110)], [365, m(0)]);
    }
    k.fillStyle = gelb; k.beginPath(); k.ellipse(545, 485, 190, 150, 0, Math.PI / 2, Math.PI * 1.5); k.fill();
    k.fillStyle = '#c4141c'; k.beginPath(); k.ellipse(560, 485, 125, 128, 0, Math.PI / 2, Math.PI * 1.5); k.fill();
    for (const x of [122, 148]) { k.strokeStyle = gelb; k.lineWidth = 11; k.beginPath(); k.moveTo(x, 410); k.quadraticCurveTo(x + 16, 448, x, 485); k.quadraticCurveTo(x - 16, 522, x, 560); k.stroke(); }
    k.fillStyle = gelb; k.beginPath(); k.ellipse(245, 485, 62, 40, 0, 0, 7); k.fill();
    // gelbe Motorabdeckung vor der Scheibe
    k.fillStyle = '#f5b50f'; k.beginPath(); k.ellipse(960, 480, 360, 235, 0, 0, 7); k.fill();
    k.strokeStyle = '#c98a08'; k.lineWidth = 7; for (let i = 0; i < 5; i++) { k.beginPath(); k.ellipse(980 + i * 22, 480, 345, 235, 0, Math.PI * 0.62, Math.PI * 1.38); k.stroke(); }
  },
  /** Fell als Bild rund um den Rumpf: x = Umfang (Rücken bei 1/4), y = Länge von hinten nach vorn. */
  katzenfell(k, _text, b, h) {
    k.fillStyle = '#e09a1e'; k.fillRect(0, 0, b, h);
    const mitte = b / 4, schwarz = '#1a1614', von = h * 0.36, bis = h * 0.72, n = 9;
    for (const s of [-1, 1]) {
      const p = [[mitte, von]];
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), y = von + (bis - von) * t, weit = b * (0.05 + 0.105 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)));
        p.push([mitte + s * weit, y], [mitte + s * weit * 0.68, y + (bis - von) / n * 0.75]);
      }
      p.push([mitte, bis + h * 0.03]); flaeche(k, schwarz, ...p);
    }
    for (const [y, r] of [[0.775, 0.02], [0.8, 0.028], [0.83, 0.018], [0.325, 0.022], [0.3, 0.014]]) flaeche(k, schwarz, [mitte, h * (y - r)], [mitte + b * r, h * y], [mitte, h * (y + r)], [mitte - b * r, h * y]);
    for (const y of [0.655, 0.69]) flaeche(k, '#e09a1e', [mitte, h * (y - 0.011)], [mitte + b * 0.03, h * y], [mitte, h * (y + 0.011)], [mitte - b * 0.03, h * y]);
  },
};
