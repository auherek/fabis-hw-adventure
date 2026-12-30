import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../js/gelaende.js';
import { Fahrzeug, Hindernisse, SCHRITT } from '../js/fahren.js';
import { AUTOS } from '../js/autos.js';
import { Sammlung } from '../js/sammeln.js';
import { Luftraum } from '../js/luft.js';
import { FLUG, LUFT } from '../js/fahren.js';
import { Unterwasser } from '../js/tauchen.js';
import { Baeume, BAUM } from '../js/baeume.js';
import { TALENTE, DONNER } from '../js/talente.js';
import { Gewoelbe } from '../js/gewoelbe.js';
import { THEMEN } from '../js/themen.js';
import { Haeuser, ABRISS, risse, zerlege } from '../js/haeuser.js';

const fahre = (f, sek, eingabe) => { for (let i = 0; i < sek / SCHRITT; i++) f.schritt(SCHRITT, typeof eingabe === 'function' ? eingabe(f) : eingabe); };
const auf = (werte, i = 0) => {
  const f = new Fahrzeug(werte), q = g.STRASSEN[0].stellen[i];
  f.setze(q.x, q.z, Math.atan2(q.dx, q.dz));
  return f;
};

test('Straßen sind nirgends steiler als 20 %', () => {
  for (const s of g.STRASSEN) for (let i = 1; i < s.stellen.length; i++) {
    const a = s.stellen[i - 1], b = s.stellen[i];
    const st = Math.abs(g.bodenHoehe(b.x, b.z) - g.bodenHoehe(a.x, a.z)) / Math.hypot(b.x - a.x, b.z - a.z);
    assert.ok(st < 0.2, `${s.name} bei ${a.s.toFixed(0)} m: ${st.toFixed(2)}`);
  }
});
test('Straßen liegen über dem Wasser und innerhalb der Welt', () => {
  for (const s of g.STRASSEN) for (const q of s.stellen) {
    assert.ok(Math.hypot(q.x - g.SEE.x, q.z - g.SEE.z) > g.SEE.r + 15);
    assert.ok(Math.hypot(q.x, q.z) < g.RAND - 20);
  }
});
test('Rechts lenken dreht nach rechts', () => {
  const f = auf(AUTOS[0].werte), w = f.w;
  fahre(f, 1, { gas: 1, lenk: 1 });
  assert.ok(f.w < w - 0.2);
});
test('Bremsen hält an, danach geht es rückwärts', () => {
  const f = auf(AUTOS[0].werte);
  fahre(f, 2, { gas: 1 }); assert.ok(f.tempo > 10);
  fahre(f, 4, { bremse: 1 });
  assert.ok(f.vx * Math.sin(f.w) + f.vz * Math.cos(f.w) < -2);
});
test('Ohne Eingabe bleibt ein Auto stehen', () => {
  const f = auf(AUTOS[0].werte, 100), { x, z } = f;
  fahre(f, 5, {});
  assert.ok(Math.hypot(f.x - x, f.z - z) < 0.5);
});
test('Hindernisse lassen niemanden durch', () => {
  const h = new Hindernisse(), f = new Fahrzeug(AUTOS[0].werte, h);
  h.dazu({ x: 0, z: 30, w: 0.4, hx: 5, hz: 4, oben: 99 });
  f.setze(0, 0, 0);
  let drin = false;
  fahre(f, 4, () => { drin ||= Math.hypot(f.x, f.z - 30) < 4; return { gas: 1 }; });
  assert.ok(!drin);
  assert.ok(f.ereignisse.some(e => e.art === 'stoss'));
});
const tauchgang = (umwelt, werte = AUTOS[0].werte) => { const f = new Fahrzeug(werte, undefined, umwelt); f.setze(g.SEE.x, g.SEE.z, 0); return f; };
test('Im See taucht das Auto, bis die Luft alle ist, dann geht es zurück auf die Straße', () => {
  const f = tauchgang(); fahre(f, LUFT.dauer - 1, {});
  assert.ok(f.tauch && f.tauch.luft < 1.2 && Math.hypot(f.x - g.SEE.x, f.z - g.SEE.z) < 5, 'noch unter Wasser');
  assert.deepEqual(arten(f), ['eingetaucht', 'luftknapp']);
  fahre(f, 2, {});
  assert.ok(arten(f).includes('luftleer') && !f.tauch && g.abstandStrasse(f.x, f.z) < 0);
});
test('Jedes Auto kommt aus der Mitte des Sees in jede Richtung rechtzeitig wieder heraus', () => {
  for (const T of THEMEN.filter(t => !t.relief.eis && !t.umwelt.see)) {
    g.praege(T.relief);
    for (const auto of AUTOS) for (let w = 0; w < 6; w += 0.785) {
      const f = tauchgang(T.umwelt, auto.werte); f.w = w; fahre(f, LUFT.dauer, f => ({ gas: arten(f).includes('aufgetaucht') ? 0 : 1 }));
      assert.ok(arten(f).includes('aufgetaucht') && !arten(f).includes('luftleer'), `${T.name}, ${auto.name}, ${w.toFixed(1)}`);
    }
  }
  g.praege();
});
test('Luftblasen geben Luft, aber jede nur einmal je Tauchgang', () => {
  const u = new Unterwasser(), f = tauchgang(); fahre(f, 0.5, {}); let zeit = 0, geholt = 0;
  // so gut es geht: sofort von Blase zu Blase
  while (f.tauch && zeit < 120) { f.tauch.luft -= 0; const b = u.blasen.find(b => !b.weg); if (b && f.tauch.luft < LUFT.dauer - LUFT.blase) { f.x = b.x; f.z = b.z; f.y = g.hoehe(b.x, b.z); geholt += u.schritt(f).length; } f.schritt(SCHRITT, {}); zeit += SCHRITT; }
  assert.equal(geholt, 7); assert.ok(zeit > 40 && zeit < 55, `${zeit.toFixed(0)} s`);
  u.schritt(f); assert.ok(u.blasen.every(b => !b.weg));
});
test('Lava setzt zurück, in der Unterwasserwelt gibt es keine Luftgrenze', () => {
  const lava = tauchgang(THEMEN.find(t => t.id === 'dino').umwelt); fahre(lava, 1, {}); assert.ok(arten(lava).includes('wasser') && !lava.tauch);
  const T = THEMEN.find(t => t.id === 'wasser'); g.praege(T.relief);
  const f = tauchgang(T.umwelt); fahre(f, 60, {}); assert.deepEqual(arten(f), []); assert.ok(!f.tauch && Math.hypot(f.x - g.SEE.x, f.z - g.SEE.z) < 15); g.praege();
});
for (const auto of AUTOS) {
  test(`${auto.name}: Rampen ergeben Sprünge`, () => {
    for (const p of g.RAMPEN) {
      const f = new Fahrzeug(auto.werte), s = Math.sin(p.w), c = Math.cos(p.w);
      f.setze(p.x - s * 30, p.z - c * 30, p.w);
      fahre(f, 6, { gas: 1 });
      const l = f.ereignisse.filter(e => e.art === 'landung');
      assert.ok(l.length && l[0].luftzeit > 0.3 && l[0].luftzeit < 4, JSON.stringify(l));
    }
  });
  test(`${auto.name}: eine Runde Ringstraße per Autopilot`, () => {
    const st = g.STRASSEN[0].stellen, m = st.length - 1, f = auf(auto.werte);
    let i = 0, zeit = 0, luft = 0, neben = 0, top = 0;
    while (i < m && zeit < 240) {
      // nächste Stelle suchen, je nach Tempo vorausschauen, vor Kurven vom Gas
      for (let k = i; k < Math.min(m + 1, i + 15); k++) if (Math.hypot(st[k].x - f.x, st[k].z - f.z) < Math.hypot(st[i].x - f.x, st[i].z - f.z)) i = k;
      const q = st[(i + 3 + Math.round(f.tempo * 0.2)) % m];
      let d = Math.atan2(q.x - f.x, q.z - f.z) - f.w; d = Math.atan2(Math.sin(d), Math.cos(d));
      let erlaubt = 99;
      for (let k = 0; k < 30; k++) {
        const u = st[(i + k) % m], v = st[(i + k + 6) % m];
        const kurve = Math.acos(g.klemm(u.dx * v.dx + u.dz * v.dz, -1, 1)) / 12;
        erlaubt = Math.min(erlaubt, Math.sqrt(1.6 * auto.werte.grip / (kurve + 1e-4) + 2 * 12 * k * 2));
      }
      f.schritt(SCHRITT, { gas: f.tempo < erlaubt ? 1 : 0, bremse: f.tempo > erlaubt + 1 ? 1 : 0, lenk: g.klemm(-d * 3, -1, 1) });
      assert.ok(Number.isFinite(f.y) && f.y >= g.hoehe(f.x, f.z) - 0.01);
      if (!f.amBoden) luft += SCHRITT; if (f.neben) neben += SCHRITT; top = Math.max(top, f.tempo); zeit += SCHRITT;
    }
    console.log(`  ${auto.name}: ${zeit.toFixed(0)} s, Spitze ${(top * 3.6).toFixed(0)} km/h, Luft ${luft.toFixed(1)} s, neben der Straße ${neben.toFixed(1)} s`);
    assert.ok(i >= m, 'Runde nicht geschafft');
    assert.ok(neben < 3 && luft < zeit * 0.1);
  });
}

/** Auf der Einfahrtsspur, so viele Meter vor dem Looping. */
const vorLooping = (werte, weit, richtung = 1) => {
  const L = g.LOOPING, f = new Fahrzeug(werte), s = Math.sin(L.w), c = Math.cos(L.w), q = g.loopingSpur(0, richtung), l = -weit * richtung;
  f.setze(L.x + s * l + c * q, L.z + c * l - s * q, L.w + (richtung > 0 ? 0 : Math.PI));
  return f;
};
const arten = f => f.ereignisse.map(e => e.art);
for (const auto of AUTOS) test(`${auto.name}: Looping klappt mit Anlauf aus beiden Richtungen`, () => {
  for (const richtung of [1, -1]) {
    const f = vorLooping(auto.werte, 60, richtung);
    let hoch = 0;
    for (let i = 0; i < 12 / SCHRITT && !arten(f).includes('looping'); i++) { f.schritt(SCHRITT, { gas: 1 }); hoch = Math.max(hoch, f.y - g.LOOPING.y); }
    assert.ok(arten(f).includes('looping'), arten(f).join());
    assert.ok(hoch > 15.9);
    fahre(f, 0.5, { gas: 1 });
    assert.ok(f.amBoden && Math.abs(f.y - g.hoehe(f.x, f.z)) < 0.2);
  }
});
test('Looping zu langsam: zurückrollen oder herunterfallen, nie stecken bleiben', () => {
  const gesehen = new Set();
  for (const v of [5, 8, 11, 13, 15, 17]) {
    const f = vorLooping(AUTOS[0].werte, 0.5), s = Math.sin(f.w), c = Math.cos(f.w);
    f.vx = s * v; f.vz = c * v;
    fahre(f, 8, {});
    assert.equal(f.looping, null); assert.ok(f.amBoden);
    arten(f).forEach(a => gesehen.add(a));
  }
  assert.ok(gesehen.has('zurueckgerollt') && gesehen.has('abgestuerzt'), [...gesehen].join());
});
test('Superboost macht deutlich schneller und hört wieder auf', () => {
  const lauf = boost => { const f = auf(AUTOS[0].werte, 40); fahre(f, 1, { gas: 1 }); if (boost) f.zuendeBoost(); fahre(f, 1.2, { gas: 1 }); return f; };
  assert.ok(lauf(true).tempo > lauf(false).tempo * 1.3);
  const f = lauf(true); fahre(f, 2, {}); assert.equal(f.boost, 0);
});
test('Sammeln: Blitze füllen den Vorrat, zehn Sterne geben einen Boost, alles wächst nach', () => {
  const s = new Sammlung(), hole = d => s.schritt(0.01, { x: d.x, z: d.z, y: d.y - 0.8 });
  const [b1, b2, b3] = s.dinge.filter(d => d.art === 'blitz');
  hole(b1); assert.equal(s.boosts, 2); assert.ok(b1.weg > 0);
  hole(b1); assert.equal(s.boosts, 2);
  hole(b2); hole(b3); assert.equal(s.boosts, 3); assert.equal(b3.weg, 0);
  const f = new Fahrzeug(AUTOS[0].werte); assert.ok(s.zuende(f)); assert.ok(f.boost > 0); assert.equal(s.boosts, 2);
  s.dinge.filter(d => d.art === 'stern').slice(0, 10).forEach(hole);
  assert.equal(s.sterne, 10); assert.equal(s.boosts, 3); assert.equal(s.fluegel, 0);
  s.schritt(60, { x: 9999, z: 9999, y: 0 }); assert.ok(s.dinge.every(d => d.weg === 0));
});
for (const auto of AUTOS) test(`${auto.name}: mit Flügeln wird der Rampensprung zum lenkbaren Flug`, () => {
  for (const p of g.RAMPEN) {
    const flieg = (eingabe, bereit = 1) => {
      const f = new Fahrzeug(auto.werte); f.setze(p.x - Math.sin(p.w) * 30, p.z - Math.cos(p.w) * 30, p.w); f.fluegelBereit = bereit;
      let hoch = 0, zeit = 0; const w = f.w;
      while (zeit < 25 && !arten(f).includes('landung')) { f.schritt(SCHRITT, f.flug ? eingabe : { gas: 1 }); zeit += SCHRITT; hoch = Math.max(hoch, f.y - g.hoehe(f.x, f.z)); assert.ok(f.y >= g.hoehe(f.x, f.z) - 0.01); }
      return { f, hoch, gedreht: f.w - w, luft: f.ereignisse.find(e => e.art === 'landung')?.luftzeit };
    };
    const lang = flieg({ gas: 1, lenk: 1 }), kurz = flieg({ bremse: 1 }), ohne = flieg({ gas: 1 }, 0);
    assert.ok(arten(lang.f).includes('abgehoben') && lang.luft > 7 && lang.luft < 24, `Luftzeit ${lang.luft}`);
    assert.ok(lang.hoch > 15 && lang.gedreht < -2);
    assert.ok(kurz.luft < lang.luft && ohne.luft < 4);
    assert.equal(lang.f.flug, null);
  }
});
test('Alles zum Sammeln liegt erreichbar', () => {
  const { dinge } = new Sammlung(), hoehle = new Gewoelbe();
  console.log(`  ${dinge.filter(d => d.art === 'blitz').length} Blitze, ${dinge.filter(d => d.art === 'stern').length} Sterne, ${(g.STRASSEN.reduce((a, s) => a + s.laenge, 0) / 1000).toFixed(1)} km Straße`);
  for (const d of dinge) {
    assert.ok(Math.hypot(d.x - g.SEE.x, d.z - g.SEE.z) > g.SEE.r + 10);
    assert.ok(g.abstandStrasse(d.x, d.z) < 0 || g.RAMPEN.some(p => Math.hypot(p.x - d.x, p.z - d.z) < 45) || Math.abs(hoehle.ort(d.x, d.z)?.q) < hoehle.ort(d.x, d.z)?.s.W - 2);
  }
});

/** Sprung über Rampe p mit Flügeln; lenkt nach Wahl den nächsten Ring an. */
function rundflug(p, { paare = 1, werte = AUTOS[0].werte, ringe = true, hoechstens = 90 } = {}) {
  const luft = new Luftraum(), f = new Fahrzeug(werte); f.setze(p.x - Math.sin(p.w) * 30, p.z - Math.cos(p.w) * 30, p.w); f.fluegelBereit = paare;
  const gesehen = []; let zeit = 0;
  while (zeit < hoechstens && !arten(f).includes('landung')) {
    let e = { gas: 1 };
    if (f.flug && ringe) {
      const vorn = luft.ringe.filter(d => !d.weg).map(d => ({ d, w: Math.hypot(d.x - f.x, d.z - f.z), a: Math.atan2(d.x - f.x, d.z - f.z) - f.w })).map(o => ({ ...o, a: Math.atan2(Math.sin(o.a), Math.cos(o.a)) })).filter(o => Math.abs(o.a) < 1.6 && o.w > 9).sort((a, b) => a.w - b.w)[0];
      if (vorn) e = { gas: 1, lenk: g.klemm(-vorn.a * 3, -1, 1) };
    }
    f.schritt(SCHRITT, e); zeit += SCHRITT;
    if (Math.round(zeit / SCHRITT) % 2 === 0) gesehen.push(...luft.schritt(SCHRITT * 2, f));
  }
  return { f, zeit, gesehen, ringe: gesehen.filter(e => e.art === 'ring').length, luft: f.ereignisse.find(e => e.art === 'landung')?.luftzeit ?? zeit };
}
test('Himmelsrunde: Ringe hängen frei über dem Boden und in Flughöhe', () => {
  const { ringe, wolken, ballons } = new Luftraum();
  console.log(`  ${ringe.length} Ringe, ${wolken.length} Wolken, ${ballons.length} Ballons`);
  for (const d of [...ringe, ...wolken, ...ballons]) {
    const ueber = d.y - g.bodenHoehe(d.x, d.z);
    assert.ok(ueber > 12 && ueber < FLUG.hoechstens - 3, `${d.x.toFixed()},${d.z.toFixed()}: ${ueber.toFixed(1)} m`);
    assert.ok(Math.hypot(d.x - g.LOOPING.x, d.z - g.LOOPING.z) > 25);
  }
});
test('Ringe verlängern den Flug von jeder Rampe aus', () => {
  g.RAMPEN.forEach((p, i) => {
    const mit = rundflug(p), ohne = rundflug(p, { ringe: false, hoechstens: 60 });
    console.log(`  Rampe ${i + 1}: ${mit.ringe} Ringe, ${mit.luft.toFixed(0)} s mit Ringen, ${ohne.luft.toFixed(0)} s geradeaus`);
    assert.ok(mit.ringe >= 6 && mit.luft > 20);
  });
});
test('Mehr Flügelpaare fliegen länger', () => {
  const start = n => { const f = new Fahrzeug(AUTOS[0].werte), p = g.RAMPEN[0]; f.setze(p.x - Math.sin(p.w) * 30, p.z - Math.cos(p.w) * 30, p.w); f.fluegelBereit = n; while (!f.flug) f.schritt(SCHRITT, { gas: 1 }); return f.flug.rest; };
  assert.deepEqual([1, 2, 3].map(start), [9, 14, 19]);
});
test('Gewitterwolke kostet Flugzeit, Ballon wirft nach oben, am Boden wirkt nichts', () => {
  const luft = new Luftraum(), f = new Fahrzeug(AUTOS[0].werte), zu = d => { f.x = d.x + 1; f.y = d.y; f.z = d.z; };
  zu(luft.wolken[0]); assert.deepEqual(luft.schritt(0.01, f), []);
  f.flug = { rest: 9, zeit: 2, ringe: 0 };
  assert.deepEqual(luft.schritt(0.01, f).map(e => e.art), ['gewitter']); assert.equal(f.flug.rest, 6.5);
  assert.deepEqual(luft.schritt(0.01, f), []);
  zu(luft.ballons[0]); assert.deepEqual(luft.schritt(0.01, f).map(e => e.art), ['ballon']); assert.ok(f.vy > 10);
});
test('Am Weltrand kehrt ein fliegendes Auto um', () => {
  for (const w of [0, 1.5, 3, 4.5]) {
    const f = new Fahrzeug(AUTOS[0].werte); f.setze(Math.sin(w) * 330, Math.cos(w) * 330, w + 0.2); f.y += 25;
    Object.assign(f, { flug: { rest: 12, zeit: 2, ringe: 0 }, vx: Math.sin(f.w) * 27, vz: Math.cos(f.w) * 27 });
    let weit = 0, langsam = 99;
    for (let i = 0; i < 9 / SCHRITT && f.flug; i++) { f.schritt(SCHRITT, { gas: 1 }); weit = Math.max(weit, Math.hypot(f.x, f.z)); langsam = Math.min(langsam, f.tempo); }
    assert.ok(weit < g.RAND && langsam > 15, `${weit.toFixed()} m, ${langsam.toFixed()} m/s`);
  }
});
test('Räder stehen im Looping auf der Bahn, nicht darin', () => {
  const { r } = g.LOOPING, bild = 0.06;                       // so hoch liegt die sichtbare Bahn über der gerechneten
  for (const { name, raeder: R } of AUTOS) for (let w = 0; w <= 2 * Math.PI; w += 0.05) {
    const l = g.loopingLage(w, R.vorn, R.hinten), s = Math.sin(l.nick), c = Math.cos(l.nick);
    for (const [z, rad] of [[R.vorn, R.rVorn ?? R.r], [R.hinten, R.r]]) {
      const vor = l.vor + c * z - s * rad, hoch = l.hoch + s * z + c * rad;     // Radmitte
      const a = w + z / r; if (a < 0.15 || a > 2 * Math.PI - 0.15) continue;    // dort steht das Rad noch auf der Straße
      const luft = r - bild - (Math.hypot(vor, hoch - r) + rad);
      assert.ok(luft > -0.01 && luft < 0.12, `${name} bei ${w.toFixed(2)}: ${luft.toFixed(3)} m`);
    }
  }
});
test('Flügel kosten Sterne, höchstens drei Paare, kein Kauf im Flug', () => {
  const s = new Sammlung(), f = new Fahrzeug(AUTOS[0].werte);
  s.sterne = 9; assert.equal(s.kaufe(f), 'zuwenig'); assert.equal(s.fluegel, 0);
  s.sterne = 45; f.flug = { rest: 5, zeit: 1, ringe: 0 }; assert.equal(s.kaufe(f), 'fliegt'); f.flug = null;
  assert.deepEqual([1, 2, 3, 4].map(() => s.kaufe(f)), [null, null, null, 'voll']);
  assert.equal(s.sterne, 15); s.schritt(0.01, { ...f, x: 9999 }); s.schritt(0.01, f); assert.equal(f.fluegelBereit, 3);
});
test('Kein endloser Flug, auch nicht mit drei Paar Flügeln durch alle Ringe', () => {
  for (const auto of AUTOS) for (const p of g.RAMPEN) for (const paare of [1, 3]) {
    const m = rundflug(p, { paare, werte: auto.werte, hoechstens: 300 });
    assert.ok(arten(m.f).includes('landung') && m.luft < 62, `${auto.name}: ${m.luft.toFixed(0)} s`);
    if (auto === AUTOS[0]) console.log(`  ${paare} Paar: ${m.luft.toFixed(0)} s, ${m.ringe} Ringe`);
  }
});

/** Ein Haus und ein Auto, das 25 m davor steht. */
function vorDemHaus(werte = AUTOS[0].werte, rund = false) {
  const h = new Hindernisse(), hindernis = { x: 0, z: 40, w: 0.3, hx: rund ? 2.9 : 5, hz: rund ? 2.9 : 4, oben: 99 }; h.dazu(hindernis);
  const plan = { x: 0, y: g.bodenHoehe(0, 40), z: 40, w: 0.3, b: rund ? 5.8 : 10, t: rund ? 5.8 : 8, h: rund ? 12 : 6, first: 4, wand: '#ffffff', dach: '#aa3322', name: 'Das Haus', rund, rotor: 'muehle', hindernis };
  const f = new Fahrzeug(werte, h); f.setze(0, 15, 0);
  return { f, plan, haeuser: new Haeuser([plan]) };
}
test('Jedes Auto kann ein Haus in 3 bis 5 Anläufen zum Einsturz bringen', () => {
  for (const auto of AUTOS) for (const rund of [false, true]) {
    const { f, plan, haeuser } = vorDemHaus(auto.werte, rund), folge = [];
    for (let n = 0; n < 8 && !plan.hindernis.weg; n++) {
      f.setze(0, 15, 0);
      for (let i = 0; i < 2.5 / SCHRITT && folge.length <= n; i++) {
        f.schritt(SCHRITT, { gas: 1 }); haeuser.schritt(SCHRITT, f);
        for (const e of f.ereignisse.splice(0)) if (e.art === 'stoss') { const t = haeuser.treffer(e); if (t) folge.push(t.art); }
      }
    }
    assert.ok(folge.length >= 3 && folge.length <= 5, `${auto.name}: ${folge}`);
    assert.equal(folge.at(-1), 'einsturz'); assert.ok(folge.slice(0, -1).every(a => a === 'riss'));
    assert.ok(haeuser.liste[0].risse.length >= 2);
    // danach ist der Weg frei
    f.setze(0, 15, 0); let z = 0; for (let i = 0; i < 4 / SCHRITT; i++) { f.schritt(SCHRITT, { gas: 1 }); z = Math.max(z, f.z); } assert.ok(z > 45);
  }
});
test('Sanftes Anstoßen und Dauerdrücken machen nichts kaputt, Bäume bleiben Bäume', () => {
  const { f, plan, haeuser } = vorDemHaus(), stoss = (wucht, hindernis = plan.hindernis) => haeuser.treffer({ wucht, hindernis, x: 0, y: plan.y, z: 36, nx: 0, nz: -1 });
  assert.equal(stoss(3), null); assert.equal(stoss(20, {}), null); assert.equal(haeuser.liste[0].schaden, 0);
  assert.equal(stoss(8).art, 'riss'); assert.equal(stoss(8), null, 'gleich danach zählt nicht');
  haeuser.schritt(1, f); assert.equal(stoss(20).noch, ABRISS.haelt - 3);
});
test('Risse bleiben auf der Wand', () => {
  const { plan } = vorDemHaus();
  for (let n = 1; n < 5; n++) for (const seite of ['vorn', 'hinten', 'links', 'rechts']) {
    const l = risse(plan, seite, 9, 0.2, n, g.zufall(n)), halb = seite === 'vorn' || seite === 'hinten' ? 5 : 4;
    assert.ok(l.length > 8);
    for (const s of l) assert.ok(Math.abs(s.u2) <= halb && s.y2 > 0 && s.y2 < plan.h + (halb === 5 ? plan.first * (1 - Math.abs(s.u2) / 5) : 0));
  }
});
test('Trümmer fallen, kommen zur Ruhe, und das Haus steht später wieder', () => {
  const { f, plan, haeuser } = vorDemHaus(), haus = haeuser.liste[0];
  haus.schaden = 4; haeuser.treffer({ wucht: 8, hindernis: plan.hindernis, x: 0, y: plan.y, z: 36, nx: 0, nz: -1 });
  const { teile } = haus.truemmer; assert.equal(teile.length, zerlege(plan).length); assert.ok(teile.length > 80 && teile.length < 260, `${teile.length} Teile`);
  let t = 0; for (; haus.truemmer.wach && t < 20; t += 1 / 60) haeuser.schritt(1 / 60, f);
  assert.ok(t < 8, `${t.toFixed(1)} s bis zur Ruhe`);
  for (const q of teile) { const ueber = q.y - g.bodenHoehe(q.x, q.z); assert.ok(ueber > 0 && ueber < 2.6, `${ueber.toFixed(1)} m`); assert.ok(Math.hypot(q.x, q.z - 40) < 16); }
  haeuser.schritt(ABRISS.wiederNach, f); assert.ok(plan.hindernis.weg, 'nicht, solange das Auto daneben steht');
  f.setze(0, -60, 0); assert.equal(haeuser.schritt(0.1, f).length, 1); assert.ok(!plan.hindernis.weg && !haus.schaden && !haus.risse.length);
});

const baumprobe = (auto, tempo) => {
  const h = new Hindernisse(), baum = { x: 0, z: 20, y: g.bodenHoehe(0, 20), s: 1.2, hoch: 7, w: 0 }, hindernis = { x: 0, z: 20, r: 0.48, oben: 99, baum };
  h.dazu(hindernis); const f = new Fahrzeug(auto.werte, h); f.setze(0, 10, 0); f.vz = tempo; return { f, hindernis, baum };
};
test('Ein angefahrener Baum fällt in Fahrtrichtung um, das Auto fährt weiter, später wächst er nach', () => {
  for (const auto of AUTOS) {
    const { f, hindernis, baum } = baumprobe(auto, 15), b = new Baeume(); fahre(f, 1.5, { gas: 1 });
    const e = f.ereignisse.filter(e => e.art === 'baum'); assert.equal(e.length, 1, auto.name); assert.ok(f.z > 24 && f.tempo > 8 && hindernis.weg);
    b.faelle(e[0]); let auf = 0, zeit = 0; for (; !baum.zeit && zeit < 6; zeit += 1 / 60) auf += b.schritt(1 / 60, f).length;
    assert.equal(auf, 1); assert.ok(zeit > 0.6 && zeit < 4, `${zeit.toFixed(1)} s`); assert.ok(baum.dz > 0.95 && baum.kipp > 1.2 && baum.kipp < 1.9);
    f.setze(0, 25, 0); for (let i = 0; i < BAUM.liegt * 60 * 1.2; i++) b.schritt(1 / 60, f); assert.ok(hindernis.weg, 'wächst nicht neben dem Auto nach');
    f.setze(0, 90, 0); for (let i = 0; i < 120; i++) b.schritt(1 / 60, f); b.aufraeumen(); assert.ok(!hindernis.weg && baum.kipp === 0 && baum.gross === 1 && !b.aktiv.length);
  }
});
test('Ganz sachtes Anstupsen fällt keinen Baum und lässt nicht hindurch', () => {
  const { f, hindernis } = baumprobe(AUTOS[0], 2.5); fahre(f, 6, f => ({ gas: f.tempo < 2 ? 0.1 : 0 })); assert.ok(!hindernis.weg && f.z < 19);
});

const mit = (talent, x = 0, z = 0, w = 0, h = new Hindernisse()) => { const f = new Fahrzeug(AUTOS[0].werte, h); f.talent = talent; f.setze(x, z, w); return f; };
const hausDa = (h, z) => { const o = { x: 0, z, w: 0, hx: 4, hz: 4, oben: 99, haus: true }; h.dazu(o); return o; };
test('Jedes Auto hat ein eigenes Talent, das wirkt, endet und wieder lädt', () => {
  assert.equal(new Set(AUTOS.map(a => a.talent)).size, AUTOS.length);
  for (const a of AUTOS) {
    const T = TALENTE[a.talent], f = mit(a.talent); assert.ok(T, a.name);
    assert.equal(f.nutzeTalent(), null, a.name); assert.ok(f.nutzeTalent(), 'nicht zweimal');
    fahre(f, T.dauer + T.laden + 0.2, {}); assert.ok(!f.kraft && f.ladung === 0 && !f.flug, a.name); if (f.amBoden) assert.equal(f.nutzeTalent(), null);
  }
});
test('Rakete, Sprung, Nachtflug und Blitzsprung bewegen das Auto', () => {
  let f = mit('rakete'); f.nutzeTalent(); fahre(f, 1, {}); assert.ok(f.tempo > 25);
  f = mit('sprung'); f.nutzeTalent(); let hoch = 0; fahre(f, 2.5, f => { hoch = Math.max(hoch, f.y - g.hoehe(f.x, f.z)); return {}; }); assert.ok(hoch > 4.5 && hoch < 8 && arten(f).includes('landung'), hoch.toFixed(1));
  f = mit('flug'); f.nutzeTalent(); hoch = 0; let zeit = 0; while (f.flug && zeit < 40) { f.schritt(SCHRITT, { gas: 1 }); hoch = Math.max(hoch, f.y - g.hoehe(f.x, f.z)); zeit += SCHRITT; } assert.ok(hoch > 15 && zeit < 25, `${hoch.toFixed(0)} m, ${zeit.toFixed(0)} s`);
  const h = new Hindernisse(); hausDa(h, 42); f = mit('blitz', 0, 0, 0, h); f.nutzeTalent(); assert.ok(f.z > 25 && f.z < 37, 'vor dem Haus gelandet'); 
  f = mit('blitz', g.SEE.x, g.SEE.z - g.SEE.r - 45, 0); f.nutzeTalent(); assert.ok(g.hoehe(f.x, f.z) >= g.SEE.y, 'nicht im See');
});
test('Tarnkappe geht durch Häuser und endet nicht mittendrin, der Riese walzt sie um', () => {
  let h = new Hindernisse(); hausDa(h, 20); let f = mit('geist', 0, 0, 0, h); f.nutzeTalent(); fahre(f, 3, { gas: 1 }); assert.ok(f.z > 26 && !arten(f).includes('stoss'));
  f = mit('geist', 0, 20, 0, h); f.nutzeTalent(); fahre(f, 9, {}); assert.ok(f.kraft && Math.abs(f.z - 20) < 1); fahre(f, 3, { gas: 1 }); assert.ok(!f.kraft && f.z > 25);
  h = new Hindernisse(); const o = hausDa(h, 20); f = mit('riese', 0, 0, 0, h); f.nutzeTalent(); fahre(f, 3, { gas: 1 }); const e = f.ereignisse.find(e => e.riese); assert.ok(e && f.z > 26);
  const l = new Haeuser([{ x: 0, y: 0, z: 20, w: 0, b: 8, t: 8, h: 4, first: 3, hindernis: o }]); assert.equal(l.treffer(e).art, 'einsturz');
});
test('Donnerschlag fällt Bäume nur ringsum, Magnet holt Sterne aus der Ferne', () => {
  const h = new Hindernisse(), baum = (x, z) => { const o = { x, z, r: 0.4, oben: 99, baum: { x, z, y: 0, s: 1, hoch: 6 } }; h.dazu(o); return o; }, nah = [baum(10, 0), baum(-5, 18)], fern = baum(0, DONNER + 6), haus = hausDa(h, -22);
  const f = mit('donner', 0, 0, 0, h); f.nutzeTalent(); assert.ok(nah.every(o => o.weg) && !fern.weg); assert.ok(f.ereignisse.some(e => e.art === 'stoss' && e.hindernis === haus && Math.abs(e.z + 18) < 0.1)); assert.ok(f.ereignisse.find(e => e.hindernis === nah[0]).dx > 0.9);
  const s = new Sammlung(), d = s.dinge.find(d => d.art === 'stern'), m = mit('magnet', d.x + 12, d.z); m.y = d.y - 0.8; assert.ok(!s.schritt(0.01, m).some(e => e.ding === d)); m.nutzeTalent(); assert.ok(s.schritt(0.01, m).some(e => e.ding === d));
});
test('Kletterkralle kommt besser bergauf, Eiszauber trägt über den See und rettet beim Tauchen', () => {
  const weit = an => { const f = mit('klettern', 0, 490, 0); if (an) f.nutzeTalent(); fahre(f, 6, { gas: 1 }); return f.y; }; assert.ok(weit(true) > weit(false) + 5, `${weit(true).toFixed(0)} gegen ${weit(false).toFixed(0)} m`);
  let f = mit('eis', g.SEE.x, g.SEE.z - g.SEE.r - 30, 0); f.nutzeTalent(); fahre(f, 7, { gas: 1 }); assert.ok(!arten(f).includes('eingetaucht') && f.z > g.SEE.z);
  f = mit('eis', g.SEE.x, g.SEE.z, 0); fahre(f, 2, {}); assert.ok(f.tauch); f.nutzeTalent(); fahre(f, 0.5, {}); assert.ok(!f.tauch && f.y >= g.SEE.y);
});
