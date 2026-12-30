// Zeichnet die geheimen Kettenreaktionen aus kette.js und das veränderte Aussehen des Autos.
import * as THREE from '../lib/three.module.js';
import { KETTE, FINALE } from './kette.js';
import { bodenHoehe } from './gelaende.js';
import { verschmelze, eckig, box, rohr, kugel } from './formen.js';

const BUNT = ['#e5382f', '#ff9a1e', '#ffd23c', '#3bab54', '#2d7be0', '#8a5cf0'];

export class Kettenbild {
  constructor(szene, ketten, T) {
    const stoff = eckig(false), h = this.hilf = new THREE.Object3D(); h.rotation.order = 'YXZ';
    const netz = (teile, o, eltern = szene) => { const m = new THREE.Mesh(verschmelze(teile), stoff); m.position.set(o.x, o.y, o.z); m.rotation.y = o.w ?? 0; m.castShadow = m.receiveShadow = true; eltern.add(m); return m; };
    this.liste = ketten.map(k => {
      const H = KETTE.stein, g = new THREE.Group(); szene.add(g);
      // Dominosteine kippen um ihre untere Vorderkante
      const punkte = [-0.45, 0.45].map(y => [kugel(0.13, 0, H * 0.5 + y, 0.17, 8), '#ffffff']), steine = new THREE.InstancedMesh(verschmelze([[box(1.15, H, 0.32, 0, H / 2, 0), '#ffffff', 'glatt'], [box(1.0, 0.06, 0.34, 0, H / 2, 0), '#d8d8d8'], ...punkte]), stoff.clone(), k.steine.length);
      k.steine.forEach((_, i) => steine.setColorAt(i, new THREE.Color(BUNT[i % 6]))); steine.castShadow = steine.receiveShadow = true; steine.frustumCulled = false; g.add(steine);
      // Zwei Schienen, Schwellen und Pfosten
      const kurve = q => new THREE.CatmullRomCurve3(k.bahn.filter((_, i) => i % 3 === 0).map((p, i, l) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z); return new THREE.Vector3(p.x + (b.z - a.z) / d * q, p.y + 0.15, p.z - (b.x - a.x) / d * q); }));
      const teile = [0.45, -0.45].map(q => [new THREE.TubeGeometry(kurve(q), 80, 0.09, 6), '#ff7a14']);
      k.bahn.forEach((p, i) => { if (i % 10 || i > 85) return; const y = bodenHoehe(p.x, p.z) - 0.5; teile.push([rohr(0.12, 0.16, p.y - y, p.x, (p.y + y) / 2, p.z), '#e8edf2']); });
      netz(teile, { x: 0, y: 0, z: 0 }, g);
      const ball = netz([[kugel(0.72, 0, 0, 0, 18), '#c0c8d2', 'blech'], [new THREE.TorusGeometry(0.71, 0.05, 6, 24), '#e5382f']], k.bahn[0], g);
      // Wippe mit Gewicht, darüber die Glocke
      const W = k.wippe, fuss = netz([[new THREE.CylinderGeometry(0.1, 0.7, 0.9, 4).translate(0, 0.45, 2.2), '#6a3aa8'], [box(0.25, 7.6, 0.25, 1.5, 3.8, 4), '#8a5a34', 'holz'], [box(1.8, 0.25, 0.25, 0.7, 7.5, 4), '#8a5a34', 'holz']], W, g);
      const brett = netz([[box(0.9, 0.14, 4.4), '#ffd23c', 'holz']], { x: 0, y: 0.95, z: 2.2 }, fuss), gewicht = netz([[box(0.7, 0.7, 0.7, 0, 0.35, 0), '#e5382f']], { x: 0, y: 0.6, z: 4 }, fuss);
      const glocke = netz([[new THREE.LatheGeometry([[0, 0], [0.3, -0.05], [0.42, -0.6], [0.72, -1]].map(p => new THREE.Vector2(...p)), 16), '#ffc21a'], [kugel(0.14, 0, -1, 0, 8), '#8a5a34']], { x: 0, y: 7.4, z: 4 }, fuss); glocke.material = new THREE.MeshStandardMaterial({ color: '#ffc21a', metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide });
      // Platte: fast unsichtbar im Gras, darunter der Aufzug
      const R = KETTE.platte, platte = netz([[rohr(R, R, 0.3, 0, 0, 0, 24), T.boden.wiese, 'stein'], [rohr(R * 0.72, R * 0.72, 0.32, 0, 0, 0, 24), T.boden.dunkel, 'stein']], { x: k.x, y: k.y + 0.02, z: k.z, w: k.w }, g);
      const saeule = netz([[rohr(0.7, 0.7, KETTE.hoch, 0, -KETTE.hoch / 2, 0, 14), '#9aa2aa', 'blech'], ...[1, 3, 5].map(y => [rohr(0.78, 0.78, 0.3, 0, -y, 0, 14), '#ffc21a'])], { x: 0, y: -0.15, z: 0 }, platte); saeule.visible = false;
      const glanz = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: '#fff3a0', toneMapped: false }), 5); glanz.frustumCulled = false; g.add(glanz);
      return { k, g, steine, ball, brett, gewicht, glocke, platte, saeule, glanz };
    });
  }
  zeichne(zeit, f) {
    const h = this.hilf;
    for (const o of this.liste) {
      const { k, g, steine, ball, brett, gewicht, glocke, platte, saeule, glanz } = o;
      const weit = Math.hypot(k.x - f.x, k.z - f.z); g.visible = weit < 320 || !!f.halt; if (!g.visible) continue;
      const steht = k.zeit < 0, neu = k.laeuft || steht !== o.steht; o.steht = steht; h.scale.setScalar(1);
      if (neu) { k.steine.forEach((s, i) => { h.position.set(s.x, s.y - 0.05, s.z); h.rotation.set(k.neigung(i), s.w, 0); h.updateMatrix(); steine.setMatrixAt(i, h.matrix); }); steine.instanceMatrix.needsUpdate = true; }
      const b = k.kugel(), Z = k.zeiten, t = k.zeit - Z.wippe; ball.position.set(b.x, b.y, b.z); ball.rotation.set(b.weg * 60, k.wippe.w, 0, 'YXZ');
      brett.rotation.x = t < 0 ? 0.2 : t < 0.15 ? 0.2 - t / 0.15 * 0.4 : -0.2; gewicht.position.y = 0.55 + (t > 0 ? 0.75 : 0) + k.gewicht();
      const kl = k.zeit - Z.glocke; glocke.rotation.x = kl > 0 && kl < 3 ? Math.sin(kl * 14) * 0.5 * Math.exp(-kl) : 0;
      platte.position.y = k.y + 0.02 + k.hub - (k.laeuft && k.zeit < 0.4 ? 0.12 : 0); saeule.visible = k.hub > 0.05;
      // Ein schwaches Glitzern verrät die Stelle erst aus der Nähe
      glanz.visible = k.zeit < 0 && weit < 45; if (glanz.visible) { for (let i = 0; i < 5; i++) { const a = i * 1.257 + zeit * 0.5; h.position.set(k.x + Math.sin(a) * 1.4, k.y + 0.5 + 0.35 * Math.sin(zeit * 2 + i * 2), k.z + Math.cos(a) * 1.4); h.rotation.set(0, zeit * 2, 0); h.scale.setScalar(Math.max(0, Math.sin(zeit * 3 + i * 1.9)) + 0.01); h.updateMatrix(); glanz.setMatrixAt(i, h.matrix); } glanz.instanceMatrix.needsUpdate = true; }
    }
  }
}

/** Neues Aussehen für eine Weile: Regenbogenlack oder geschrumpft. Räumt beim Autowechsel selbst auf. */
export class Verkleidung {
  constructor() { this.art = null; this.rest = 0; this.gross = 1; this.stoffe = null; }
  setze(art, auto) { this.#zurueck(); this.art = art; this.rest = FINALE[art].dauer; this.auto = auto; if (art === 'regenbogen') { this.stoffe = new Map(); auto.gruppe.traverse(o => { for (const m of [o.material ?? []].flat()) if (m.emissive && !this.stoffe.has(m)) this.stoffe.set(m, [m.emissive.clone(), m.emissiveIntensity]); }); } }
  #zurueck() { if (this.stoffe) for (const [m, [f, i]] of this.stoffe) { m.emissive.copy(f); m.emissiveIntensity = i; } this.stoffe = null; this.art = null; }
  /** Nach allem anderen aufrufen, was die Größe des Autos setzt. Liefert true, wenn es gerade endet. */
  zeichne(dt, zeit, auto) {
    let ende = false; if (this.art && (auto !== this.auto || (this.rest -= dt) <= 0)) { ende = auto === this.auto; this.#zurueck(); if (!ende) this.gross = 1; }
    this.gross += ((this.art === 'mini' ? FINALE.mini.gross : 1) - this.gross) * (1 - Math.exp(-dt * 5)); if (Math.abs(this.gross - 1) > 0.002) auto.gruppe.scale.multiplyScalar(this.gross);
    if (this.stoffe) { let i = 0; for (const m of this.stoffe.keys()) { m.emissive.setHSL((zeit * 0.35 + i++ * 0.13) % 1, 1, 0.5); m.emissiveIntensity = 0.75; } }
    return ende;
  }
}
