// Sichtbare Sammelstücke (Blitz, Stern, Flügel) sowie Flügel und Flammen am Auto.
import * as THREE from '../lib/three.module.js';
import { RIESE } from './talente.js';
import { verschmelze, gestalt } from './formen.js';

const form = p => new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));
const dick = (f, tiefe) => new THREE.ExtrudeGeometry(f, { depth: tiefe, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 }).translate(0, 0, -tiefe / 2);
const STERN = Array.from({ length: 10 }, (_, i) => { const w = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.27 : 0.6; return [r * Math.cos(w), r * Math.sin(w)]; });
const BLITZ = [[0.15, 0.95], [-0.5, -0.1], [-0.08, -0.1], [-0.2, -0.95], [0.5, 0.18], [0.08, 0.18]];
/** Kleines Flugzeug von oben, als Sammelstück. */
const FLIEGER = [[0, 0.95], [0.14, 0.75], [0.15, 0.3], [1.05, -0.12], [1.05, -0.34], [0.15, -0.14], [0.11, -0.55], [0.42, -0.76], [0.42, -0.92], [0, -0.82]];
export class Dinge {
  constructor(szene, liste) {
    const arten = {
      stern: [dick(form(STERN), 0.16), '#ffd21f', '#c87800'],
      blitz: [dick(form(BLITZ), 0.2), '#25d7ff', '#0a78d8'],
      fluegel: [dick(form([...FLIEGER, ...FLIEGER.slice(1, -1).reverse().map(([x, y]) => [-x, y])]), 0.14), '#ffffff', '#5a86d8'],
      schatz: [gestalt('truhe').translate(0, -0.6, 0).scale(1.2, 1.2, 1.2), '#ffffff', '#3a2400'],
    };
    this.gruppen = Object.entries(arten).map(([art, [geo, farbe, glut]]) => {
      const dinge = liste.filter(d => d.art === art);
      const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: farbe, vertexColors: !!geo.attributes.color, emissive: glut, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.1 }), dinge.length);
      m.castShadow = true; m.frustumCulled = false; szene.add(m);
      return { m, dinge, gross: dinge.map(() => 1) };
    });
    this.hilf = new THREE.Object3D();
  }
  /** Drehen und schweben; Eingesammeltes verschwindet mit einem kurzen Hüpfer, Entferntes wird nicht gezeichnet. */
  zeichne(dt, zeit, x, z) {
    const h = this.hilf;
    for (const g of this.gruppen) {
      let n = 0;
      g.dinge.forEach((d, i) => {
        g.gross[i] += ((d.weg ? 0 : 1) - g.gross[i]) * (1 - Math.exp(-dt * 9));
        if (g.gross[i] < 0.02 || Math.abs(d.x - x) > 260 || Math.abs(d.z - z) > 260) return;
        h.position.set(d.x, d.y + Math.sin(zeit * 2.4 + i) * 0.14 + (1 - g.gross[i]) * 2.5, d.z);
        h.rotation.y = d.art === 'schatz' ? Math.sin(zeit) * 0.4 : zeit * 2 + i * 0.5; h.scale.setScalar(g.gross[i]); h.updateMatrix(); g.m.setMatrixAt(n++, h.matrix);
      });
      g.m.count = n; g.m.instanceMatrix.needsUpdate = true;
    }
  }
}

/** Kippt die einzelnen Bäume im gemeinsamen Netz. */
export class Waldarbeit {
  constructor() { this.hilf = new THREE.Object3D(); this.achse = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.oben = new THREE.Vector3(0, 1, 0); }
  zeichne(baeume) {
    for (const b of baeume.aktiv) if (b.neu) {
      const h = this.hilf; h.position.set(b.x, b.y, b.z); h.scale.setScalar(b.s * b.gross);
      h.quaternion.setFromAxisAngle(this.achse.set(b.dz, 0, -b.dx), b.kipp).multiply(this.q.setFromAxisAngle(this.oben, b.w)); h.updateMatrix();
      b.netz.setMatrixAt(b.nr, h.matrix); b.netz.instanceMatrix.needsUpdate = true;
      if (!b.netz.userData.weiter) { b.netz.userData.weiter = true; b.netz.boundingSphere.radius += 12; }
    }
    baeume.aufraeumen();
  }
}
/** Macht Talente sichtbar: Ring ums Auto, Druckwelle, Blitze, Eisspur, Riese, Tarnkappe. */
export class Kraftbild {
  constructor(szene) {
    const ring = () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 8, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); m.visible = false; m.frustumCulled = false; szene.add(m); return m; };
    this.ringe = [ring(), ring(), ring()]; this.welle = ring(); this.wellenzeit = 1; this.weite = 26; this.gross = 1; this.tarn = 0; this.getarnt = null;
    this.blitze = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.ShapeGeometry(form(BLITZ)).scale(4, 9, 1), new THREE.MeshBasicMaterial({ color: '#fff27a', side: THREE.DoubleSide, fog: false })); m.visible = false; szene.add(m); return m; });
    this.eis = new THREE.InstancedMesh(new THREE.CylinderGeometry(2.6, 2.6, 0.08, 9), new THREE.MeshStandardMaterial({ color: '#c9f3ff', roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.85 }), 60); this.eis.frustumCulled = false; this.eis.count = 0; szene.add(this.eis);
    this.schollen = []; this.hilf = new THREE.Object3D();
  }
  /** Druckwelle; mit weite 26 auch Blitze ringsum. */
  stosse(x, y, z, farbe, weite = 7) {
    this.welle.position.set(x, y + 0.6, z); this.welle.material.color.set(farbe); this.wellenzeit = 0; this.weite = weite;
    if (weite > 20) this.blitze.forEach((b, i) => { const a = i * 1.047 + 0.4, r = 9 + (i % 3) * 6; b.position.set(x + Math.sin(a) * r, y + 8, z + Math.cos(a) * r); b.rotation.y = a; });
  }
  zeichne(dt, zeit, f, auto, talente) {
    const art = f.kraft?.art, p = auto.gruppe.position, h = this.hilf;
    this.ringe.forEach((m, i) => {
      m.visible = art === 'magnet'; if (!m.visible) return;
      const t = (zeit * 0.8 + i / 3) % 1; m.position.set(p.x, p.y + 0.5, p.z); m.scale.setScalar(1.5 + (1 - t) * 14); m.material.color.set(talente.magnet.farbe); m.material.opacity = t * 0.7;
    });
    this.wellenzeit = Math.min(1, this.wellenzeit + dt * 1.8); const t = this.wellenzeit;
    this.welle.visible = t < 1; this.welle.scale.set(1 + t * this.weite, 1 + t * 8, 1 + t * this.weite); this.welle.material.opacity = 1 - t;
    this.blitze.forEach((b, i) => { b.visible = this.weite > 20 && t < 0.6 && Math.sin(t * 60 + i * 2) > -0.3; });
    // Riese: wächst und schrumpft federnd, auf Schienen in Normalgröße
    this.gross += ((art === 'riese' && !f.bahn && !f.looping ? RIESE : 1) - this.gross) * (1 - Math.exp(-dt * 6)); auto.gruppe.scale.setScalar(this.gross);
    // Tarnkappe
    if (this.getarnt && (art !== 'geist' || this.getarnt.auto !== auto)) { for (const [m, alt] of this.getarnt.liste) Object.assign(m, alt, { needsUpdate: true }); this.getarnt = null; }
    if (art === 'geist' && !this.getarnt) {
      const liste = new Map(); auto.gruppe.traverse(o => { for (const m of [o.material ?? []].flat()) if (!liste.has(m)) { liste.set(m, { transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite }); Object.assign(m, { transparent: true, opacity: 0.24, depthWrite: false, needsUpdate: true }); } }); this.getarnt = { auto, liste };
    }
    // Eisspur
    if (art === 'eis' && f.amBoden) { const l = this.schollen.at(-1); if (!l || Math.hypot(l.x - f.x, l.z - f.z) > 1.7) this.schollen.push({ x: f.x, y: f.y - 0.01, z: f.z, w: zeit * 9, t: 0 }); if (this.schollen.length > 60) this.schollen.shift(); }
    if (this.schollen.length) {
      for (const s of this.schollen) s.t += dt; this.schollen = this.schollen.filter(s => s.t < 3.5);
      this.schollen.forEach((s, i) => { h.position.set(s.x, s.y, s.z); h.rotation.set(0, s.w, 0); h.scale.setScalar(Math.min(1, s.t * 6 + 0.3, (3.5 - s.t) * 2)); h.updateMatrix(); this.eis.setMatrixAt(i, h.matrix); }); this.eis.instanceMatrix.needsUpdate = true;
    }
    this.eis.count = this.schollen.length;
  }
}
/** Armaturenbrett mit Lenkrad für die Ich-Sicht; hängt an der Kamera und liegt immer obenauf. */
export class Lenkrad {
  constructor(kamera) {
    this.gruppe = new THREE.Group(); this.rad = new THREE.Group(); let ordnung = 900;
    const dazu = (ziel, geo, farbe, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.55, depthTest: false, depthWrite: false, transparent: true, fog: false })); m.position.set(x, y, z); m.renderOrder = ordnung++; m.frustumCulled = false; ziel.add(m); return m; };
    this.brett = dazu(this.gruppe, new THREE.CylinderGeometry(3.2, 3.2, 0.5, 48, 1).rotateX(Math.PI / 2).scale(1, 0.12, 1), '#23272e', 0, -0.93, -1.05);
    for (const w of [0, 2.2, -2.2]) dazu(this.rad, new THREE.BoxGeometry(0.06, 0.27, 0.03).translate(0, -0.14, 0).rotateZ(w), '#3b4148');
    dazu(this.rad, new THREE.TorusGeometry(0.29, 0.034, 10, 40), '#15181d'); dazu(this.rad, new THREE.CylinderGeometry(0.085, 0.085, 0.04, 24).rotateX(Math.PI / 2), '#ff5a13');
    dazu(this.rad, new THREE.BoxGeometry(0.05, 0.075, 0.075), '#ffd23c', 0, 0.29, 0);       // Marke oben, damit man die Drehung sieht
    this.rad.position.set(0, -0.5, -1); this.gruppe.add(this.rad); kamera.add(this.gruppe);
  }
  zeichne(sichtbar, lenk, seiten) { this.gruppe.visible = sichtbar; this.rad.scale.setScalar(Math.min(1, 0.35 + seiten * 0.6)); this.rad.rotation.z = -lenk * 1.5; }
}

/** Luftblasen auf dem Grund des Sees. */
export class Blasen {
  constructor(szene, unterwasser) {
    const stoff = new THREE.MeshStandardMaterial({ color: '#d9f8ff', emissive: '#5fd0ff', emissiveIntensity: 0.55, roughness: 0.05, transparent: true, opacity: 0.7, fog: false }), geo = new THREE.SphereGeometry(1, 18, 14);
    this.liste = unterwasser.blasen.map(b => { const m = new THREE.Group(); for (const [x, y, r] of [[0, 0.2, 0.95], [0.8, 1.3, 0.4], [-0.5, 1.8, 0.25]]) { const k = new THREE.Mesh(geo, stoff); k.position.set(x, y, 0); k.scale.setScalar(r); m.add(k); } m.position.set(b.x, b.y, b.z); szene.add(m); return { b, m }; });
  }
  zeichne(zeit) { this.liste.forEach(({ b, m }, i) => { m.visible = !b.weg; m.position.y = b.y + Math.sin(zeit * 2 + i) * 0.25; m.rotation.y = zeit * 0.8 + i; }); }
}

/** Ringe, Gewitterwolken und Ballons der Himmelsrunde. */
export class Himmel {
  constructor(szene, luft) {
    this.hilf = new THREE.Object3D();
    this.ringe = ['gold', 'blau'].map(art => {
      const liste = luft.ringe.filter(d => d.art === art), gold = art === 'gold';
      const m = new THREE.InstancedMesh(new THREE.TorusGeometry(5.5, 0.42, 10, 40), new THREE.MeshStandardMaterial({ color: gold ? '#ffcf24' : '#25c8ff', emissive: gold ? '#d98200' : '#0a78e0', emissiveIntensity: 0.7, roughness: 0.3 }), liste.length);
      m.frustumCulled = false; szene.add(m);
      return { m, liste, gross: liste.map(() => 1) };
    });
    const klumpen = (r, x, y, z) => new THREE.IcosahedronGeometry(r, 2).translate(x, y, z);
    const grau = new THREE.MeshStandardMaterial({ color: '#59606e', roughness: 1 }), gelb = new THREE.MeshBasicMaterial({ color: '#ffe23c' });
    this.wolken = luft.wolken.map(d => {
      const g = new THREE.Group();
      for (const k of [[3.6, 0, 0, 0], [2.7, 3.4, -0.5, 0.6], [2.8, -3.3, -0.4, -0.5], [2.3, 0.8, 1.9, 0.8], [2, -1.6, 1.7, -0.9]]) g.add(new THREE.Mesh(klumpen(...k), grau));
      const blitze = [-1.8, 1.5].map(x => { const b = new THREE.Mesh(new THREE.ShapeGeometry(form(BLITZ)).scale(2, 2.4, 1), gelb.clone()); b.material.side = THREE.DoubleSide; b.position.set(x, -4.6, 0); g.add(b); return b; });
      g.position.set(d.x, d.y, d.z); g.rotation.y = d.w; szene.add(g);
      return { g, d, blitze };
    });
    const farben = [['#e8322c', '#ffffff'], ['#2d7be0', '#ffd23c'], ['#ff7a14', '#fff4dc'], ['#37a04a', '#ffffff'], ['#c23a9a', '#ffd23c']];
    this.ballons = luft.ballons.map(d => {
      const g = new THREE.Group(), huelle = new THREE.SphereGeometry(5, 24, 18), p = huelle.attributes.position, col = [], c = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i); if (y < 0) { const s = 1 - 0.45 * (y / 5) ** 2; p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); p.setY(i, y * 1.25); }
        c.set(farben[d.nr % 5][Math.floor(i % 25 / 3) % 2]); col.push(c.r, c.g, c.b);
      }
      huelle.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); huelle.computeVertexNormals();
      const ballon = new THREE.Mesh(huelle, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
      const korb = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.8, 1.3, 12), new THREE.MeshStandardMaterial({ color: '#9a6a38', roughness: 0.9 })); korb.position.y = -9;
      g.add(ballon, korb);
      for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 5), korb.material); s.position.set(x * 1.05, -7.2, z * 1.05); g.add(s); }
      g.position.set(d.x, d.y, d.z); g.traverse(o => { o.castShadow = true; }); szene.add(g);
      return { g, d, ballon };
    });
  }
  zeichne(dt, zeit) {
    const h = this.hilf;
    for (const g of this.ringe) {
      g.liste.forEach((d, i) => {
        g.gross[i] += ((d.weg ? 0 : 1) - g.gross[i]) * (1 - Math.exp(-dt * 8));
        h.position.set(d.x, d.y, d.z); h.rotation.set(0, d.w, 0); h.scale.setScalar(Math.max(0.001, g.gross[i]) * (1 + 0.04 * Math.sin(zeit * 3 + i))); h.updateMatrix(); g.m.setMatrixAt(i, h.matrix);
      });
      g.m.instanceMatrix.needsUpdate = true;
    }
    for (const { g, d, blitze } of this.wolken) { g.position.y = d.y + Math.sin(zeit * 0.9 + d.s) * 0.5; blitze.forEach((b, i) => { b.visible = d.weg > 3 || Math.sin(zeit * 5 + d.s + i * 2) > 0.55; }); }
    for (const { g, d, ballon } of this.ballons) { g.rotation.set(Math.sin(zeit * 0.7 + d.nr) * 0.05, zeit * 0.1 + d.nr, 0); const w = d.weg ? Math.sin(d.weg * 22) * 0.14 * d.weg : 0; ballon.scale.set(1 + w, 1 - w, 1 + w); }
  }
}

/** Flügel und Flammen, die an jedes Auto passen. */
export class Extras {
  constructor() {
    this.gruppe = new THREE.Group();
    // Starre Tragfläche mit roter Spitze, Triebwerk und Propeller; x nach außen, z nach vorn
    const blech = (f, metall = 0.2) => new THREE.MeshStandardMaterial({ color: f, roughness: 0.35, metalness: metall }), weiss = blech('#f3f6fa'), rot = blech('#e0261c'), dunkel = blech('#2a2e36'), silber = blech('#cfd6de', 0.8);
    const flaeche = (p, dicke) => new THREE.ExtrudeGeometry(form(p.map(([x, z]) => [x, -z])), { depth: dicke, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }).rotateX(-Math.PI / 2);
    this.propeller = [];
    this.fluegel = [1, -1].map(s => {
      const halter = new THREE.Group(), g = new THREE.Group(), dazu = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
      dazu(flaeche([[0, 0.65], [2.5, 0.2], [2.5, -0.4], [0, -0.65]], 0.1), weiss);
      dazu(flaeche([[2.5, 0.2], [2.95, 0.08], [2.95, -0.36], [2.5, -0.4]], 0.1), rot);
      dazu(flaeche([[0.5, -0.5], [2.2, -0.34], [2.2, -0.48], [0.5, -0.68]], 0.05), silber, 0, 0.03, -0.04);      // Landeklappe
      dazu(new THREE.BoxGeometry(0.06, 0.5, 0.42), rot, 2.96, 0.24, -0.16).rotation.z = -0.2;
      dazu(new THREE.CylinderGeometry(0.2, 0.15, 1.15, 16).rotateX(Math.PI / 2), silber, 1.35, -0.1, 0.35);
      const nabe = dazu(new THREE.ConeGeometry(0.13, 0.26, 14).rotateX(Math.PI / 2), rot, 1.35, -0.1, 1.05);
      for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.03).translate(0, 0.36, 0), dunkel); b.rotation.z = i * Math.PI * 2 / 3; nabe.add(b); }
      this.propeller.push(nabe);
      g.scale.x = s; halter.add(g); this.gruppe.add(halter);
      return { halter, s };
    });
    const aussen = new THREE.MeshBasicMaterial({ color: '#ff7a14', transparent: true, opacity: 0.85 }), kern = new THREE.MeshBasicMaterial({ color: '#fff2a0' });
    this.flammen = [1, -1].map(s => {
      const g = new THREE.Group();
      for (const [r, l, mat] of [[0.22, 1.7, aussen], [0.12, 1, kern]]) g.add(new THREE.Mesh(new THREE.ConeGeometry(r, l, 12).rotateX(-Math.PI / 2).translate(0, 0, -l / 2), mat));
      this.gruppe.add(g);
      return { g, s };
    });
    this.auf = 0;
  }
  /** plan und Höhe des Autos bestimmen, wo alles sitzt. */
  anbauen(auto, plan) {
    auto.aufbau.add(this.gruppe);
    const hoehe = Math.min(auto.hoch * 0.62, 1.7), heck = plan.raeder.hinten - 0.75;
    for (const f of this.fluegel) f.halter.position.set(f.s * plan.werte.spur * 0.85, hoehe, 0);
    for (const f of this.flammen) f.g.position.set(f.s * 0.38, plan.unten ? plan.unten + 0.28 : 0.7, heck);
  }
  zeichne(dt, zeit, f, bereit) {
    // angelegt = Flügel eingesammelt, ausgebreitet = im Flug
    const ziel = f.flug ? 1 : bereit ? 0.36 + 0.06 * bereit : 0;
    this.auf += (ziel - this.auf) * (1 - Math.exp(-dt * 7));
    for (const w of this.fluegel) {
      w.halter.visible = this.auf > 0.03; w.halter.scale.setScalar(this.auf);
w.halter.rotation.z = w.s * (f.flug ? 0.07 : 0.16);
    }
    for (const p of this.propeller) p.rotation.z += dt * (f.flug ? (f.flug.rest ? 34 : 7) : 3);
    for (const b of this.flammen) { b.g.visible = f.boost > 0; const s = Math.min(1, f.boost * 3); b.g.scale.set(s, s, s * (0.8 + Math.random() * 0.5)); }
  }
}
