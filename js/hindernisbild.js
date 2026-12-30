// Zeichnet, was sich im Parcours bewegt: Pfeilflächen, Abrissbirnen, Drehkreuze und Trampoline zu parcours.js.
import * as THREE from '../lib/three.module.js';
import { PFEIL, PENDEL, DREHKREUZ, TRAMPOLIN } from './parcours.js';
import { STAMPFER } from './stafette.js';
import { bodenHoehe } from './gelaende.js';
import { verschmelze, eckig, box, rohr, kugel } from './formen.js';

/** Kachel mit einem Pfeil nach oben, wird fortlaufend verschoben. */
function pfeilBild(grund, hell) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const k = c.getContext('2d');
  k.fillStyle = grund; k.fillRect(0, 0, 128, 128); k.fillStyle = hell;
  k.beginPath(); for (const [x, y] of [[64, 14], [112, 66], [112, 104], [64, 52], [16, 104], [16, 66]]) k.lineTo(x, y); k.fill();
  k.fillStyle = 'rgba(255,255,255,.75)'; k.fillRect(0, 0, 5, 128); k.fillRect(123, 0, 5, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

/** Schild mit dem Solltempo. */
function tempoBild(zahl) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const k = c.getContext('2d');
  k.fillStyle = '#ffffff'; k.fillRect(0, 0, 256, 256); k.lineWidth = 30; k.strokeStyle = '#1f9d4d'; k.beginPath(); k.arc(128, 128, 106, 0, 7); k.stroke();
  k.fillStyle = '#14263b'; k.font = '900 116px "Arial Black", Arial, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(zahl, 128, 136);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export class Hindernisbild {
  constructor(szene, parcours) {
    this.p = parcours;
    // Grün, wenn die Pfeile dem Auto helfen, rot, wenn sie es bremsen
    const stoff = (a, b) => new THREE.MeshBasicMaterial({ map: pfeilBild(a, b), toneMapped: false, polygonOffset: true, polygonOffsetFactor: -22, polygonOffsetUnits: -6 });
    this.stoffe = [stoff('#0a7a3c', '#5dff8f'), stoff('#a3141c', '#ffb09a')];
    this.felder = parcours.felder.map((p, nr) => {
      const X = 4, Z = 9, pos = [], uv = [], idx = [], s = Math.sin(p.w), c = Math.cos(p.w);
      for (let i = 0; i <= Z; i++) for (let j = 0; j <= X; j++) {
        const l = (i / Z - 0.5) * PFEIL.lang, q = (j / X - 0.5) * PFEIL.breite, x = p.x + s * l + c * q, z = p.z + c * l - s * q;
        pos.push(x, bodenHoehe(x, z) + 0.13, z); uv.push(1 - j / X, i / Z * 3);
        if (i < Z && j < X) { const a = i * (X + 1) + j, b = a + 1, d = a + X + 1; idx.push(a, d, b, b, d, d + 1); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      // Die ersten zwei zeigen beide Farben, so gehören beide Stoffe sicher zur Welt und werden mit ihr weggeräumt
      const m = new THREE.Mesh(g, this.stoffe[nr % 2]); m.material.side = THREE.DoubleSide; szene.add(m); return { m, p };
    });
    const gestell = eckig(), matte = Object.assign(eckig(), { polygonOffset: true, polygonOffsetFactor: -20, polygonOffsetUnits: -6 });      // sonst deckt die Straße die Matte zu
    const netz = (teile, o, eltern = szene, stoff = gestell) => { const m = new THREE.Mesh(verschmelze(teile), stoff); m.position.set(o.x, o.y, o.z); m.rotation.y = o.w ?? 0; m.castShadow = m.receiveShadow = true; eltern.add(m); return m; };
    const HOCH = PENDEL.tief + PENDEL.lang;
    this.pendel = parcours.pendel.map(p => {
      const warn = [-1, 1].flatMap(s => Array.from({ length: 6 }, (_, i) => [box(0.5, HOCH / 6 + 0.02, 0.5, s * p.halb, HOCH / 6 * (i + 0.5), 0), i % 2 ? '#23272e' : '#ffc21a']));
      const g = netz([...warn, [box(p.halb * 2 + 0.8, 0.5, 0.6, 0, HOCH + 0.2, 0), '#ffc21a'], ...[-1, 1].map(s => [box(1.4, 0.8, 1.4, s * p.halb, 0, 0), '#8c8478', 'stein'])], p);
      const b = new THREE.Mesh(verschmelze([[rohr(0.07, 0.07, PENDEL.lang, 0, -PENDEL.lang / 2, 0, 6), '#5b626b'], [kugel(PENDEL.r, 0, -PENDEL.lang, 0, 22), '#39404a', 'blech'], [new THREE.TorusGeometry(PENDEL.r * 0.99, 0.13, 6, 30).rotateX(Math.PI / 2).translate(0, -PENDEL.lang, 0), '#ff4a12']]), gestell);
      b.position.y = HOCH; b.castShadow = true; g.add(b); return { b, p };
    });
    this.stampfer = parcours.stampfer.map(p => {
      const H = 7.4, breit = p.halb * 2 - 1.2, streif = Array.from({ length: 8 }, (_, i) => [box(breit / 8, 0.36, STAMPFER.lang + 0.04, (i - 3.5) * breit / 8, 0.18, 0), i % 2 ? '#23272e' : '#ffc21a']);
      const g = netz([...[-1, 1].flatMap(s => [[box(0.7, H, 0.9, s * p.halb, H / 2, 0), '#6a3aa8'], [box(1.4, 0.8, 1.6, s * p.halb, 0, 0), '#8c8478', 'stein']]), [box(p.halb * 2 + 1.2, 0.9, 1.4, 0, H + 0.3, 0), '#6a3aa8']], p);
      const b = new THREE.Mesh(verschmelze([...streif, [box(breit, 1.5, STAMPFER.lang, 0, 1.1, 0), '#8d99a6', 'blech'], ...[-1, 1].map(s => [rohr(0.28, 0.28, 5, s * breit * 0.3, 4.3, 0, 10), '#c8d0d8'])]), gestell);
      b.castShadow = true; g.add(b); return { b, p };
    });
    // Lampen an den Stafettentoren: grün = frei. Schild mit dem Tempo vor beiden Enden
    const leuchte = f => new THREE.MeshBasicMaterial({ color: f, toneMapped: false }); this.lampen = [leuchte('#ff3030'), leuchte('#3dff6e')];
    this.ampeln = parcours.stafetten.flatMap(S => S.tore.map((p, i) => {
      const hoch = S.art === 'pendel' ? HOCH - 0.6 : 7.1, m = new THREE.Mesh(verschmelze([-1, 1].flatMap(s => [-1, 1].map(v => [kugel(0.42, s * (p.halb - 1), hoch, v * 0.75, 12), '#ffffff']))), this.lampen[i % 2]); m.position.set(p.x, p.y, p.z); m.rotation.y = p.w; szene.add(m); return { m, p };
    }));
    for (const S of parcours.stafetten) {
      const bild = new THREE.MeshBasicMaterial({ map: tempoBild(S.soll), toneMapped: false });
      for (const d of [1, -1]) {
        const t = S.tore[d > 0 ? 0 : S.tore.length - 1], q = -d * (t.halb + 0.2), l = -d * 12, x = t.x + Math.sin(t.w) * l + Math.cos(t.w) * q, z = t.z + Math.cos(t.w) * l - Math.sin(t.w) * q, w = t.w + (d > 0 ? Math.PI : 0);
        const mast = netz([[rohr(0.1, 0.1, 5, 0, 1.6, -0.12), '#9aa2aa'], [rohr(1.38, 1.38, 0.1, 0, 0, 0, 32).rotateX(Math.PI / 2).translate(0, 3.6, -0.06), '#9aa2aa']], { x, y: bodenHoehe(x, z), z, w });
        const schild = new THREE.Mesh(new THREE.CircleGeometry(1.3, 32), bild); schild.position.set(0, 3.6, 0.02); mast.add(schild);
      }
    }
    this.kreuze = parcours.kreuze.map(k => {
      const arme = Array.from({ length: DREHKREUZ.arme }, (_, a) => a * 2 * Math.PI / DREHKREUZ.arme).flatMap(a => Array.from({ length: 5 }, (_, i) => { const l = (k.r - 0.6) / 5; return [rohr(0.42, 0.42, l + 0.01, 0, 0, 0, 12).rotateX(Math.PI / 2).translate(0, 0.95, 0.6 + l * (i + 0.5)).rotateY(a), i % 2 ? '#ffffff' : '#ff3d7f']; }));
      return { k, m: netz([[rohr(0.6, 0.75, 1.9, 0, 0.85, 0, 16), '#2d7be0'], [kugel(0.6, 0, 1.85, 0, 14), '#ffd23c'], ...arme], k) };
    });
    this.trampoline = parcours.trampoline.map(t => {
      netz([[new THREE.TorusGeometry(TRAMPOLIN.r, 0.2, 8, 32).rotateX(Math.PI / 2).translate(0, 0.3, 0), '#ff7a14']], t);
      return { t, m: netz([[rohr(TRAMPOLIN.r - 0.1, TRAMPOLIN.r - 0.1, 0.12, 0, 0, 0, 32), '#2436a8'], [rohr(1.5, 1.5, 0.14, 0, 0, 0, 28), '#4fd6ff'], [rohr(0.75, 0.75, 0.16, 0, 0, 0, 24), '#ffffff']], { ...t, y: t.y + 0.3 }, szene, matte) };
    });
  }
  zeichne(dt, f) {
    for (const s of this.stoffe) s.map.offset.y = (s.map.offset.y - dt * 1.5) % 1;
    const da = o => Math.hypot(o.x - f.x, o.z - f.z) < 260;
    for (const { m, p } of this.felder) if ((m.visible = da(p))) m.material = this.stoffe[Math.cos(f.w - p.w) >= 0 ? 0 : 1];
    for (const { b, p } of this.pendel) b.rotation.z = p.winkel;
    for (const { b, p } of this.stampfer) b.position.y = p.unten;
    for (const { m, p } of this.ampeln) m.material = this.lampen[p.frei ? 1 : 0];
    for (const { m, k } of this.kreuze) m.rotation.y = k.dreh;
    for (const { m, t } of this.trampoline) m.position.y = t.y + 0.3 + (t.seit < 1.2 ? Math.sin(t.seit * 22) * 0.22 * Math.exp(-t.seit * 4) : 0);
  }
}
