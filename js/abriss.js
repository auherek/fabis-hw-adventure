// Zeichnet Risse, wackelnde Häuser und Trümmer zu haeuser.js.
import * as THREE from '../lib/three.module.js';
import { wandPunkt } from './haeuser.js';
import { verschmelze, eckig } from './formen.js';

export class Abriss {
  constructor(szene, haeuser) {
    this.szene = szene; this.hilf = new THREE.Object3D(); this.hilf.rotation.order = 'YXZ';
    this.spalt = new THREE.MeshBasicMaterial({ color: '#2b221d', side: THREE.DoubleSide });
    this.stein = eckig(); this.wuerfel = verschmelze([[new THREE.BoxGeometry(1, 1, 1), '#ffffff', 'lehm']]);
    this.bilder = haeuser.liste.map(h => ({ h, netz: h.plan.netz, risse: [], brocken: null, wackeln: 0, wuchs: 1 }));
  }
  /** Nach einem Treffer wackelt das Haus. */
  ruettle(haus) { this.bilder.find(b => b.h === haus).wackeln = 1; }
  #riss(p, { seite, strecken }) {
    const pos = [], vor = p.rund ? 0.08 : 0.2;
    for (const { u1, y1, d1, u2, y2, d2 } of strecken) {
      const l = Math.hypot(u2 - u1, y2 - y1), qu = (y2 - y1) / l, qy = -(u2 - u1) / l, w = (u, y) => wandPunkt(p, seite, u, y, vor);
      const a = w(u1 + qu * d1, y1 + qy * d1), b = w(u1 - qu * d1, y1 - qy * d1), c = w(u2 + qu * d2, y2 + qy * d2), d = w(u2 - qu * d2, y2 - qy * d2);
      pos.push(...a, ...b, ...c, ...b, ...d, ...c);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return new THREE.Mesh(g, this.spalt);
  }
  zeichne(dt, zeit) {
    for (const b of this.bilder) {
      const { h, netz } = b, p = h.plan;
      while (b.risse.length < h.risse.length) { const m = this.#riss(p, h.risse[b.risse.length]); netz.add(m); b.risse.push(m); }
      if (!h.risse.length && b.risse.length) { for (const m of b.risse) { m.removeFromParent(); m.geometry.dispose(); } b.risse = []; }
      if (h.truemmer && !b.brocken) {
        const c = new THREE.Color(), teile = h.truemmer.teile; netz.visible = false;
        b.brocken = new THREE.InstancedMesh(this.wuerfel, this.stein, teile.length);
        teile.forEach((q, i) => b.brocken.setColorAt(i, c.set(q.farbe)));
        b.brocken.castShadow = b.brocken.receiveShadow = true; b.brocken.frustumCulled = false; b.frisch = true; this.szene.add(b.brocken);
      }
      if (!h.truemmer && b.brocken) { b.brocken.removeFromParent(); b.brocken.dispose(); b.brocken = null; netz.visible = true; b.wuchs = 0; b.wackeln = 0; }
      if (b.brocken && (h.truemmer.wach || b.frisch)) {
        const o = this.hilf; b.frisch = false;
        h.truemmer.teile.forEach((q, i) => { o.position.set(q.x, q.y, q.z); o.rotation.set(q.nick, q.w, q.kipp); o.scale.set(q.b, q.h, q.t); o.updateMatrix(); b.brocken.setMatrixAt(i, o.matrix); });
        b.brocken.instanceMatrix.needsUpdate = true;
      }
      if (b.wuchs < 1) { b.wuchs = Math.min(1, b.wuchs + dt); netz.scale.y = Math.max(0.01, b.wuchs * (2 - b.wuchs)); }
      if (b.wackeln || h.schaden || netz.rotation.z) {
        // je mehr Schaden, desto schiefer steht es
        b.wackeln = Math.max(0, b.wackeln - dt * 1.6);
        netz.rotation.z = h.schaden * 0.007 + Math.sin(zeit * 42) * b.wackeln * 0.022;
      }
    }
  }
}
