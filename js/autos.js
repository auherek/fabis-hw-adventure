// Baupläne der Autos. Alle Maße in Metern, z zeigt nach vorn, y nach oben, x = 0 ist die Mitte.
// Ein Bauplan lässt sich direkt von Fotos abmessen:
//   profil  = Oberkante der Karosserie von hinten nach vorn  (Foto von der Seite)
//   kabine  = Umriss von Scheiben und Dach                   (Foto von der Seite)
//   breite  = halbe Breite an mehreren Stellen               (Foto von oben)
//   teile   = Anbauten: Lampen, Stoßstangen, Spoiler ...     (Fotos von vorn und hinten)

//   mulde   = wie viel tiefer die Mitte zwischen den Kotflügeln liegt (Fotos von vorn und oben)
//   aufdrucke = Bilder aus aufdrucke.js in Foto-Pixeln; mass: mitte = Pixel der Automitte,
//               null = Pixel des Bodens (bzw. der Mittellinie), m = Pixel je Meter
// Autos ohne profil bestehen nur aus teile (siehe Gelbe Katze).

/** Bogen für Umrisse: Punkte [z, y] um (z, y) mit Radius r, Winkel in Grad (0 = vorn, 90 = oben). */
const bogen = (z, y, r, von, bis, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const w = (von + (bis - von) * i / n) * Math.PI / 180; return [z + r * Math.cos(w), y + r * Math.sin(w)]; });

/** Drei Zehen nebeneinander, die einem Weg folgen: Pfoten der Katze. */
const zehen = (weg, r) => [-1, 0, 1].map(i => ({ form: 'schlauch', stoff: 'lack', spiegel: true, rund: 12, punkte: weg.map(([x, y, z]) => [x + i * r * 1.55, y - Math.abs(i) * 0.02, z - Math.abs(i) * 0.05, r]) }));

export const AUTOS = [
  {
    id: 'van', name: 'Blauer Van', spruch: 'Platz für alle, und Chrom für zwei.', foto: 'blauer-van',
    werte: { tempo: 38, kraft: 14, grip: 7.8, gelaende: 0.65, radstand: 2.87, spur: 0.84 },
    lack: '#1236a6', matt: true, glas: '#ea7d0a', unten: 0.46,
    profil: [[-2.12, 1.24], [0.95, 1.17], [1.35, 1.24], [1.8, 1.12], [2.05, 1.0], [2.2, 0.82]],
    breite: [[-2.12, 0.84], [-1.6, 0.87], [1.2, 0.87], [2.2, 0.76]],
    kabine: { kontur: [[-2.12, 1.2], [-2.06, 1.76], [0.55, 1.74], [0.95, 1.68], [1.4, 1.18]], unten: 0.8, oben: 0.66, fenster: [[-1.66, -1.27], [-1.08, -0.1], [0.08, 1.12]], heckZu: true },
    raeder: { vorn: 1.39, hinten: -1.48, r: 0.42, rVorn: 0.38, b: 0.24, art: 'stern', farbe: '#ffb636', reifen: '#ff5f14', tief: '#d94a0a' },
    aufdrucke: [{ bild: 'van', art: 'seite', x: [440, 1790], y: [365, 640], mass: { mitte: 950, null: 835, m: 411 } }],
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
    id: 'flitzer', name: 'Roter Flitzer', spruch: 'So flach, dass Ameisen den Kopf einziehen.', foto: 'roter-flitzer',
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
    id: 'katze', name: 'Gelbe Katze', spruch: 'Schnurrt laut und frisst nur Benzin.', foto: 'gelbe-katze',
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
    id: 'blitz', name: 'Roter Blitz', spruch: 'Flach, schnell und ein bisschen eingebildet.',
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
    id: 'kraxler', name: 'Kraxler', spruch: 'Straßen sind für ihn nur ein Vorschlag.',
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
    id: 'eiswagen', name: 'Schleckermobil', spruch: 'Kippelt in Kurven, schmeckt nach Vanille.',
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
