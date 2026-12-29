// Baupläne der Autos. Alle Maße in Metern, z zeigt nach vorn, y nach oben, x = 0 ist die Mitte.
// Ein Bauplan lässt sich direkt von Fotos abmessen:
//   profil  = Oberkante der Karosserie von hinten nach vorn  (Foto von der Seite)
//   kabine  = Umriss von Scheiben und Dach                   (Foto von der Seite)
//   breite  = halbe Breite an mehreren Stellen               (Foto von oben)
//   teile   = Anbauten: Lampen, Stoßstangen, Spoiler ...     (Fotos von vorn und hinten)

//   mulde   = wie viel tiefer die Mitte zwischen den Kotflügeln liegt (Fotos von vorn und oben)
//   aufdrucke = Bilder aus aufdrucke.js in Foto-Pixeln; mass: mitte = Pixel der Automitte,
//               null = Pixel des Bodens (bzw. der Mittellinie), m = Pixel je Meter;
//               art 'heck' = ebenes Bild hinten: z, y = Mitte, gr = Breite und Höhe in Metern, 600 Pixel je Meter
// Autos ohne profil bestehen nur aus teile (siehe Gelbe Katze).

/** Bogen für Umrisse: Punkte [z, y] um (z, y) mit Radius r, Winkel in Grad (0 = vorn, 90 = oben). */
const bogen = (z, y, r, von, bis, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const w = (von + (bis - von) * i / n) * Math.PI / 180; return [z + r * Math.cos(w), y + r * Math.sin(w)]; });

/** Drei Zehen nebeneinander, die einem Weg folgen: Pfoten der Katze. */
const zehen = (weg, r) => [-1, 0, 1].map(i => ({ form: 'schlauch', stoff: 'lack', spiegel: true, rund: 12, punkte: weg.map(([x, y, z]) => [x + i * r * 1.55, y - Math.abs(i) * 0.02, z - Math.abs(i) * 0.05, r]) }));

/**
 * Gewölbte Frontscheibe mit Rahmen. unten, oben = [halbe Breite, Höhe, z in der Mitte, wie weit die Seiten nach hinten gezogen sind],
 * bauch = Wölbung nach außen in Metern.
 */
const frontscheibe = ({ unten, oben, bauch }) => {
  const punkt = (u, v) => { const [b, y, z, zug] = unten.map((a, i) => a + (oben[i] - a) * v); return [b * u, y + bauch * Math.sin(Math.PI * v) - 0.03 * u * u * v, z - zug * u * u]; };
  const reihe = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), rahmen = (n, f, r) => ({ form: 'schlauch', stoff: 'lack', rund: 10, punkte: reihe(n, t => [...f(t), r]) });
  return [{ form: 'netz', stoff: 'glas', raster: reihe(10, v => reihe(20, t => punkt(t * 2 - 1, v))) },
    rahmen(10, t => punkt(t * 2 - 1, 1), 0.032), rahmen(10, t => punkt(t * 2 - 1, 0), 0.026), ...[1, -1].map(u => rahmen(5, v => punkt(u, v), 0.036))];
};

export const AUTOS = [
  {
    id: 'van', talent: 'magnet', name: 'Blauer Van', spruch: 'Platz für alle, und Chrom für zwei.', foto: 'blauer-van',
    werte: { tempo: 38, kraft: 14, grip: 7.8, gelaende: 0.65, radstand: 2.87, spur: 0.84 },
    lack: '#1236a6', matt: true, glas: '#ea7d0a', unten: 0.46,
    profil: [[-2.12, 1.24], [0.95, 1.17], [1.35, 1.24], [1.8, 1.12], [2.05, 1.0], [2.2, 0.82]],
    breite: [[-2.12, 0.84], [-1.6, 0.87], [1.2, 0.87], [2.2, 0.76]],
    kabine: { kontur: [[-2.12, 1.2], [-2.06, 1.76], [0.55, 1.74], [0.95, 1.68], [1.4, 1.18]], unten: 0.8, oben: 0.66, fenster: [[-1.66, -1.27], [-1.08, -0.1], [0.08, 1.12]], heckZu: true },
    raeder: { vorn: 1.39, hinten: -1.48, r: 0.42, rVorn: 0.38, b: 0.24, art: 'stern', farbe: '#ffb636', reifen: '#ff5f14', tief: '#d94a0a' },
    aufdrucke: [{ bild: 'van', art: 'seite', x: [440, 1790], y: [365, 640], mass: { mitte: 950, null: 835, m: 411 } }, { bild: 'vanHeck', art: 'heck', z: -2.142, y: 0.85, gr: [1.44, 0.48] }],
    teile: [
      // Schweller, Kotflügel, Stoßstangen
      { form: 'platte', pos: [0.79, 0, 0], gr: [0.2], stoff: 'tuerkis', spiegel: true, umriss: [[0.92, 0.17], [0.92, 0.49], [-0.95, 0.49], [-0.95, 0.15]] },
      { form: 'platte', pos: [0.89, 0, 0], gr: [0.07], stoff: 'tuerkis', spiegel: true, umriss: [[0.92, 0.17], [0.92, 0.22], [-0.2, 0.22], [-0.4, 0.46], [-0.95, 0.46], [-0.95, 0.15]] },
      { form: 'platte', pos: [0.88, 0, 0], gr: [0.2], stoff: 'chrom', spiegel: true, umriss: [...bogen(1.39, 0.38, 0.47, 160, 0), [1.88, 0.2], [2.08, 0.16], [2.24, 0.36], [2.2, 0.56], ...bogen(1.41, 0.4, 0.61, 45, 168)] },
      { form: 'platte', pos: [0.88, 0, 0], gr: [0.2], stoff: 'chrom', spiegel: true, umriss: [...bogen(-1.48, 0.42, 0.51, 5, 180), [-2.0, 0.3], [-2.16, 0.34], [-2.1, 1.02], [-2.0, 1.08], [-1.25, 1.02], [-0.98, 0.84], [-0.35, 0.5], [-0.42, 0.44]] },
      { form: 'box', pos: [0, 0.4, 2.14], gr: [1.6, 0.2, 0.2], stoff: 'chrom' },
      { form: 'box', pos: [0, 0.62, 2.2], gr: [0.86, 0.38, 0.08], stoff: 'chrom', dreh: [-0.12, 0, 0] },
      ...[0.5, 0.58, 0.66, 0.74].map(y => ({ form: 'box', pos: [0, y, 2.255 - (y - 0.5) * 0.1], gr: [0.66, 0.025, 0.03], stoff: 'schwarz' })),
      { form: 'box', pos: [0, 0.44, -2.16], gr: [1.7, 0.22, 0.16], stoff: 'chrom' },
      { form: 'box', pos: [0.62, 0.86, 2.1], gr: [0.28, 0.07, 0.1], stoff: 'licht', dreh: [0, 0.3, -0.2], spiegel: true },
      { form: 'box', pos: [0.66, 0.66, -2.13], gr: [0.2, 0.09, 0.05], stoff: 'ruecklicht', spiegel: true },
      ...[1.5, 1.63, 1.76].map(z => ({ form: 'box', pos: [0, 1.235 - (z - 1.5) * 0.28, z], gr: [0.42, 0.03, 0.05], stoff: 'dunkelblau', dreh: [0.25, 0, 0] })),
      { form: 'box', pos: [0.88, 1.24, 1.0], gr: [0.14, 0.1, 0.12], stoff: 'lack', spiegel: true },
      // Heck, Dachspoiler, Glasdach mit Hutze
      { form: 'box', pos: [0, 1.48, -2.1], gr: [1.0, 0.34, 0.05], stoff: 'dunkelblau', dreh: [0.06, 0, 0] },
      { form: 'platte', gr: [1.36], stoff: 'lack', umriss: [[-1.6, 1.74], [-2.1, 1.83], [-2.42, 1.66], [-2.36, 1.52], [-2.1, 1.56], [-1.9, 1.7]] },
      { form: 'platte', gr: [0.74], stoff: 'glas', umriss: [[0.55, 1.74], [0.5, 1.79], [0.02, 1.8], [0, 1.94], [-0.3, 1.94], [-1.5, 1.8], [-1.55, 1.74]] },
      { form: 'box', pos: [0, 1.86, 0.03], gr: [0.62, 0.07, 0.04], stoff: 'schwarz' },
    ],
  },
  {
    id: 'flitzer', talent: 'rakete', name: 'Roter Flitzer', spruch: 'So flach, dass Ameisen den Kopf einziehen.', foto: 'roter-flitzer',
    werte: { tempo: 46, kraft: 18, grip: 9.5, gelaende: 0.45, radstand: 3.04, spur: 0.84 },
    lack: '#cf141d', unten: 0.14,
    profil: [[-2.24, 1.03], [-1.95, 1.07], [-1.75, 1.16], [-1.35, 1.25], [-1.02, 1.26], [-0.97, 0.92], [-0.3, 0.8], [0.45, 0.74], [0.9, 0.8], [1.3, 0.89], [1.6, 0.91], [1.9, 0.8], [2.1, 0.62], [2.24, 0.44]],
    mulde: [[-2.24, 0.08], [-2.0, 0.16], [-1.6, 0.32], [-1.02, 0.38], [-0.95, 0.06], [0.4, 0.06], [1.0, 0.2], [1.6, 0.36], [2.0, 0.25], [2.24, 0.04]],
    breite: [[-2.24, 0.88], [-1.45, 0.98], [-0.3, 0.88], [0.6, 0.87], [1.6, 0.98], [2.24, 0.8]],
    kabine: { kontur: [[-1.55, 0.84], [-0.95, 1.0], [-0.35, 1.07], [-0.05, 1.03], [0.62, 0.68]], unten: 0.54, oben: 0.36, fenster: [[-0.8, 0.5]] },
    raeder: { vorn: 1.59, hinten: -1.45, r: 0.42, rVorn: 0.35, b: 0.27, art: 'stern', farbe: '#24242a', ring: '#e3d21c' },
    aufdrucke: [
      { bild: 'flitzerSeite', art: 'seite', x: [430, 1920], y: [40, 490], mass: { mitte: 1022, null: 575, m: 455 } },
      { bild: 'flitzerHaube', art: 'oben', x: [0, 900], y: [175, 795], mass: { mitte: 1022, null: 485, m: 455 } },
    ],
    teile: [
      { form: 'box', pos: [0, 0.27, 2.2], gr: [1.36, 0.16, 0.12], stoff: 'schwarz' },
      { form: 'box', pos: [0, 0.86, -2.25], gr: [1.44, 0.17, 0.06], stoff: 'schwarz' },
      { form: 'box', pos: [0, 0.4, -2.25], gr: [1.36, 0.3, 0.06], stoff: 'schwarz' },
      { form: 'box', pos: [0.58, 0.89, -2.27], gr: [0.2, 0.06, 0.05], stoff: 'ruecklicht', spiegel: true },
      // Lufteinlässe vorn an den Hecktürmen, Auspuff dahinter
      { form: 'box', pos: [0.69, 1.09, -0.97], gr: [0.27, 0.2, 0.08], stoff: 'schwarz', spiegel: true },
      { form: 'box', pos: [0.69, 1.04, -0.94], gr: [0.21, 0.09, 0.08], stoff: 'gelb', spiegel: true },
      { form: 'rohr', pos: [0.16, 0.96, -1.42], gr: [0.075, 0.34], stoff: 'lack', dreh: [0.05, 0, 0], spiegel: true },
      { form: 'kugel', pos: [0.18, 0.95, -1.62], gr: [0.1, 0.09, 0.1], stoff: 'schwarz', spiegel: true },
      { form: 'rohr', pos: [0.36, 0.95, -1.62], gr: [0.07, 0.3], stoff: 'lack', dreh: [0, Math.PI / 2, 0], spiegel: true },
      { form: 'kugel', pos: [0.72, 0.5, 2.13], gr: [0.13, 0.04, 0.1], stoff: 'licht', spiegel: true },
    ],
  },
  {
    id: 'katze', talent: 'sprung', name: 'Gelbe Katze', spruch: 'Schnurrt laut und frisst nur Benzin.', foto: 'gelbe-katze',
    werte: { tempo: 40, kraft: 19, grip: 8.4, gelaende: 0.8, radstand: 3.15, spur: 0.87 },
    lack: '#e09a1e',
    raeder: { vorn: 1.65, hinten: -1.5, r: 0.45, rVorn: 0.4, b: 0.32, art: 'scheibe', farbe: '#222226', ring: '#2c2c31' },
    teile: [
      // Rumpf mit Fellzeichnung, Kopf, Ohren
      { form: 'schlauch', stoff: 'lack', rund: 36, bild: 'katzenfell', punkte: [[0, 0.98, -2.12, 0.34, 0.3], [0, 1.2, -1.75, 0.46, 0.4], [0, 1.32, -1.15, 0.52, 0.42], [0, 1.28, -0.45, 0.53, 0.4], [0, 1.33, 0.2, 0.56, 0.43], [0, 1.42, 0.72, 0.56, 0.42], [0, 1.44, 1.1, 0.4, 0.32], [0, 1.47, 1.35, 0.36, 0.28]] },
      { form: 'schlauch', stoff: 'lack', rund: 28, punkte: [[0, 1.5, 1.3, 0.38, 0.28], [0, 1.52, 1.55, 0.47, 0.28], [0, 1.44, 1.84, 0.4, 0.22], [0, 1.37, 2.02, 0.35, 0.18]] },
      { form: 'schlauch', stoff: 'lack', rund: 12, spiegel: true, punkte: [[0.29, 1.62, 1.6, 0.15], [0.31, 1.74, 1.48, 0.11], [0.32, 1.86, 1.4, 0.04]] },
      { form: 'kugel', pos: [0.16, 1.37, 2.1], gr: [0.18, 0.13, 0.15], stoff: 'lack', spiegel: true },
      { form: 'kugel', pos: [0, 1.47, 2.17], gr: [0.07, 0.035, 0.05], stoff: 'schwarz' },
      { form: 'kugel', pos: [0.27, 1.63, 1.82], gr: [0.14, 0.09, 0.12], stoff: 'lack', spiegel: true },
      { form: 'kugel', pos: [0.27, 1.65, 1.9], gr: [0.095, 0.034, 0.055], stoff: 'schwarz', dreh: [0, 0, 0.42], spiegel: true },
      { form: 'kugel', pos: [0.25, 1.655, 1.95], gr: [0.018, 0.014, 0.012], stoff: 'weiss', spiegel: true },
      // Halsband mit roten Steinen
      { form: 'ring', pos: [0, 1.45, 1.17], gr: [0.4, 0.05, 0.82], stoff: 'gelb' },
      ...[-2, -1, 0, 1, 2].map(i => ({ form: 'kugel', pos: [0.43 * Math.sin(i * 0.42), 1.45 + 0.36 * Math.cos(i * 0.42), 1.18], gr: [0.045, 0.045, 0.045], stoff: 'rot' })),
      // Vorderbeine: Ellenbogen nach hinten, Pfoten auf den Rädern
      { form: 'schlauch', stoff: 'lack', spiegel: true, punkte: [[0.34, 1.62, 0.82, 0.24], [0.52, 1.52, 0.45, 0.21], [0.6, 1.36, 0.18, 0.17], [0.66, 1.0, 0.62, 0.17], [0.74, 0.74, 1.02, 0.14], [0.82, 1.02, 1.34, 0.17]] },
      ...zehen([[0.84, 0.98, 1.3], [0.86, 1.02, 1.5], [0.87, 0.95, 1.78], [0.87, 0.84, 1.98]], 0.085),
      // Hinterbeine
      { form: 'schlauch', stoff: 'lack', spiegel: true, punkte: [[0.34, 1.5, -1.05, 0.26], [0.46, 1.42, -1.5, 0.27], [0.6, 1.12, -1.98, 0.2], [0.68, 1.24, -1.6, 0.19], [0.72, 1.3, -1.25, 0.19]] },
      ...zehen([[0.74, 1.08, -1.95], [0.76, 1.25, -1.6], [0.76, 1.32, -1.25], [0.76, 1.05, -1.0], [0.76, 0.72, -0.92]], 0.095),
      { form: 'box', pos: [0, 0.86, -2.24], gr: [0.56, 0.5, 0.24], stoff: 'lack' },
      // Schwanz ringelt sich nach rechts
      { form: 'schlauch', stoff: 'lack', rund: 12, punkte: [[0, 1.5, -1.7, 0.07], [-0.04, 1.35, -2.1, 0.08], [-0.3, 1.24, -2.3, 0.08], [-0.66, 1.32, -2.2, 0.075], [-0.76, 1.48, -1.85, 0.07], [-0.58, 1.66, -1.6, 0.05]] },
      // Sitz im Rücken
      { form: 'kugel', pos: [0, 1.66, -0.4], gr: [0.29, 0.06, 0.48], stoff: 'schwarz' },
      { form: 'box', pos: [0, 1.71, -0.32], gr: [0.34, 0.05, 0.42], stoff: 'chrom' },
      { form: 'box', pos: [0, 1.735, -0.62], gr: [0.34, 0.14, 0.08], stoff: 'chrom', dreh: [-0.6, 0, 0] },
      // Fahrgestell, Tanks, Achsen
      { form: 'box', pos: [0, 0.5, -0.2], gr: [0.8, 0.44, 3.9], stoff: 'schwarz' },
      { form: 'rohr', pos: [0, 0.4, 1.65], gr: [0.06, 1.6], stoff: 'schwarz', dreh: [0, Math.PI / 2, 0] },
      { form: 'rohr', pos: [0, 0.45, -1.5], gr: [0.07, 1.6], stoff: 'schwarz', dreh: [0, Math.PI / 2, 0] },
      { form: 'box', pos: [0.56, 0.58, -0.38], gr: [0.36, 0.6, 0.68], stoff: 'schwarz', spiegel: true },
      ...[-0.62, -0.46, -0.3, -0.14].map(z => ({ form: 'rohr', pos: [0.74, 0.58, z], gr: [0.045, 0.56], stoff: 'schwarz', dreh: [Math.PI / 2, 0, 0], spiegel: true })),
      // Motor im Maul: Block, Zylinder, Gebläse, Auspuffrohre
      { form: 'box', pos: [0, 0.72, 1.78], gr: [0.62, 0.44, 0.62], stoff: 'chrom' },
      { form: 'box', pos: [0.34, 0.92, 1.76], gr: [0.26, 0.24, 0.62], stoff: 'chrom', dreh: [0, 0, -0.7], spiegel: true },
      ...[1.56, 1.7, 1.84, 1.98].map(z => ({ form: 'box', pos: [0.42, 1.0, z], gr: [0.24, 0.05, 0.06], stoff: 'schwarz', dreh: [0, 0, -0.7], spiegel: true })),
      { form: 'box', pos: [0, 1.1, 1.82], gr: [0.4, 0.26, 0.5], stoff: 'chrom' },
      { form: 'box', pos: [0, 1.13, 2.04], gr: [0.3, 0.14, 0.1], stoff: 'rot' },
      { form: 'rohr', pos: [0, 0.68, 2.18], gr: [0.12, 0.24], stoff: 'chrom' },
      { form: 'rohr', pos: [0, 0.68, 2.28], gr: [0.085, 0.06], stoff: 'schwarz' },
      ...[0.06, 0.22, 0.38, 0.54].map(z => ({ form: 'schlauch', stoff: 'chrom', rund: 10, spiegel: true, punkte: [[0.36, 0.84, z + 0.42, 0.06], [0.6, 0.86, z + 0.26, 0.07], [0.76, 0.62, z + 0.08, 0.07], [0.8, 0.44, z, 0.07]] })),
      { form: 'box', pos: [0.2, 0.86, -2.37], gr: [0.1, 0.08, 0.03], stoff: 'ruecklicht', spiegel: true },
    ],
  },
  {
    id: 'bat', talent: 'flug', name: 'Bat-Jeep', spruch: 'Fährt am liebsten, wenn alle schlafen.', foto: 'bat-jeep',
    werte: { tempo: 41, kraft: 19, grip: 8.2, gelaende: 0.75, radstand: 2.08, spur: 0.82 },
    lack: '#0a0f3a', glas: '#1c2a38', unten: 0.3,
    // Heckflossen: außen hoch, dazwischen durch die mulde tief
    profil: [[-1.9, 1.52], [-1.78, 1.62], [-1.27, 1.6], [-0.72, 1.53], [-0.18, 1.42], [0.3, 1.32], [0.74, 1.3], [1.18, 1.25], [1.72, 1.17], [1.9, 1.08], [2.0, 0.92]],
    mulde: [[-1.9, 0.46], [-1.3, 0.38], [-0.7, 0.28], [-0.1, 0.18], [0.5, 0.08], [1.2, 0.07], [2.0, 0.03]],
    breite: [[-1.9, 0.96], [-1.0, 0.98], [-0.2, 0.87], [0.4, 0.86], [1.14, 0.95], [2.0, 0.84]],
    raeder: { vorn: 1.14, hinten: -0.94, r: 0.52, rVorn: 0.44, b: 0.3, art: 'stern', farbe: '#7d7c86', ring: '#6a6972' },
    aufdrucke: [
      { bild: 'batSeite', art: 'seite', x: [4, 725], y: [85, 350], mass: { mitte: 367, null: 392, m: 184 } },
      { bild: 'batOben', art: 'oben', x: [10, 780], y: [30, 370], mass: { mitte: 400, null: 200, m: 200 } },
    ],
    teile: [
      // Spitze Flossen, nach hinten außen gestellt
      { form: 'platte', pos: [0.86, 0, -1.2], gr: [0.12], stoff: 'lack', dreh: [0, -0.16, 0.12], spiegel: true, umriss: [[0.25, 1.36], [0, 1.5], [-0.95, 1.86], [-1.0, 1.8], [-0.86, 1.3], [-0.66, 1.0]] },
      // Offenes Cockpit mit Sitzen
      { form: 'scheibe', pos: [0, 1.2, 0], gr: [0.1], stoff: 'schwarz', umriss: [[-0.5, -0.55], [-0.62, -0.2], [-0.62, 0.4], [-0.4, 0.72], [0.4, 0.72], [0.62, 0.4], [0.62, -0.2], [0.5, -0.55]] },
      { form: 'box', pos: [0.33, 1.42, -0.12], gr: [0.42, 0.42, 0.14], stoff: 'schwarz', dreh: [-0.2, 0, 0], spiegel: true },
      // Zwei Glaskuppeln vorn und hinten, dazwischen offen
      { form: 'kuppel', pos: [0.33, 1.24, 0.34], gr: [0.36, 0.76, 0.62], stoff: 'rauchglas', spiegel: true },
      { form: 'kuppel', pos: [0.33, 1.24, -0.1], gr: [0.36, 0.78, 0.62], stoff: 'rauchglas', dreh: [0, Math.PI, 0], spiegel: true },
      { form: 'ring', pos: [0.33, 1.24, 0.34], gr: [0.36, 0.03, 2.1], stoff: 'schwarz', spiegel: true },
      { form: 'ring', pos: [0.33, 1.24, -0.1], gr: [0.36, 0.03, 2.16], stoff: 'schwarz', spiegel: true },
      { form: 'box', pos: [0, 1.86, 0.12], gr: [0.34, 0.08, 0.5], stoff: 'schwarz' },
      { form: 'box', pos: [0, 1.95, 0.12], gr: [0.26, 0.14, 0.2], stoff: 'schwarz' },
      { form: 'box', pos: [0, 1.62, 0.12], gr: [0.05, 0.5, 0.06], stoff: 'schwarz' },
      // Lufthutze hinter dem Cockpit, Düse und Auspuffe
      { form: 'box', pos: [0, 1.47, -0.8], gr: [0.4, 0.5, 0.07], stoff: 'grau', dreh: [-0.5, 0, 0] },
      { form: 'rohr', pos: [0, 0.92, -1.95], gr: [0.2, 0.34], stoff: 'schwarz' },
      { form: 'rohr', pos: [0, 0.92, -2.11], gr: [0.14, 0.04], stoff: 'rot' },
      { form: 'box', pos: [0.4, 0.88, -1.98], gr: [0.26, 0.34, 0.16], stoff: 'grau', spiegel: true },
      { form: 'box', pos: [0.74, 0.86, -1.98], gr: [0.22, 0.12, 0.05], stoff: 'ruecklicht', spiegel: true },
      { form: 'box', pos: [0, 0.5, -1.95], gr: [1.5, 0.22, 0.1], stoff: 'schwarz' },
      // Schweller mit Trittkasten, Front
      { form: 'box', pos: [0.84, 0.42, 0.12], gr: [0.14, 0.34, 0.86], stoff: 'lack', spiegel: true },
      { form: 'box', pos: [0.4, 0.72, 1.99], gr: [0.6, 0.3, 0.06], stoff: 'dunkelblau', spiegel: true },
      { form: 'box', pos: [0.62, 0.8, 2.02], gr: [0.2, 0.1, 0.05], stoff: 'licht', spiegel: true },
      { form: 'box', pos: [0, 0.38, 1.94], gr: [1.5, 0.18, 0.14], stoff: 'schwarz' },
      { form: 'box', pos: [0, 0.93, 1.99], gr: [0.05, 0.12, 0.04], stoff: 'rot' },
    ],
  },
  {
    id: 'monster', talent: 'riese', name: 'Blaues Monster', spruch: 'Die Nummer ONE. Sagt es jedenfalls selbst.', foto: 'blaues-monster',
    werte: { tempo: 45, kraft: 19, grip: 8.2, gelaende: 0.55, radstand: 2.93, spur: 0.86 },
    lack: '#170f4c', glas: '#1c9fdc', unten: 0.3,
    profil: [[-2.24, 1.08], [-2.0, 1.25], [-1.4, 1.28], [-0.7, 1.12], [0.3, 1.08], [0.6, 1.15], [1.3, 1.13], [1.85, 0.98], [2.12, 0.82], [2.26, 0.62]],
    breite: [[-2.24, 0.86], [-1.43, 0.99], [-0.5, 0.87], [0.6, 0.88], [1.5, 0.96], [2.0, 0.9], [2.26, 0.76]],
    kabine: { kontur: [[-1.95, 1.22], [-1.27, 1.45], [-0.6, 1.57], [-0.08, 1.5], [0.66, 1.1]], unten: 0.76, oben: 0.6, fenster: [[-0.85, 0.42]] },
    raeder: { vorn: 1.5, hinten: -1.43, r: 0.43, rVorn: 0.37, b: 0.28, art: 'stern', farbe: '#ffab2e', reifen: '#ff5312', tief: '#c9400a' },
    aufdrucke: [{ bild: 'monster', art: 'seite', x: [180, 600], y: [125, 262], mass: { mitte: 375, null: 300, m: 162 } }],
    teile: [
      // Glashaube über dem Motor, Dachhutze mit Leuchtstein
      { form: 'scheibe', pos: [0, 1.15, 0], gr: [0.1], stoff: 'dunkelblau', dreh: [0.06, 0, 0], umriss: [[-0.36, 0.72], [-0.36, 1.45], [0, 1.68], [0.36, 1.45], [0.36, 0.72]] },
      { form: 'scheibe', pos: [0, 1.2, 0], gr: [0.1], stoff: 'glas', dreh: [0.06, 0, 0], umriss: [[-0.31, 0.77], [-0.31, 1.42], [0, 1.61], [0.31, 1.42], [0.31, 0.77]] },
      { form: 'platte', gr: [0.44], stoff: 'lack', umriss: [[-0.95, 1.5], [-0.2, 1.66], [-0.14, 1.52]] },
      { form: 'scheibe', pos: [0, 1.52, 0], gr: [0.1], stoff: 'glas', dreh: [0.12, 0, 0], umriss: [[-0.2, -0.16], [0, 0.06], [0.2, -0.16]] },
      // Spoiler: Mitte höher als die Seiten
      { form: 'platte', pos: [0.56, 0, 0], gr: [0.42], stoff: 'lack', spiegel: true, umriss: [[-1.72, 1.2], [-2.0, 1.46], [-2.24, 1.44], [-2.2, 1.14]] },
      { form: 'platte', gr: [0.76], stoff: 'lack', umriss: [[-1.66, 1.24], [-1.86, 1.6], [-2.2, 1.6], [-2.12, 1.46], [-2.2, 1.14]] },
      // Front
      { form: 'box', pos: [0.42, 0.76, 2.17], gr: [0.52, 0.17, 0.1], stoff: 'schwarz', dreh: [-0.4, 0.14, 0], spiegel: true },
      { form: 'box', pos: [0.42, 0.765, 2.2], gr: [0.44, 0.09, 0.09], stoff: 'licht', dreh: [-0.4, 0.14, 0], spiegel: true },
      { form: 'box', pos: [0, 0.42, 2.2], gr: [1.5, 0.12, 0.14], stoff: 'chrom' },
      { form: 'box', pos: [0.76, 0.42, 2.12], gr: [0.26, 0.12, 0.14], stoff: 'chrom', dreh: [0, 0.5, 0], spiegel: true },
      { form: 'kugel', pos: [0.32, 0.5, 2.26], gr: [0.05, 0.05, 0.05], stoff: 'chrom', spiegel: true },
      // Heck
      { form: 'box', pos: [0, 0.84, -2.25], gr: [1.4, 0.3, 0.05], stoff: 'schwarz' },
      { form: 'box', pos: [0.5, 0.86, -2.28], gr: [0.34, 0.1, 0.04], stoff: 'ruecklicht', spiegel: true },
      { form: 'box', pos: [0, 0.46, -2.2], gr: [1.66, 0.32, 0.2], stoff: 'sonnengelb' },
      { form: 'box', pos: [0, 0.4, -2.31], gr: [0.44, 0.14, 0.04], stoff: 'orange' },
      { form: 'rohr', pos: [0.48, 0.38, -2.3], gr: [0.06, 0.12], stoff: 'schwarz', spiegel: true },
    ],
  },
  {
    id: 'cabrio', talent: 'geist', name: 'Graues Cabrio', spruch: 'Dach? Wozu denn ein Dach?', foto: 'graues-cabrio',
    werte: { tempo: 44, kraft: 16, grip: 9.2, gelaende: 0.5, radstand: 2.79, spur: 0.84 },
    lack: '#5d6965', glas: '#2b2a2e', unten: 0.22,
    profil: [[-2.2, 1.02], [-2.05, 1.13], [-1.5, 1.12], [-0.95, 1.08], [-0.7, 0.98], [0.2, 0.9], [0.75, 0.94], [1.15, 0.98], [1.6, 0.9], [1.95, 0.74], [2.2, 0.54]],
    mulde: [[-2.2, 0], [-0.92, 0], [-0.8, 0.34], [0.45, 0.34], [0.6, 0], [1.2, 0.03], [2.2, 0]],
    breite: [[-2.2, 0.8], [-1.31, 0.97], [-0.4, 0.87], [0.5, 0.87], [1.48, 0.96], [1.95, 0.84], [2.2, 0.58]],
    raeder: { vorn: 1.48, hinten: -1.31, r: 0.39, rVorn: 0.35, b: 0.26, art: 'speichen', farbe: '#a79fa2', ring: '#2a2a2d' },
    aufdrucke: [
      { bild: 'cabrio', art: 'seite', x: [60, 712], y: [92, 210], mass: { mitte: 373, null: 241, m: 161 } },
      { bild: 'cabrioHaube', art: 'oben', x: [20, 250], y: [40, 360], mass: { mitte: 400, null: 200, m: 200 } },
      { bild: 'cabrioHeck', art: 'oben', x: [600, 806], y: [40, 360], mass: { mitte: 400, null: 200, m: 200 } },
    ],
    teile: [
      // Innenraum mit Sitzen und Lenkrad
      { form: 'box', pos: [0, 0.6, -0.15], gr: [1.12, 0.1, 1.2], stoff: 'schwarz' },
      { form: 'box', pos: [0.31, 0.72, -0.3], gr: [0.42, 0.14, 0.5], stoff: 'schwarz', spiegel: true },
      { form: 'kugel', pos: [0.31, 0.95, -0.66], gr: [0.22, 0.32, 0.12], stoff: 'schwarz', dreh: [-0.25, 0, 0], spiegel: true },
      { form: 'box', pos: [0, 0.7, -0.15], gr: [0.12, 0.16, 1.1], stoff: 'grau' },
      { form: 'box', pos: [0, 0.86, 0.45], gr: [1.12, 0.14, 0.24], stoff: 'schwarz' },
      { form: 'ring', pos: [0.31, 0.92, 0.22], gr: [0.14, 0.02, 1], stoff: 'schwarz', dreh: [-0.5, 0, 0] },
      // Höcker hinter den Sitzen
      { form: 'kugel', pos: [0.34, 1.07, -1.08], gr: [0.23, 0.13, 0.36], stoff: 'lack', spiegel: true },
      // Niedrige, gewölbte Frontscheibe (gechoppt)
      ...frontscheibe({ unten: [0.68, 0.92, 0.84, 0.3], oben: [0.56, 1.17, 0.2, 0.2], bauch: 0.035 }),
      { form: 'box', pos: [0.79, 0.95, 0.42], gr: [0.16, 0.09, 0.13], stoff: 'lack', spiegel: true },
      // Haube: Kante links und rechts, Lüftungsgitter
      { form: 'platte', pos: [0.27, 0, 0], gr: [0.12], stoff: 'lack', spiegel: true, umriss: [[0.78, 0.95], [1.1, 1.015], [1.55, 0.94], [1.9, 0.78], [1.9, 0.7], [0.78, 0.85]] },
      { form: 'scheibe', pos: [0, 0.92, 1.45], gr: [0.08], stoff: 'schwarz', dreh: [0.2, 0, 0], umriss: [[-0.2, -0.14], [-0.18, 0.1], [0, 0.17], [0.18, 0.1], [0.2, -0.14]] },
      ...[-0.07, 0, 0.07].map(z => ({ form: 'box', pos: [0, 0.965 - z * 0.2, 1.45 + z], gr: [0.32, 0.02, 0.025], stoff: 'grau', dreh: [0.2, 0, 0] })),
      // Front und Heck
      { form: 'box', pos: [0.68, 0.71, 1.93], gr: [0.3, 0.06, 0.16], stoff: 'schwarz', dreh: [0.35, 0.75, -0.1], spiegel: true },
      { form: 'box', pos: [0.68, 0.73, 1.95], gr: [0.25, 0.035, 0.14], stoff: 'licht', dreh: [0.35, 0.75, -0.1], spiegel: true },
      { form: 'box', pos: [0, 0.38, 2.17], gr: [0.92, 0.14, 0.08], stoff: 'schwarz' },
      { form: 'box', pos: [0, 0.23, 2.14], gr: [1.2, 0.05, 0.2], stoff: 'schwarz' },
      { form: 'platte', gr: [1.4], stoff: 'lack', umriss: [[-1.85, 1.1], [-2.2, 1.165], [-2.25, 1.14], [-2.16, 1.02]] },
      ...[0.36, 0.6].flatMap(x => [{ form: 'box', pos: [x, 0.85, -2.2], gr: [0.2, 0.13, 0.05], stoff: 'ruecklicht', spiegel: true }, { form: 'box', pos: [x, 0.85, -2.225], gr: [0.08, 0.06, 0.03], stoff: 'weiss', spiegel: true }]),
      { form: 'box', pos: [0, 0.42, -2.18], gr: [1.36, 0.3, 0.08], stoff: 'schwarz' },
      ...[0.08, 0.24].map(x => ({ form: 'rohr', pos: [x, 0.36, -2.22], gr: [0.055, 0.12], stoff: 'chrom', spiegel: true })),
    ],
  },
  {
    id: 'renner', talent: 'donner', name: 'Schwarzer Renner', spruch: 'Schneller als sein eigener Donner.', foto: 'schwarzer-renner',
    werte: { tempo: 46, kraft: 20, grip: 8.8, gelaende: 0.5, radstand: 3.0, spur: 0.85 },
    lack: '#121116', glas: '#1690c8', unten: 0.34,
    profil: [[-2.24, 1.14], [-2.05, 1.3], [-1.5, 1.27], [-0.9, 1.12], [0.3, 1.08], [0.7, 1.18], [1.4, 1.16], [1.8, 1.06], [2.05, 0.94], [2.22, 0.76]],
    breite: [[-2.24, 0.72], [-1.9, 0.88], [-1.48, 0.98], [-0.6, 0.86], [0.5, 0.86], [1.52, 0.97], [1.95, 0.84], [2.22, 0.6]],
    kabine: { kontur: [[-2.05, 1.27], [-1.0, 1.53], [-0.45, 1.6], [-0.05, 1.55], [0.6, 1.14]], unten: 0.74, oben: 0.55, fenster: [[-1.0, 0.24]] },
    raeder: { vorn: 1.52, hinten: -1.48, r: 0.44, rVorn: 0.41, b: 0.27, art: 'scheibe', farbe: '#f04a14', ring: '#ff9a66', reifen: '#ff4a12', tief: '#b8340a' },
    aufdrucke: [{ bild: 'renner', art: 'seite', x: [215, 690], y: [90, 192], mass: { mitte: 371, null: 270, m: 161.5 } }],
    teile: [
      // Heckscheibe
      { form: 'scheibe', pos: [0, 1.545, -1.0], gr: [0.05], stoff: 'glas', dreh: [-0.24, 0, 0], umriss: [[-0.36, -0.22], [-0.3, 0.1], [0.3, 0.1], [0.36, -0.22]] },
      // Hutze mit schrägen Wangen, Kühlergitter und Lüftungen in Chrom
      { form: 'box', pos: [0, 1.26, 1.1], gr: [0.62, 0.2, 0.64], stoff: 'schwarz', dreh: [0.06, 0, 0] },
      { form: 'box', pos: [0.32, 1.4, 1.06], gr: [0.09, 0.32, 0.62], stoff: 'lack', dreh: [0.05, 0, -0.5], spiegel: true },
      ...[0.88, 1.0, 1.12, 1.24, 1.36].map(z => ({ form: 'box', pos: [0, 1.375 - (z - 0.88) * 0.06, z], gr: [0.5, 0.03, 0.04], stoff: 'lack' })),
      { form: 'scheibe', pos: [0, 1.105, 1.64], gr: [0.05], stoff: 'chrom', dreh: [0.24, 0, 0], umriss: [[-0.4, -0.16], [-0.26, 0.2], [0.26, 0.2], [0.4, -0.16]] },
      ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => ({ form: 'box', pos: [i * 0.055, 1.15, 1.67], gr: [0.022, 0.03, 0.2], stoff: 'schwarz', dreh: [0.24, 0, 0] })),
      ...[0.88, 1.2].map(z => ({ form: 'scheibe', pos: [0.6, 1.175, z], gr: [0.05], stoff: 'chrom', dreh: [0.04, 0, -0.1], spiegel: true, umriss: [[-0.13, -0.13], [-0.09, 0.13], [0.11, 0.13], [0.13, -0.13]] })),
      // Seitenrohre
      ...[0.92, 0.82, 0.72, 0.62].map(z => ({ form: 'schlauch', stoff: 'chrom', rund: 10, spiegel: true, punkte: [[0.8, 0.78, z + 0.05, 0.05], [0.93, 0.7, z, 0.055], [0.94, 0.5, z - 0.05, 0.055], [0.92, 0.44, z - 0.16, 0.05]] })),
      { form: 'rohr', pos: [0.92, 0.43, -0.05], gr: [0.055, 1.2], stoff: 'chrom', spiegel: true },
      { form: 'box', pos: [0.92, 0.4, -0.76], gr: [0.12, 0.16, 0.36], stoff: 'chrom', dreh: [0.2, 0, 0], spiegel: true },
      // Gelbe Schweller und Ecken
      { form: 'platte', pos: [0.8, 0, 0], gr: [0.2], stoff: 'sonnengelb', spiegel: true, umriss: [[1.02, 0.14], [1.02, 0.34], [-0.5, 0.34], [-0.4, 0.14]] },
      { form: 'box', pos: [0.72, 0.32, 2.0], gr: [0.26, 0.1, 0.18], stoff: 'sonnengelb', dreh: [0, 0.6, 0], spiegel: true },
      { form: 'platte', pos: [0.78, 0, 0], gr: [0.16], stoff: 'sonnengelb', spiegel: true, umriss: [[-1.98, 0.42], [-1.98, 0.18], [-2.1, 0.16], [-2.22, 0.44]] },
      // Front
      { form: 'box', pos: [0, 0.62, 2.2], gr: [1.1, 0.26, 0.08], stoff: 'schwarz' },
      { form: 'box', pos: [0.26, 0.64, 2.245], gr: [0.05, 0.2, 0.03], stoff: 'sonnengelb', dreh: [0, 0, 0.3], spiegel: true },
      { form: 'box', pos: [0.62, 0.84, 2.1], gr: [0.28, 0.05, 0.1], stoff: 'licht', dreh: [0.2, 0.6, -0.15], spiegel: true },
      // Heck
      { form: 'platte', gr: [1.0], stoff: 'lack', umriss: [[-1.8, 1.29], [-2.24, 1.335], [-2.31, 1.3], [-2.2, 1.16]] },
      { form: 'box', pos: [0, 0.94, -2.25], gr: [1.24, 0.1, 0.05], stoff: 'ruecklicht' },
      { form: 'box', pos: [0, 0.94, -2.27], gr: [0.56, 0.06, 0.04], stoff: 'chrom' },
      { form: 'box', pos: [0, 0.44, -2.2], gr: [1.1, 0.24, 0.1], stoff: 'chrom' },
      { form: 'rohr', pos: [0.42, 0.42, -2.28], gr: [0.08, 0.2], stoff: 'chrom', spiegel: true },
      { form: 'rohr', pos: [0.42, 0.42, -2.385], gr: [0.055, 0.02], stoff: 'schwarz', spiegel: true },
    ],
  },
  {
    id: 'blitz', talent: 'blitz', name: 'Roter Blitz', spruch: 'Flach, schnell und ein bisschen eingebildet.',
    werte: { tempo: 44, kraft: 17, grip: 9, gelaende: 0.5, radstand: 2.6, spur: 0.82 },
    lack: '#d40f1c', streifen: { farbe: '#ffffff', innen: 0.05, aussen: 0.24 },
    unten: 0.2,
    profil: [[-2.15, 0.66], [-1.95, 0.88], [-1.3, 0.94], [-0.6, 0.88], [0.6, 0.83], [1.3, 0.86], [1.85, 0.68], [2.15, 0.5]],
    breite: [[-2.15, 0.84], [-1.3, 0.98], [-0.2, 0.9], [1.3, 0.96], [2.15, 0.78]],
    kabine: { kontur: [[-1.65, 0.9], [-0.75, 1.21], [-0.1, 1.26], [0.15, 1.24], [1.0, 0.84]], unten: 0.8, oben: 0.56, fenster: [[-0.95, -0.42], [-0.34, 0.8]] },
    raeder: { vorn: 1.3, hinten: -1.3, r: 0.36, b: 0.28, art: 'stern', farbe: '#e8c04a' },
    nummer: { text: '7', z: 0.15, y: 0.56, r: 0.2 },
    teile: [
      { form: 'kugel', pos: [0.6, 0.62, 1.93], gr: [0.17, 0.07, 0.16], stoff: 'licht', spiegel: true },
      { form: 'box', pos: [0, 0.36, 2.13], gr: [1.0, 0.16, 0.06], stoff: 'schwarz' },
      { form: 'box', pos: [0.58, 0.7, -2.12], gr: [0.42, 0.09, 0.06], stoff: 'ruecklicht', spiegel: true },
      { form: 'box', pos: [0, 0.38, -2.13], gr: [1.2, 0.2, 0.06], stoff: 'schwarz' },
      { form: 'rohr', pos: [0.35, 0.33, -2.18], gr: [0.06, 0.16], stoff: 'chrom', spiegel: true },
      { form: 'box', pos: [0.62, 1.03, -1.85], gr: [0.07, 0.26, 0.22], stoff: 'schwarz', spiegel: true },
      { form: 'box', pos: [0, 1.18, -1.9], gr: [1.66, 0.05, 0.4], stoff: 'lack', dreh: [0.12, 0, 0] },
      { form: 'box', pos: [0.94, 0.95, 0.62], gr: [0.16, 0.1, 0.12], stoff: 'lack', spiegel: true },
      { form: 'box', pos: [0, 0.2, 0], gr: [1.78, 0.08, 1.7], stoff: 'schwarz' },
    ],
  },
  {
    id: 'kraxler', talent: 'klettern', name: 'Kraxler', spruch: 'Straßen sind für ihn nur ein Vorschlag.',
    werte: { tempo: 34, kraft: 15, grip: 7.5, gelaende: 0.92, radstand: 2.9, spur: 1.05 },
    lack: '#1769d2', streifen: { farbe: '#ffc21a', innen: 0, aussen: 0.3 },
    unten: 1.12,
    profil: [[-2.35, 1.72], [-0.35, 1.72], [-0.25, 1.86], [0.9, 1.86], [1.9, 1.78], [2.3, 1.62]],
    breite: [[-2.35, 0.9], [0, 0.93], [1.6, 0.93], [2.3, 0.84]],
    kabine: { kontur: [[-0.42, 1.8], [-0.3, 2.45], [0.45, 2.48], [1.0, 1.84]], unten: 0.84, oben: 0.7, fenster: [[-0.2, 0.75]] },
    raeder: { vorn: 1.45, hinten: -1.45, r: 0.76, b: 0.62, art: 'stollen', farbe: '#f2f2f2' },
    teile: [
      { form: 'box', pos: [0.86, 1.86, -1.36], gr: [0.1, 0.3, 1.96], stoff: 'lack', spiegel: true },
      { form: 'box', pos: [0, 1.86, -2.3], gr: [1.8, 0.3, 0.1], stoff: 'lack' },
      { form: 'box', pos: [0, 1.76, -1.33], gr: [1.6, 0.03, 1.85], stoff: 'schwarz' },
      { form: 'box', pos: [0, 1.4, 2.3], gr: [1.3, 0.2, 0.06], stoff: 'schwarz' },
      { form: 'kugel', pos: [0.68, 1.48, 2.24], gr: [0.14, 0.14, 0.1], stoff: 'licht', spiegel: true },
      { form: 'box', pos: [0, 1.18, 2.38], gr: [1.9, 0.16, 0.18], stoff: 'chrom' },
      { form: 'box', pos: [0, 1.18, -2.42], gr: [1.9, 0.16, 0.18], stoff: 'chrom' },
      { form: 'box', pos: [0.72, 1.5, -2.36], gr: [0.2, 0.24, 0.05], stoff: 'ruecklicht', spiegel: true },
      { form: 'rohr', pos: [0.62, 2.15, -0.55], gr: [0.05, 0.9], stoff: 'chrom', spiegel: true, dreh: [Math.PI / 2, 0, 0] },
      { form: 'box', pos: [0, 2.56, 0.1], gr: [1.2, 0.06, 0.1], stoff: 'schwarz' },
      { form: 'kugel', pos: [0.45, 2.64, 0.14], gr: [0.11, 0.11, 0.07], stoff: 'licht', spiegel: true },
      { form: 'kugel', pos: [0.15, 2.64, 0.14], gr: [0.11, 0.11, 0.07], stoff: 'licht', spiegel: true },
      { form: 'rohr', pos: [0, 0.76, 1.45], gr: [0.1, 1.7], stoff: 'chrom', dreh: [0, Math.PI / 2, 0] },
      { form: 'rohr', pos: [0, 0.76, -1.45], gr: [0.1, 1.7], stoff: 'chrom', dreh: [0, Math.PI / 2, 0] },
      { form: 'rohr', pos: [0.45, 1.0, 0.95], gr: [0.06, 1.2], stoff: 'gelb', spiegel: true, dreh: [0.42, 0, 0] },
      { form: 'rohr', pos: [0.45, 1.0, -0.95], gr: [0.06, 1.2], stoff: 'gelb', spiegel: true, dreh: [-0.42, 0, 0] },
    ],
  },
  {
    id: 'eiswagen', talent: 'eis', name: 'Schleckermobil', spruch: 'Kippelt in Kurven, schmeckt nach Vanille.',
    werte: { tempo: 30, kraft: 12, grip: 6.5, gelaende: 0.6, radstand: 2.5, spur: 0.8 },
    lack: '#ff8fb8', dach: '#fff4dc',
    unten: 0.28,
    profil: [[-2.1, 1.12], [1.5, 1.12], [1.85, 1.04], [2.12, 0.86]],
    breite: [[-2.1, 0.88], [-1.6, 0.93], [1.4, 0.93], [2.12, 0.8]],
    kabine: { kontur: [[-2.08, 1.08], [-2.0, 2.05], [-1.7, 2.14], [0.9, 2.14], [1.12, 2.04], [1.72, 1.06]], unten: 0.89, oben: 0.8, fenster: [[-1.35, 0.1], [0.55, 1.35]] },
    raeder: { vorn: 1.25, hinten: -1.25, r: 0.37, b: 0.24, art: 'scheibe', farbe: '#fff4dc' },
    teile: [
      { form: 'kugel', pos: [0.58, 0.78, 2.04], gr: [0.16, 0.16, 0.1], stoff: 'licht', spiegel: true },
      { form: 'box', pos: [0, 0.42, 2.14], gr: [1.7, 0.14, 0.14], stoff: 'chrom' },
      { form: 'box', pos: [0, 0.42, -2.14], gr: [1.76, 0.14, 0.14], stoff: 'chrom' },
      { form: 'box', pos: [0, 0.74, 2.1], gr: [0.7, 0.08, 0.06], stoff: 'chrom' },
      { form: 'box', pos: [0.72, 0.85, -2.1], gr: [0.16, 0.26, 0.06], stoff: 'ruecklicht', spiegel: true },
      { form: 'markise', pos: [0.88, 1.98, -0.62], gr: [0.5, 1.5], stoff: 'markise', spiegel: true },
      { form: 'kegel', pos: [0, 2.62, -0.5], gr: [0.36, 0.95], stoff: 'waffel', dreh: [Math.PI, 0, 0] },
      { form: 'kugel', pos: [0, 3.2, -0.5], gr: [0.42, 0.4, 0.42], stoff: 'vanille' },
      { form: 'kugel', pos: [0, 3.62, -0.5], gr: [0.33, 0.32, 0.33], stoff: 'erdbeere' },
      { form: 'kugel', pos: [0, 3.98, -0.5], gr: [0.1, 0.1, 0.1], stoff: 'kirsche' },
    ],
  },
];
