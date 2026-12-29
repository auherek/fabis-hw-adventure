// Sichtbare Sammelstücke (Blitz, Stern, Flügel) sowie Flügel und Flammen am Auto.
import * as THREE from '../lib/three.module.js';

const form = p => new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));
const dick = (f, tiefe) => new THREE.ExtrudeGeometry(f, { depth: tiefe, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 }).translate(0, 0, -tiefe / 2);
const STERN = Array.from({ length: 10 }, (_, i) => { const w = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.27 : 0.6; return [r * Math.cos(w), r * Math.sin(w)]; });
const BLITZ = [[0.15, 0.95], [-0.5, -0.1], [-0.08, -0.1], [-0.2, -0.95], [0.5, 0.18], [0.08, 0.18]];
/** Ein Flügel nach +x mit drei Federreihen. */
function fluegelForm(g = 1) {
  const f = new THREE.Shape();
  f.moveTo(0, 0.25 * g); f.quadraticCurveTo(0.9 * g, 0.95 * g, 2.1 * g, 0.55 * g); f.quadraticCurveTo(1.95 * g, 0.2 * g, 1.6 * g, 0.12 * g);
  f.quadraticCurveTo(1.6 * g, -0.12 * g, 1.1 * g, -0.18 * g); f.quadraticCurveTo(1.05 * g, -0.4 * g, 0.55 * g, -0.4 * g); f.quadraticCurveTo(0.2 * g, -0.45 * g, 0, -0.3 * g);
  return f;
}
function zusammen(a, b) {
  const x = a.toNonIndexed(), y = b.toNonIndexed(), g = new THREE.BufferGeometry();
  for (const n of ['position', 'normal']) g.setAttribute(n, new THREE.Float32BufferAttribute([...x.attributes[n].array, ...y.attributes[n].array], 3));
  return g;
}

export class Dinge {
  constructor(szene, liste) {
    const fl = dick(fluegelForm(0.62), 0.1), arten = {
      stern: [dick(form(STERN), 0.16), '#ffd21f', '#c87800'],
      blitz: [dick(form(BLITZ), 0.2), '#25d7ff', '#0a78d8'],
      fluegel: [zusammen(fl.clone().translate(0.08, 0, 0), fl.clone().rotateY(Math.PI).translate(-0.08, 0, 0)), '#ffffff', '#8fb4ff'],
    };
    this.gruppen = Object.entries(arten).map(([art, [geo, farbe, glut]]) => {
      const dinge = liste.filter(d => d.art === art);
      const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: farbe, emissive: glut, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.1 }), dinge.length);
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
        h.rotation.y = zeit * 2 + i * 0.5; h.scale.setScalar(g.gross[i]); h.updateMatrix(); g.m.setMatrixAt(n++, h.matrix);
      });
      g.m.count = n; g.m.instanceMatrix.needsUpdate = true;
    }
  }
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
    const weiss = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#9db8e8', emissiveIntensity: 0.3, roughness: 0.6, side: THREE.DoubleSide });
    const geo = dick(fluegelForm(1.35), 0.06).rotateX(-Math.PI / 2);     // flach liegend, Vorderkante hinten: gleich drehen
    this.fluegel = [1, -1].map(s => {
      const g = new THREE.Group(), m = new THREE.Mesh(geo, weiss);
      m.rotation.x = Math.PI; g.add(m); g.scale.x = s; m.castShadow = true;
      const halter = new THREE.Group(); halter.add(g); this.gruppe.add(halter);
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
    const ziel = f.flug ? 1 : bereit ? 0.34 + 0.1 * bereit : 0;
    this.auf += (ziel - this.auf) * (1 - Math.exp(-dt * 7));
    for (const w of this.fluegel) {
      w.halter.visible = this.auf > 0.03; w.halter.scale.setScalar(this.auf);
      w.halter.rotation.z = w.s * (f.flug ? 0.15 + Math.sin(zeit * (f.flug.rest ? 13 : 4)) * (f.flug.rest ? 0.42 : 0.12) : 0.7);
    }
    for (const b of this.flammen) { b.g.visible = f.boost > 0; const s = Math.min(1, f.boost * 3); b.g.scale.set(s, s, s * (0.8 + Math.random() * 0.5)); }
  }
}
