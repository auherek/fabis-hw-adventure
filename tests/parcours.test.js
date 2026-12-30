// Tunnel mit Abzweigungen, Höhlen, Feuerreifen, Pfeilflächen und Hindernisse.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../js/gelaende.js';
import { Fahrzeug, Hindernisse, SCHRITT } from '../js/fahren.js';
import { AUTOS } from '../js/autos.js';
import { THEMEN } from '../js/themen.js';
import { Gewoelbe } from '../js/gewoelbe.js';
import { Parcours, KARTON, PFEIL } from '../js/parcours.js';
import { Sammlung } from '../js/sammeln.js';
import { Bahn } from '../js/bahn.js';

after(() => g.praege());
const winkel = d => Math.atan2(Math.sin(d), Math.cos(d));
const neu = (auto = AUTOS[0], umwelt) => { const G = new Gewoelbe(), h = new Hindernisse(); G.portale().forEach(w => h.dazu(w)); const f = new Fahrzeug(auto.werte, h, umwelt); f.gewoelbe = G; return { f, G, h }; };

test('Wände halten, die Decke auch, und oben auf dem Hügel fährt man darüber', () => {
  g.praege();
  for (const v of new Gewoelbe().liste) for (const seite of [-1, 1]) {
    const { f, G } = neu(), s = v.st[v.st.length >> 1]; f.setze(s.x, s.z, Math.atan2(s.dz * seite, -s.dx * seite));
    for (let i = 0; i < 600; i++) { f.schritt(SCHRITT, { gas: 1 }); const o = G.ort(f.x, f.z); assert.ok(o && Math.abs(o.q) < o.s.W && f.drinnen, `${v.name}: durch die Wand`); }
    f.setze(s.x, s.z, Math.atan2(s.dx, s.dz)); f.talent = 'sprung'; f.nutzeTalent(); for (let i = 0; i < 200; i++) { f.schritt(SCHRITT, {}); assert.ok(f.y < s.y + s.H, 'durch die Decke'); }
    const oben = v.st[3]; f.setze(oben.x, oben.z, Math.atan2(oben.dx, oben.dz)); f.y = oben.y + 16; f.amBoden = false; f.vx = oben.dx * 8; f.vz = oben.dz * 8;
    f.talent = 'rakete'; let hoch = 0; for (let i = 0; i < 200; i++) { f.schritt(SCHRITT, {}); if (f.amBoden && !f.drinnen) hoch = Math.max(hoch, f.y - oben.y); } assert.ok(hoch > 8, `${v.name}: nicht auf dem Hügel gelandet (${hoch.toFixed(1)})`);
  }
});
test('Von jeder Rampe geht es mit jedem Auto durch den Feuerreifen', () => {
  g.praege();
  g.RAMPEN.forEach((p, i) => { for (const auto of AUTOS) {
    const f = new Fahrzeug(auto.werte), P = new Parcours(); f.setze(p.x - Math.sin(p.w) * 30, p.z - Math.cos(p.w) * 30, p.w); let durch = false;
    for (let t = 0; t < 7 && !durch; t += SCHRITT) { f.schritt(SCHRITT, { gas: 1 }); durch = P.schritt(SCHRITT, f).some(e => e.art === 'reifen'); }
    assert.ok(durch, `${auto.name}: Rampe ${i + 1}`);
  } });
});
test('Vor jedem Portal ist die Straße frei, und an Abzweigungen kommt man in beide Röhren', () => {
  g.praege(); const G = new Gewoelbe();
  assert.ok(G.liste.filter(v => v.ast).length >= 3 && G.liste.some(v => v.st.length * 2 > 280), 'lang und verzweigt');
  for (const v of G.liste) for (const [ende, n, r] of [[0, v.von, -1], [1, v.bis, 1]]) {
    const st = g.STRASSEN[v.strasse].stellen, s = st[n];
    if (v.offen[ende]) { for (let k = 2; k < 16 && st[n + k * r]; k++) for (const q of [-3.5, 0, 3.5]) { const p = st[n + k * r]; assert.equal(G.ort(p.x + p.dz * q, p.z - p.dx * q), null, `${v.name}: Hügel vor dem Portal ${ende}`); } }
    else { const o = G.ort(s.x, s.z); assert.ok(o.g !== v && Math.abs(o.q) < 3, `${v.name}: Abzweig hängt in der Luft`); for (let q = -v.W; q <= v.W; q += 1) { const a = G.wand(s.x + s.dz * q, s.z - s.dx * q, 1); assert.equal(a, null, `${v.name}: Wand quer im Abzweig`); } }
  }
});
test('Von außen kommt man nicht neben dem Portal in den Fels', () => {
  for (const v of new Gewoelbe().liste) for (const seite of [-1, 1]) {
    if (!v.offen[0]) continue;
    const { f, G } = neu(), s = v.st[0], q = seite * (s.W + 2.5); f.setze(s.x + s.dz * q - s.dx * 14, s.z - s.dx * q - s.dz * 14, Math.atan2(s.dx, s.dz));
    for (let i = 0; i < 500; i++) { f.schritt(SCHRITT, { gas: 1 }); const o = G.ort(f.x, f.z); assert.ok(!o || !Gewoelbe.drin(o, f.y) || Math.abs(o.q) < o.s.W, `${v.name}: im Fels`); }
  }
});
test('Kartonwände zerspringen, bremsen kaum und stehen später wieder', () => {
  const P = new Parcours(), W = P.waende.find(w => w.art === 'karton' && w.kartons.length === 12), h = new Hindernisse(); h.dazu(W.hindernis);
  const f = new Fahrzeug(AUTOS[0].werte, h); f.setze(W.x - Math.sin(W.w) * 14, W.z - Math.cos(W.w) * 14, W.w); let e, t = 0;
  while (!e && t < 5) { f.schritt(SCHRITT, { gas: 1 }); t += SCHRITT; e = f.ereignisse.find(e => e.art === 'kartons'); }
  assert.ok(e && f.tempo > 5 && W.hindernis.weg); assert.equal(P.sprenge(e, () => 0.5), W); assert.equal(P.sprenge(e), null);
  for (let i = 0; i < 300; i++) P.schritt(1 / 60, f); for (const k of W.kartons) assert.ok(Math.hypot(k.vx, k.vz) < 0.5 && k.y > g.hoehe(k.x, k.z), 'Karton liegt nicht');
  for (let i = 0; i < 1800; i++) P.schritt(1 / 60, f); assert.ok(W.hindernis.weg, 'nicht neben dem Auto aufstellen');
  f.setze(W.x + KARTON.abstand + 20, W.z, 0); P.schritt(1 / 60, f); assert.ok(!W.hindernis.weg && W.kartons.every(k => k.gross === 1));
  for (const w of P.waende) assert.ok(new Gewoelbe().ort(w.x, w.z) === null, 'Wand im Tunnel');
});
const Fr = [SCHRITT, 1 / 60];
/** Fährt mit Physik und Parcours im Bildtakt; liefert alle Ereignisse. */
const lauf = (f, P, sek, e) => { const l = []; for (let t = 0; t < sek; t += Fr[1]) { f.schritt(Fr[0], e); f.schritt(Fr[0], e); l.push(...P.schritt(Fr[1], f)); } return l; };
test('Pfeilflächen: mit den Pfeilen schneller, dagegen langsamer, aber nie fest', () => {
  g.praege(); const P = new Parcours(); assert.ok(P.felder.length >= 40, String(P.felder.length));
  for (const p of P.felder) assert.ok(g.abstandStrasse(p.x, p.z) < -1 && !g.aufRampe(p.x, p.z), 'neben der Straße');
  for (const auto of AUTOS) {
    const p = P.felder[3], v = 15, los = (vor) => { const { f } = neu(auto), w = p.w + (vor ? 0 : Math.PI); f.setze(p.x - Math.sin(w) * 9, p.z - Math.cos(w) * 9, w); f.vx = Math.sin(w) * v; f.vz = Math.cos(w) * v; return f; };
    let f = los(true), l = lauf(f, P, 0.7, { gas: 1 }); assert.equal(l.filter(e => e.art === 'schub').length, 1); assert.ok(f.tempo > v + 4, `${auto.name}: ${f.tempo}`);
    for (const q of P.felder) q.drauf = 0;
    f = los(false); l = lauf(f, P, 0.8, { gas: 1 }); assert.equal(l.filter(e => e.art === 'bremsfeld').length, 1, auto.name); assert.ok(f.tempo < v - 3, `${auto.name}: ${f.tempo}`);
    lauf(f, P, 4, { gas: 1 }); assert.ok(Math.hypot(f.x - p.x, f.z - p.z) > PFEIL.lang, `${auto.name} hängt fest`); for (const q of P.felder) q.drauf = 0;
  }
});
test('Das Trampolin wirft hoch', () => {
  const P = new Parcours();
  for (const t of P.trampoline) { const { f } = neu(); f.setze(t.x, t.z, t.w); f.vx = Math.sin(t.w) * 15; f.vz = Math.cos(t.w) * 15; let hoch = 0; const l = lauf(f, P, 0.05, {}); for (let i = 0; i < 80; i++) { lauf(f, P, 0.02, {}); hoch = Math.max(hoch, f.y - t.y); } assert.ok(l.some(e => e.art === 'trampolin') && hoch > 3.5, hoch.toFixed(1)); }
});
test('Die Abrissbirne schleudert jedes Auto hoch und weit weg, auch an den Pfosten vorbei', () => {
  for (const auto of AUTOS) for (const v of [0, 25]) {
    const P = new Parcours(), b = P.pendel[1], { f, h } = neu(auto); P.hindernisse().forEach(x => h.dazu(x)); let t = 0, l = [];
    // so losfahren, dass Kugel und Auto sich in der Mitte treffen
    P.zeit = (Math.PI * 4 - b.phase) / 1.5 - (v ? 20 / v : 1); f.setze(b.x - Math.sin(b.w) * (v ? 20 : 0), b.z - Math.cos(b.w) * (v ? 20 : 0), b.w); f.vx = Math.sin(b.w) * v; f.vz = Math.cos(b.w) * v;
    while (!l.some(e => e.art === 'pendel') && t < 4) { l.push(...lauf(f, P, 1 / 61, v ? { gas: 1 } : {})); t += 1 / 60; }
    assert.ok(t < 4, `${auto.name}: nicht getroffen`); const x = f.x, z = f.z; let hoch = 0; t = 0; while (t < 0.3 || (!f.amBoden && t < 5)) { lauf(f, P, 1 / 61, {}); t += 1 / 60; hoch = Math.max(hoch, f.y - b.y); }
    assert.ok(hoch > 4 && Math.hypot(f.x - x, f.z - z) > 18 && t < 5, `${auto.name}: ${hoch.toFixed(1)} m hoch, ${Math.hypot(f.x - x, f.z - z).toFixed(0)} m weit`);
  }
});
test('Das Drehkreuz lässt sich wie eine Drehtür aufdrücken und hält niemanden auf; wer steht, wird weggefegt', () => {
  for (const auto of AUTOS) for (const q of [-3, -1.5, 0, 1.5, 3]) for (const v of [12, 25]) for (let dreh = 0; dreh < 2; dreh += 0.5) {
    const P = new Parcours(), k = P.kreuze[1], { f } = neu(auto), s = Math.sin(k.w), c = Math.cos(k.w); k.dreh = dreh; f.setze(k.x + c * q - s * 12, k.z - s * q - c * 12, k.w); f.vx = s * v; f.vz = c * v;
    let t = 0, min = 99, l = 0; const e = []; while (l < 9 && t < 3) { e.push(...lauf(f, P, 1 / 61, { gas: 1 })); t += 1 / 60; min = Math.min(min, f.tempo); l = (f.x - k.x) * s + (f.z - k.z) * c; }
    assert.ok(l >= 9 && min > v * 0.7, `${auto.name} bei ${q} m, ${v} m/s: noch ${min.toFixed(1)} m/s, ${t.toFixed(1)} s, ${e.map(x => x.art)}`);
  }
  const P = new Parcours(), k = P.kreuze[0], { f } = neu(); f.setze(k.x + Math.cos(k.w) * 3, k.z - Math.sin(k.w) * 3, k.w); assert.ok(lauf(f, P, 4, {}).some(e => e.art === 'drehkreuz') && Math.hypot(f.x - k.x, f.z - k.z) > 7);
});
test('Jedes Auto kommt an jedem Drehkreuz und jeder Abrissbirne vorbei', () => {
  const P = new Parcours();
  for (const auto of AUTOS) for (const o of [...P.kreuze, ...P.pendel.filter(p => !p.stafette)]) {
    const { f, h } = neu(auto); P.hindernisse().forEach(x => h.dazu(x)); const s = Math.sin(o.w), c = Math.cos(o.w), q = -2.7; f.setze(o.x + c * q - s * 25, o.z - s * q - c * 25, o.w); let da = false;
    for (let i = 0; i < 1500 && !da; i++) { const dx = f.x - o.x, dz = f.z - o.z, l = dx * s + dz * c, d = winkel(Math.atan2(o.x + c * q + s * (l + 9) - f.x, o.z - s * q + c * (l + 9) - f.z) - f.w); lauf(f, P, 1 / 61, { gas: f.tempo < 16 ? 1 : 0, lenk: g.klemm(-d * 3, -1, 1) }); da = l > 10; }
    assert.ok(da, `${auto.name} hängt fest`);
  }
});
test('Hindernisse stehen frei: nicht aufeinander, nicht im Tunnel, nicht vor Rampen und Kreuzungen', () => {
  const P = new Parcours(), G = new Gewoelbe(), alle = [...P.waende.slice(g.RAMPEN.length * 2).map(w => [w.art, w]), ...P.pendel.map(p => ['pendel', p]), ...P.stampfer.map(p => ['stampfer', p]), ...P.kreuze.map(p => ['kreuz', p]), ...P.trampoline.map(p => ['trampolin', p])];
  alle.forEach(([a, o], i) => {
    if (a !== 'fass' || !G.ort(o.x, o.z)) assert.ok(!G.ort(o.x, o.z), `${a} im Tunnel bei ${o.x.toFixed()} ${o.z.toFixed()}`);
    for (const [b, u] of alle.slice(i + 1)) if (a !== 'kegel' || b !== 'kegel') assert.ok(Math.hypot(o.x - u.x, o.z - u.z) > 11, `${a} und ${b} bei ${o.x.toFixed()} ${o.z.toFixed()}`);
    for (const p of g.RAMPEN) { const dx = o.x - p.x, dz = o.z - p.z, l = dx * Math.sin(p.w) + dz * Math.cos(p.w), q = dx * Math.cos(p.w) - dz * Math.sin(p.w); assert.ok(l < -28 || l > 60 || Math.abs(q) > 7, `${a} im Sprung bei ${o.x.toFixed()} ${o.z.toFixed()}`); }
    assert.ok(Math.hypot(o.x - g.LOOPING.x, o.z - g.LOOPING.z) > 30 && Math.hypot(o.x + 24, o.z) > 25, a);
    const nah = g.STRASSEN.filter(s => s.stellen.some(q => Math.hypot(q.x - o.x, q.z - o.z) < s.breite / 2 + 4)); assert.equal(nah.length, 1, `${a} auf einer Kreuzung bei ${o.x.toFixed()} ${o.z.toFixed()}: ${nah.map(s => s.name)}`);
  });
});
test('In jeder Höhle liegt eine erreichbare Truhe', () => {
  const s = new Sammlung(), truhen = s.dinge.filter(d => d.art === 'schatz'); assert.equal(truhen.length, 2);
  truhen.forEach((d, i) => { const { f } = neu(); f.setze(d.x, d.z, 0); s.schritt(0.01, f); assert.ok(s.sterne >= 10 * (i + 1)); assert.ok(f.drinnen); f.schritt(SCHRITT, {}); assert.ok(Math.hypot(f.x - d.x, f.z - d.z) < 1.5, 'Truhe steckt in der Wand'); });
});
/** Fährt eine Stafette mit festem Tempo auf der rechten Spur; warte = Sekunden bis zum Start. */
function staffel(nr, auto, richtung, faktor, warte, quer = 2.7) {
  const P = new Parcours(), S = P.stafetten[nr], { f, h } = neu(auto); P.hindernisse().forEach(x => h.dazu(x));
  const st = g.STRASSEN[8].stellen, idx = t => st.findIndex(q => q.x === t.x && q.z === t.z), T = richtung > 0 ? S.tore : [...S.tore].reverse(), spur = k => { const q = st[k]; return [q.x - q.dz * quer * richtung, q.z + q.dx * quer * richtung]; };
  let i = idx(T[0]) - richtung * 20; const bis = idx(T.at(-1)) + richtung * 6, v = S.soll / 3.6 * faktor, ereignisse = []; f.setze(...spur(i), Math.atan2(st[i].dx * richtung, st[i].dz * richtung));
  for (let t = 0; t < 4 + warte; t += 1 / 60) P.schritt(1 / 60, f);                     // die Welle stellt sich auf das Auto ein
  for (let t = 0; t < 25 && (bis - i) * richtung > 0; t += 1 / 60) {
    while (Math.hypot(st[i + richtung].x - f.x, st[i + richtung].z - f.z) < Math.hypot(st[i].x - f.x, st[i].z - f.z)) i += richtung;
    const [x, z] = spur(i + richtung * 5), d = winkel(Math.atan2(x - f.x, z - f.z) - f.w); f.vx = Math.sin(f.w) * v; f.vz = Math.cos(f.w) * v;
    ereignisse.push(...lauf(f, P, 1 / 61, { lenk: g.klemm(-d * 3, -1, 1) })); if (ereignisse.some(e => ['pendel', 'platt'].includes(e.art))) break;
  }
  return ereignisse;
}
test('Stafetten: Mit dem richtigen Tempo kommt man durch alle Tore, viel zu schnell oder zu langsam nicht', () => {
  g.praege();
  for (const nr of [0, 1]) for (const richtung of [1, -1]) {
    const quote = (faktor, auto = AUTOS[0]) => { let gut = 0; for (let k = 0; k < 16; k++) if (staffel(nr, auto, richtung, faktor, k * (nr ? 3.2 : 4.19) / 16).some(e => e.art === 'stafette')) gut++; return gut / 16; };
    const q = [0.6, 0.9, 1, 1.1, 1.6].map(x => quote(x)); console.log(`  Stafette ${nr + 1}, Richtung ${richtung}: Anteil geschafft bei 60/90/100/110/160 % Tempo: ${q.map(x => Math.round(x * 100)).join(' / ')} %`);
    assert.ok(q[2] >= 0.4 && q[1] >= 0.12 && q[3] >= 0.12, 'zu schwer'); assert.ok(q[0] <= 0.2 && q[4] <= 0.2, 'Tempo ist egal');
    for (const auto of AUTOS) assert.ok(quote(1, auto) >= 0.35, auto.name);
  }
});
test('Stampfer macht platt und gibt einen Tipp, das Auto kommt danach weiter', () => {
  const P = new Parcours(), t = P.stampfer[2], { f } = neu(); f.setze(t.x, t.z, t.w); const l = lauf(f, P, 4, {}), e = l.find(e => e.art === 'platt'); assert.ok(e && e.tipp === 'langsam' && e.soll === 50 && f.platt > 0);
  lauf(f, P, 4, { gas: 1 }); assert.ok(Math.hypot(f.x - t.x, f.z - t.z) > 10);
});
