// Aufdrucke der Autos, nachgezeichnet nach den Fotos. Gezeichnet wird in Foto-Pixeln der linken
// Seitenansicht (oder der Ansicht von oben); die Umrechnung in Meter steht im Bauplan.
// k = Zeichenfläche, text() schreibt auf beiden Fahrzeugseiten lesbar.

const flaeche = (k, farbe, ...p) => { k.fillStyle = farbe; k.beginPath(); p.forEach(([x, y], i) => k[i ? 'lineTo' : 'moveTo'](x, y)); k.closePath(); k.fill(); };
const linie = (k, farbe, dick, ...p) => { k.strokeStyle = farbe; k.lineWidth = dick; k.lineCap = k.lineJoin = 'round'; k.beginPath(); p.forEach(([x, y], i) => k[i ? 'lineTo' : 'moveTo'](x, y)); k.stroke(); };

const SCHWARZ = '#08090b';
/** Gleichmäßiges Vieleck; ohne dick gefüllt, sonst nur der Umriss. */
const vieleck = (k, x, y, r, n, dick = 0, dreh = 0) => {
  const p = Array.from({ length: n }, (_, i) => { const w = dreh + i * 2 * Math.PI / n; return [x + r * Math.cos(w), y + r * Math.sin(w)]; });
  if (dick) linie(k, SCHWARZ, dick, ...p, p[0]); else flaeche(k, SCHWARZ, ...p);
};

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
  /** Eigener Entwurf passend zu den Seiten (das echte Auto ist hinten leer). 864 x 288 Pixel. */
  vanHeck(k) {
    const tuerkis = '#1f93b4';
    for (const s of [1, -1]) {
      const p = (x, y) => [432 + s * x, y];
      flaeche(k, tuerkis, p(300, 16), p(344, 16), p(424, 100), p(344, 184), p(300, 184), p(380, 100));
      flaeche(k, '#f3cf1c', p(248, 16), p(282, 16), p(362, 100), p(282, 184), p(248, 184), p(328, 100));
      for (let i = 0; i < 4; i++) linie(k, tuerkis, 5, p(396 - i * 4, 14 + i * 14), p(426 - i * 2, 40 + i * 14));
    }
    flaeche(k, '#d9781c', [212, 26], [676, 26], [652, 174], [188, 174]);
    k.font = 'italic 900 142px "Arial Black", Arial, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = '#f2f4f7'; k.fillText('SB-1', 430, 106, 390);
    flaeche(k, '#e9edf2', [236, 200], [648, 200], [644, 220], [232, 220]); flaeche(k, tuerkis, [270, 234], [604, 234], [601, 250], [267, 250]);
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
  batSeite(k) {
    const rot = '#d8321f', grau = '#8d8c9c';
    linie(k, rot, 6, [8, 306], [44, 304], [64, 250], [98, 216], [150, 201], [194, 207], [228, 234], [262, 272], [428, 270], [468, 214], [510, 184], [562, 180], [612, 206], [650, 243], [722, 240]);
    linie(k, rot, 5, [306, 168], [420, 131], [560, 110], [712, 98]);
    linie(k, grau, 4, [196, 184], [250, 196], [286, 244], [300, 250]); linie(k, grau, 4, [425, 246], [446, 206], [486, 170], [524, 160]);
    linie(k, grau, 4, [600, 176], [640, 208], [664, 230], [700, 228]);
    linie(k, grau, 4, [274, 292], [288, 344], [322, 344]); linie(k, grau, 4, [388, 344], [414, 344], [428, 292]);
    // eigene Comic-Fledermaus
    const tier = (g, farbe) => { const p = (x, y) => [333 + x * g, 212 + y * g]; flaeche(k, farbe, p(-5, -9), p(-4, -17), p(0, -11), p(4, -17), p(5, -9), p(18, -16), p(42, -13), p(38, 6), p(27, 3), p(21, 13), p(11, 7), p(0, 19), p(-11, 7), p(-21, 13), p(-27, 3), p(-38, 6), p(-42, -13), p(-18, -16)); };
    tier(1.32, '#f1eef2'); tier(1.14, '#d0281e');
  },
  /** Links im Bild ist vorn; Mitte bei y = 200, 200 Pixel je Meter. */
  batOben(k) {
    const rot = '#d8432c', grau = '#8d8c9c';
    for (const s of [-1, 1]) {
      const p = (x, y) => [x, 200 + s * y];
      linie(k, grau, 8, p(28, 82), p(232, 92)); linie(k, grau, 5, p(28, 98), p(232, 108));
      linie(k, grau, 6, p(70, 14), p(228, 10)); linie(k, grau, 6, p(70, 14), p(74, 44), p(228, 54));
      linie(k, rot, 9, p(14, 0), p(44, 5), p(58, 34));
      linie(k, grau, 7, p(560, 92), p(690, 92), p(690, 112));
      for (let i = 0; i < 4; i++) linie(k, rot, 6, p(626 + i * 12, 2), p(652 + i * 12, 48));
      linie(k, grau, 5, p(604, 2), p(630, 58), p(580, 62));
    }
  },
  monster(k, text) {
    const orange = '#f0801c', weiss = '#eceaf4', lila = '#6a5aa8', gelb = '#f0c022';
    flaeche(k, gelb, [190, 186], [236, 181], [230, 200], [204, 204]); flaeche(k, orange, [242, 181], [264, 179], [270, 196], [248, 198]);
    flaeche(k, lila, [224, 208], [272, 202], [290, 238], [240, 243]); for (const y of [212, 226, 239]) linie(k, weiss, 4, [224 + (y - 208) * 0.5, y], [276 + (y - 202) * 0.4, y - 5]);
    flaeche(k, gelb, [250, 248], [300, 243], [304, 256], [256, 260]);
    flaeche(k, orange, [270, 179], [372, 169], [398, 242], [306, 254]);
    flaeche(k, '#ffa53c', [280, 184], [362, 176], [368, 190], [288, 198]);
    flaeche(k, orange, [404, 242], [484, 238], [592, 150], [588, 142], [556, 144], [470, 212], [398, 224]);
    linie(k, weiss, 7, [382, 194], [462, 188], [546, 138]); linie(k, weiss, 5, [386, 206], [462, 200]);
    linie(k, lila, 5, [390, 215], [456, 210]);
    k.fillStyle = weiss; k.fillRect(486, 200, 26, 30); text('A', 499, 216, '900 22px "Arial Black", Arial, sans-serif', orange, 24);
    text('ONE', 336, 214, 'italic 900 47px "Arial Black", Impact, sans-serif', '#ffffff', 88);
  },
  cabrio(k) {
    const dunkel = '#262b2c';
    // gezeichnet als linke Seite: das Foto von rechts, gespiegelt an der Automitte
    const m = x => 746 - x;
    flaeche(k, dunkel, [m(556), 122], [m(520), 142], [m(490), 170], [m(520), 164], [m(548), 146]);
    linie(k, '#7d8886', 3, [m(556), 121], [m(515), 142], [m(486), 172]);
    flaeche(k, dunkel, [m(275), 184], [m(470), 180], [m(520), 172], [m(505), 188], [m(290), 189]);
    linie(k, '#3a4242', 2.5, [m(243), 104], [m(238), 150], [m(268), 188]);
    linie(k, '#3a4242', 2.5, [m(500), 104], [m(478), 128], [m(470), 180]);
    linie(k, '#7d8886', 3, [m(250), 120], [m(400), 128], [m(480), 126]);
    // Eigene Verzierung (nicht auf dem Foto): schwarze Linien und geometrische Formen
    linie(k, SCHWARZ, 6.5, [268, 176], [330, 176], [352, 152], [500, 152], [522, 130], [566, 112], [640, 112], [664, 134], [708, 134]);
    linie(k, SCHWARZ, 3, [280, 166], [325, 167], [347, 143], [496, 143], [516, 123]);
    for (let i = 0; i < 5; i++) { const x = 366 + i * 27, h = 20 - i * 2.4; flaeche(k, SCHWARZ, [x, 175], [x + h * 1.15, 175], [x + h * 0.575, 175 - h * 0.85]); }
    vieleck(k, 312, 138, 17, 6, 4); vieleck(k, 312, 138, 8, 6);
    for (const [x, r] of [[372, 9], [396, 7], [416, 5]]) vieleck(k, x, 122, r, 4);
    for (let i = 0; i < 4; i++) linie(k, SCHWARZ, 4, [440 + i * 13, 131], [452 + i * 13, 113]);
    linie(k, SCHWARZ, 4, [66, 150], [84, 126], [108, 112], [160, 112], [196, 130]);
    vieleck(k, 684, 158, 12, 3, 3.5, -Math.PI / 2);
  },
  /** Vorn ist links; Mitte bei y = 200, 200 Pixel je Meter. */
  cabrioHaube(k) {
    for (const s of [-1, 1]) {
      const p = (x, y) => [x, 200 + s * y];
      linie(k, SCHWARZ, 7, p(60, 84), p(112, 84), p(136, 112), p(242, 112)); linie(k, SCHWARZ, 3.5, p(70, 98), p(106, 98), p(130, 126), p(236, 126));
      for (let i = 0; i < 4; i++) { const x = 146 + i * 24, h = 17 - i * 2; flaeche(k, SCHWARZ, p(x, 78), p(x, 78 + h), p(x + h, 78 + h / 2)); }
      vieleck(k, ...p(150, 22), 11, 4);
    }
    vieleck(k, 212, 200, 25, 6, 5); vieleck(k, 212, 200, 12, 3, 0, Math.PI);
    flaeche(k, SCHWARZ, [36, 200], [66, 172], [78, 172], [50, 200], [78, 228], [66, 228]);
  },
  cabrioHeck(k) {
    for (const s of [-1, 1]) {
      const p = (x, y) => [x, 200 + s * y];
      linie(k, SCHWARZ, 7, p(612, 136), p(690, 136), p(716, 104), p(788, 104)); linie(k, SCHWARZ, 3.5, p(612, 122), p(684, 122), p(710, 90), p(788, 90));
      for (let i = 0; i < 3; i++) vieleck(k, ...p(728 + i * 22, 62), 10 - i * 2, 4);
    }
    vieleck(k, 744, 200, 30, 6, 6); vieleck(k, 744, 200, 14, 6);
  },
  renner(k) {
    const zacken = p => { linie(k, '#eef0f8', 15, ...p.map(([x, y]) => [x + 5, y + 7])); linie(k, '#f08a14', 13, ...p); linie(k, '#ffc63c', 5, ...p.map(([x, y]) => [x - 1, y - 2])); };
    k.lineJoin = 'miter';
    zacken([[312, 116], [378, 124], [286, 150], [372, 160], [318, 180]]);
    zacken([[398, 118], [462, 124], [376, 146], [470, 154], [408, 180]]);
    zacken([[508, 108], [586, 114], [496, 134], [556, 146]]);
    for (let i = 0; i < 3; i++) linie(k, '#9d9cc4', 5, [236 + i * 22, 104], [268 + i * 22, 128]);
    for (let i = 0; i < 4; i++) linie(k, '#c9c8dc', 4, [300 + i * 14, 186], [308 + i * 14, 178]);
    flaeche(k, '#8d8d98', [628, 116], [672, 112], [668, 124], [634, 127]);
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
