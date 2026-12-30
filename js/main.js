import * as THREE from '../lib/three.module.js';
import { AUTOS } from './autos.js';
import { baueAuto } from './autobau.js';
import { baueWelt, umgebung } from './welt.js';
import { Fahrzeug, Hindernisse, SCHRITT, BOOST, FLUG, LUFT } from './fahren.js';
import { Sammlung, STERNE_FUER_BOOST, FLUEGEL_PREIS, SCHATZ } from './sammeln.js';
import { TALENTE } from './talente.js';
import { Unterwasser } from './tauchen.js';
import { Bahn, TOR } from './bahn.js';
import { Baeume } from './baeume.js';
import { Dinge, Extras, Himmel, Blasen, Waldarbeit, Lenkrad, Kraftbild } from './dinge.js';
import { Gewoelbe, deckenHoehe } from './gewoelbe.js';
import { Parcours, REIFEN } from './parcours.js';
import { KETTE, FINALE, ketten as alleKetten } from './kette.js';
import { Kettenbild, Verkleidung } from './kettenbild.js';
import { STAFETTE } from './stafette.js';
import { Hindernisbild } from './hindernisbild.js';
import { Parcoursbild } from './tunnelbau.js';
import { Luftraum } from './luft.js';
import { Haeuser } from './haeuser.js';
import { Abriss } from './abriss.js';
import { STRASSEN, SEE, LOOPING, loopingLage, hoehe, bodenHoehe, klemm, misch, praege } from './gelaende.js';
import { THEMEN } from './themen.js';
import { Klang } from './klang.js';

const $ = id => document.getElementById(id);
const speicher = {
  lies: k => { try { return localStorage.getItem('fahr-' + k); } catch { return null; } },
  schreib: (k, v) => { try { localStorage.setItem('fahr-' + k, v); } catch { /* ohne Speicher geht es auch */ } },
};
const HUPEN = { van: [[[392, 494], [392, 494]], 0.22], flitzer: [[[587, 740]], 0.4], blitz: [[[740, 932]], 0.35], bat: [[[147, 175], [147, 175], [139, 165]], 0.2], monster: [[[220, 277, 330]], 0.55], cabrio: [[[494, 622]], 0.3], renner: [[[330, 415], [440, 554]], 0.18], kraxler: [[[196, 247, 294]], 0.7], eiswagen: [[523, 659, 784, 1047, 784, 1047], 0.13] };

// ---------- Aufbau ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('bild'), antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.25;
const szene = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(60, 1, 0.3, 1600);
szene.fog = new THREE.Fog('#cdeafa', 200, 950);
szene.environment = umgebung(renderer);
szene.environmentIntensity = 0.45;
const himmelslicht = new THREE.HemisphereLight('#d8efff', '#7d9a4a', 0.9); szene.add(himmelslicht);
const sonne = new THREE.DirectionalLight('#fff3d6', 2.6), SONNE = new THREE.Vector3(70, 95, 45);
sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048); sonne.shadow.normalBias = 0.06; sonne.shadow.bias = -0.0004;
Object.assign(sonne.shadow.camera, { left: -65, right: 65, top: 65, bottom: -65, near: 10, far: 260 });
szene.add(sonne, sonne.target);
// Licht im Tunnel und in der Höhle: fährt mit, draußen ist es aus
const lampe = new THREE.PointLight('#ffe2a8', 0, 45, 1.6); szene.add(lampe); let dunkel = 0, drin = null;

const klang = new Klang(), extras = new Extras(), waldarbeit = new Waldarbeit(), lenkrad = new Lenkrad(kamera), kraftbild = new Kraftbild(szene); szene.add(kamera);
// Alles, was zur gewählten Welt gehört. Beim Wechsel wird es weggeworfen und neu gebaut.
let T, weltNr = Math.max(0, THEMEN.findIndex(t => t.id === speicher.lies('welt')));
let boden, hindernisse, welt, sammlung, dinge, luft, himmel, haeuser, abriss, bahn, unterwasser, blasen, baeume, gewoelbe, parcours, parcoursbild, hindernisbild, ketten, kettenbild;
const verkleidung = new Verkleidung(), geheim = new Set((speicher.lies('geheim') ?? '').split(',').filter(Boolean));
function wegwerfen(gruppe) {
  gruppe.removeFromParent();
  gruppe.traverse(o => {
    o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose();
    for (const m of [o.material ?? []].flat()) { m.map?.dispose(); m.dispose(); }
  });
}
function oeffneWelt(neu) {
  weltNr = neu; T = THEMEN[weltNr];
  if (boden) wegwerfen(boden);
  praege(T.relief);
  boden = new THREE.Group(); szene.add(boden);
  hindernisse = new Hindernisse(); bahn = T.bahn ? new Bahn() : null; gewoelbe = new Gewoelbe(); parcours = new Parcours(T.umwelt.schwerkraft); ketten = alleKetten(); welt = baueWelt(boden, hindernisse, T, bahn, gewoelbe, parcours, ketten);
  for (const h of parcours.hindernisse()) hindernisse.dazu(h); parcoursbild = new Parcoursbild(boden, parcours); hindernisbild = new Hindernisbild(boden, parcours); kettenbild = new Kettenbild(boden, ketten, T); for (const k of ketten) k.pfosten().forEach(p => hindernisse.dazu(p));
  // Sterne, Boosts und Flügel darf man in die nächste Welt mitnehmen
  const { boosts, sterne, gesamt, fluegel } = sammlung ?? {};
  const tauchbar = !T.relief.eis && T.umwelt.see !== 'heiss';
  sammlung = new Sammlung(tauchbar); if (boosts !== undefined) Object.assign(sammlung, { boosts, sterne, gesamt, fluegel });
  dinge = new Dinge(boden, sammlung.dinge); luft = new Luftraum(); himmel = new Himmel(boden, luft);
  unterwasser = tauchbar && T.umwelt.see !== 'frei' ? new Unterwasser() : null; blasen = unterwasser && new Blasen(boden, unterwasser);
  haeuser = new Haeuser(welt.bauten); abriss = new Abriss(boden, haeuser); baeume = new Baeume();
  const [sf, ss, oben, unten, hs] = T.licht;
  sonne.color.set(sf); sonne.intensity = ss; himmelslicht.color.set(oben); himmelslicht.groundColor.set(unten); himmelslicht.intensity = hs;
  szene.fog = new THREE.Fog(...T.nebel); document.body.style.background = T.himmel[1];
  $('karte').style.background = T.boden.wiese + 'd9';
  speicher.schreib('welt', T.id);
}
oeffneWelt(weltNr);

// Startplatz: Dorfstraße, rechte Spur
const dorf = STRASSEN[1].stellen, start = dorf.reduce((a, q) => Math.hypot(q.x + 24, q.z) < Math.hypot(a.x + 24, a.z) ? q : a);
const START = { x: start.x - start.dz * 2.2, z: start.z + start.dx * 2.2, w: Math.atan2(start.dx, start.dz) };

let zustand = 'garage', nr = Math.max(0, AUTOS.findIndex(a => a.id === speicher.lies('auto')));
let auto, fahrzeug;
const gebaut = new Map();

/** Platz der Ich-Sicht: über der Windschutzscheibe, gemessen am fertigen Auto, damit nichts vor der Kamera steht. */
function augenhoehe({ gruppe }, plan) {
  const z = plan.raeder.vorn - 0.9, strahl = new THREE.Raycaster(); let y = 1.1; gruppe.updateMatrixWorld(true);
  for (let l = -0.35; l <= 1; l += 0.15) for (const x of [-0.3, 0, 0.3]) { strahl.set(new THREE.Vector3(x, 9, z + l), new THREE.Vector3(0, -1, 0)); const t = strahl.intersectObject(gruppe, true)[0]; if (t) y = Math.max(y, t.point.y + 0.32 - Math.max(0, l) * 0.12); }
  return new THREE.Vector3(0, y, z);
}
function waehle(neu) {
  nr = (neu + AUTOS.length) % AUTOS.length;
  const plan = AUTOS[nr];
  if (auto) szene.remove(auto.gruppe);
  if (!gebaut.has(plan.id)) { const neu = baueAuto(plan); neu.auge = augenhoehe(neu, plan); gebaut.set(plan.id, neu); }
  auto = gebaut.get(plan.id); extras.gruppe.removeFromParent(); szene.add(auto.gruppe); extras.anbauen(auto, plan);
  fahrzeug = new Fahrzeug(plan.werte, hindernisse, T.umwelt); fahrzeug.strecke = bahn; fahrzeug.gewoelbe = gewoelbe; fahrzeug.talent = plan.talent ?? 'rakete'; fahrzeug.setze(START.x, START.z, START.w);
  Object.assign(optik, { nick: 0, roll: 0, neigung: 0, seit: 0, feder: 0, federV: 0 });
  $('name').textContent = plan.name; $('spruch').textContent = plan.spruch;
  const K = TALENTE[fahrzeug.talent]; $('talentname').textContent = K.name; $('talenttext').textContent = K.text; $('talent').firstElementChild.textContent = K.kurz; for (const n of ['talent', 'talentinfo']) $(n).style.setProperty('--talent', K.farbe);
  $('w-tempo').style.width = plan.werte.tempo / 46 * 100 + '%'; $('w-grip').style.width = plan.werte.grip / 9.5 * 100 + '%'; $('w-gelaende').style.width = plan.werte.gelaende / 0.95 * 100 + '%';
  speicher.schreib('auto', plan.id);
}

// Beim schnellen Durchblättern zeigt sich nur der Name; gebaut wird, sobald man kurz stehen bleibt
let wunschWelt = weltNr, weltUhr = 0;
function zeigeWelt() { const t = THEMEN[wunschWelt]; $('welt').textContent = t.name; $('welt').style.setProperty('--punkt', t.punkt); }
function waehleWelt(neu) { wunschWelt = (neu + THEMEN.length) % THEMEN.length; zeigeWelt(); clearTimeout(weltUhr); weltUhr = setTimeout(betreteWelt, 250); }
function betreteWelt() {
  clearTimeout(weltUhr);
  if (wunschWelt === weltNr) return;
  oeffneWelt(wunschWelt); zeichneGrundkarte(); waehle(nr); kameraSprung = true;
}

// ---------- Eingabe ----------
const tasten = new Set(), finger = { links: 0, rechts: 0, gas: 0, bremse: 0, hand: 0 };
function eingabe() {
  const t = (...k) => k.some(c => tasten.has(c)) ? 1 : 0;
  return {
    gas: Math.max(t('KeyW', 'ArrowUp'), finger.gas), bremse: Math.max(t('KeyS', 'ArrowDown'), finger.bremse),
    lenk: Math.max(t('KeyD', 'ArrowRight'), finger.rechts) - Math.max(t('KeyA', 'ArrowLeft'), finger.links), hand: !!Math.max(t('Space'), finger.hand),
  };
}
const hupe = () => AUTOS[nr].id === 'katze' ? klang.miau() : klang.ton(...HUPEN[AUTOS[nr].id] ?? [[440], 0.4]);
const aktionen = {
  KeyR: () => { fahrzeug.zurueckAufStrasse(); kameraSprung = true; },
  ShiftLeft: () => boosten(), ShiftRight: () => boosten(), Enter: () => boosten(), KeyF: () => kaufen(), KeyE: () => talentieren(),
  KeyC: () => { sicht = (sicht + 1) % SICHTEN.length; kameraSprung = true; melde(SICHTEN[sicht].name); },
  KeyH: () => { hupe(); if (drin) for (const t of [350, 700]) setTimeout(hupe, t); },          // im Tunnel mit Echo
  KeyM: () => { const aus = klang.an; klang.stumm(aus); speicher.schreib('stumm', aus ? '1' : ''); $('ton').setAttribute('aria-pressed', String(aus)); $('ton').classList.toggle('aus', aus); },
  Escape: () => zurGarage(),
};
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (zustand === 'garage') {
    if (e.code === 'ArrowLeft') waehle(nr - 1); else if (e.code === 'ArrowRight') waehle(nr + 1);
    else if (e.code === 'ArrowUp') waehleWelt(wunschWelt - 1); else if (e.code === 'ArrowDown') waehleWelt(wunschWelt + 1);
    else if (e.code === 'Enter' && !(e.target instanceof HTMLButtonElement)) losfahren();
    return;
  }
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
  if (!e.repeat) aktionen[e.code]?.();
  tasten.add(e.code);
});
addEventListener('keyup', e => tasten.delete(e.code));
const loslassen = () => { tasten.clear(); for (const k in finger) finger[k] = 0; document.querySelectorAll('.gedrueckt').forEach(b => b.classList.remove('gedrueckt')); };
addEventListener('blur', loslassen);
for (const b of document.querySelectorAll('[data-pedal]')) {
  const setze = v => { finger[b.dataset.pedal] = v; b.classList.toggle('gedrueckt', !!v); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } setze(1); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => setze(0));
}
addEventListener('contextmenu', e => { if (e.target.closest?.('#spiel')) e.preventDefault(); });
for (const b of document.querySelectorAll('[data-taste]')) {
  // Schon beim Berühren auslösen: Ein Klick kommt oft nicht an, solange ein anderer Finger auf dem Gas liegt
  const los = () => { klang.start(); aktionen[b.dataset.taste](); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); los(); });
  b.addEventListener('click', e => { if (e.detail === 0) los(); b.blur(); });     // Tastatur und Vorlesehilfen
}
$('vor').onclick = () => waehle(nr + 1); $('zurueck').onclick = () => waehle(nr - 1); $('los').onclick = losfahren;
$('welt-vor').onclick = () => waehleWelt(wunschWelt + 1); $('welt-zurueck').onclick = () => waehleWelt(wunschWelt - 1); zeigeWelt();

function losfahren() {
  betreteWelt();
  zustand = 'fahrt'; document.body.dataset.zustand = 'fahrt'; document.activeElement?.blur();
  klang.start(); melde(bahn ? 'Such das Tor zur Achterbahn: der gelbe Punkt auf der Karte' : matchMedia('(pointer: coarse)').matches ? 'Gute Fahrt!' : 'Pfeiltasten: fahren, Umschalt: Superboost');
}
function zurGarage() { zustand = 'garage'; document.body.dataset.zustand = 'garage'; loslassen(); klang.still(); waehle(nr); }

function boosten() {
  if (sammlung.zuende(fahrzeug)) klang.zisch(BOOST.dauer);
  else if (!sammlung.boosts) melde('Kein Boost mehr. Sammle Blitze!');
}
function talentieren() {
  const grund = fahrzeug.nutzeTalent(); if (!grund) return;
  melde({ laeuft: 'Das Talent wirkt gerade', laedt: `Lädt noch ${Math.ceil(fahrzeug.ladung)} Sekunden`, schiene: 'Hier geht das nicht', luft: 'Erst landen!', wasser: 'Erst auftauchen!', eng: 'Da vorn ist kein Platz' }[grund]);
}
function kaufen() {
  const grund = sammlung.kaufe(fahrzeug);
  if (!grund) { klang.ton([523, 784, 1047, 1568], 0.08, 0.12, 'triangle'); melde(sammlung.fluegel > 1 ? `${sammlung.fluegel} Paar Flügel: noch länger fliegen!` : 'Flügel gekauft! Jetzt über eine Rampe springen'); }
  else melde({ fliegt: 'Erst landen, dann einkaufen', voll: 'Mehr Flügel passen nicht ans Auto', zuwenig: `Ein Paar Flügel kostet ${FLUEGEL_PREIS} Sterne` }[grund]);
}
let meldungEnde = 0;
function melde(text) { $('meldung').textContent = text; $('meldung').classList.add('da'); meldungEnde = performance.now() + 3200; }

// ---------- Auto zeichnen ----------
const drehung = new THREE.Matrix4(), optik = { nick: 0, roll: 0, neigung: 0, seit: 0, feder: 0, federV: 0 };
/** Nach dem Stampfer ist das Auto platt und ploppt dann wieder auf. */
function platte(dt) {
  const f = fahrzeug; if (!f.platt) return;
  f.platt = Math.max(0, f.platt - dt); const p = f.platt, k = p > 0.5 ? 1 : p * 2 * (1 + 0.5 * Math.sin((0.5 - p) * 25));
  auto.gruppe.scale.y *= 1 - 0.72 * k; auto.gruppe.scale.x *= 1 + 0.25 * k; auto.gruppe.scale.z *= 1 + 0.15 * k;
  if (!p) klang.ton([262, 523, 1047], 0.05, 0.14, 'sine');
}
const drall = new THREE.Vector3();
function zeigeAuto(dt, e) {
  const f = fahrzeug, g = auto.gruppe, a = f.werte, s = Math.sin(f.w), c = Math.cos(f.w), L = a.radstand / 2;
  const z = (l, q) => f.boden(f.x + s * l + c * q, f.z + c * l - s * q);   // q > 0 = linke Seite
  const flug = !!f.flug || f.y - f.boden(f.x, f.z) > 0.5;
  // in der Luft folgt die Nase der Flugbahn, am Boden dem Gelände
  const nick = f.flug ? klemm(f.vy * 0.04, -0.35, 0.35) : flug ? Math.atan2(f.vy, Math.max(8, f.tempo)) * 0.6 : Math.atan2(z(L, 0) - z(-L, 0), 2 * L);
  const roll = f.flug ? f.lenk * 0.55 : flug ? optik.roll * 0.98 : Math.atan2(z(0, a.spur) - z(0, -a.spur), 2 * a.spur);
  const t = 1 - Math.exp(-dt * (f.flug ? 4 : flug ? 3 : 14));
  optik.nick += (nick - optik.nick) * t; optik.roll += (roll - optik.roll) * t;
  const { vorn, hinten } = AUTOS[nr].raeder, lage = f.looping && loopingLage(f.looping.runde, vorn, hinten);
  if (lage) { optik.nick = lage.nick; optik.roll = 0; }
  const tw = 1 - Math.exp(-dt * 7);
  optik.seit += (klemm(f.quer * 0.0035, -0.09, 0.09) - optik.seit) * tw;
  optik.neigung += (klemm(-f.laengs * 0.0028, -0.05, 0.06) - optik.neigung) * tw;
  optik.federV += (-optik.feder * 160 - optik.federV * 14) * dt; optik.feder = klemm(optik.feder + optik.federV * dt, -0.16, 0.16);

  // Mitte der vier Räder statt Bodenmitte: so sinkt auf Kuppen kein Rad ein
  const y = flug || f.looping ? f.y : Math.max(f.y, (z(L, a.spur) + z(L, -a.spur) + z(-L, a.spur) + z(-L, -a.spur)) / 4);
  g.position.set(f.x, y, f.z);
  if (lage) {
    const vor = lage.vor - LOOPING.r * Math.sin(f.looping.runde);
    g.position.set(f.x + s * vor, LOOPING.y + lage.hoch, f.z + c * vor);
  }
  g.rotation.set(-optik.nick, f.w, optik.roll, 'YXZ');
  // Weggeschleudert: Überschlag um die eigene Mitte, am Boden schnell zu Ende
  if (f.wirbel) {
    const W = f.wirbel; W.zeit += dt * (f.amBoden && W.zeit > 0.2 ? 4 : 1); const t = Math.min(1, W.zeit / W.dauer), h = auto.hoch / 2;
    g.rotation.z += W.um * 2 * Math.PI * (1 - (1 - t) ** 1.6); drall.set(0, h, 0).applyEuler(g.rotation); g.position.x -= drall.x; g.position.y += h - drall.y; g.position.z -= drall.z;
    if (t === 1 && f.amBoden) f.wirbel = null;
  }
  if (f.bahn) {
    const l = bahn.auto(f.bahn.s, vorn, hinten); g.position.set(...l.p);
    g.quaternion.setFromRotationMatrix(drehung.makeBasis(...[l.seite, l.oben, l.vor].map(a => new THREE.Vector3(...a)))); optik.nick = Math.asin(l.vor[1]); optik.roll = 0;
  }
  auto.aufbau.position.y = optik.feder;
  auto.aufbau.rotation.set(optik.neigung, 0, optik.seit);
  const vf = f.bahn ? f.bahn.v : f.looping ? f.looping.v : f.vx * s + f.vz * c;
  for (const r of auto.raeder) { r.dreh.rotation.x += (e.hand && !r.vorn ? 0 : vf) / r.r * dt; if (r.vorn) r.lenk.rotation.y = -f.lenk * 0.45; }
  auto.ruecklicht.emissiveIntensity = e.bremse || e.hand ? 2.5 : 0.35;
}

// ---------- Staub ----------
const ST = 90, staub = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.32, roughness: 1, depthWrite: false }), ST);
staub.frustumCulled = false; szene.add(staub);
const koerner = Array.from({ length: ST }, () => ({ t: 1, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, gr: 0 })), hilf = new THREE.Object3D(), ton = new THREE.Color();
koerner.forEach((_, i) => staub.setColorAt(i, ton.set('#ffffff')));
let naechstes = 0, staubRest = 0;
function korn(x, y, z, art, wucht = 1) {
  const k = koerner[naechstes], r = () => Math.random() - 0.5;
  Object.assign(k, { t: 0, x: x + r() * 0.6, y: y + 0.2, z: z + r() * 0.6, vx: r() * 3 * wucht, vy: 1 + Math.random() * 1.6 * wucht, vz: r() * 3 * wucht, gr: (0.2 + Math.random() * 0.35) * (wucht < 1 ? 0.45 : 1) });
  staub.setColorAt(naechstes, ton.set(art === 'rauch' ? '#f2f2f2' : art === 'wasser' ? '#bfeaff' : art === 'putz' ? '#ddd3c2' : art === 'laub' ? '#7fa04a' : T.staub)); staub.instanceColor.needsUpdate = true;
  naechstes = (naechstes + 1) % ST;
}
function stauben(dt) {
  if (fahrzeug.looping || fahrzeug.flug) staubRest = 0;
  if (fahrzeug.tauch) { staubRest += dt * 9; for (; staubRest > 1; staubRest--) korn(fahrzeug.x, fahrzeug.y + 1.6, fahrzeug.z, 'wasser', 0.5); }
  const f = fahrzeug, rauch = !f.neben && f.rutscht > 4 && f.tempo > 6;
  if (f.amBoden && !f.looping && !f.tauch && (rauch || (f.neben && f.tempo > 7))) {
    staubRest += dt * (rauch ? 45 : 28);
    for (; staubRest > 1; staubRest--) { const q = (Math.random() > 0.5 ? 1 : -1) * f.werte.spur, l = -f.werte.radstand / 2, s = Math.sin(f.w), c = Math.cos(f.w); korn(f.x + s * l + c * q, f.y, f.z + c * l - s * q, rauch ? 'rauch' : 'staub'); }
  }
  koerner.forEach((k, i) => {
    if (k.t < 1) { k.t += dt * 1.3; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt; }
    hilf.position.set(k.x, k.y, k.z); hilf.scale.setScalar(k.t < 1 ? k.gr * Math.sin(Math.PI * Math.sqrt(k.t)) * 1.3 + 1e-4 : 1e-4); hilf.updateMatrix(); staub.setMatrixAt(i, hilf.matrix);
  });
  staub.instanceMatrix.needsUpdate = true;
}

// ---------- Kamera ----------
const SICHTEN = [{ name: 'Kamera: hinter dem Auto', weit: 8.2, hoch: 3.3, blick: 1.3 }, { name: 'Kamera: weit weg', weit: 14, hoch: 6.5, blick: 1 }, { name: 'Kamera: ganz nah', weit: 5.4, hoch: 2, blick: 1.5 }, { name: 'Du sitzt am Steuer!', weit: 5.4, hoch: 2, blick: 1.5, innen: true }];
const wende = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.07, Math.PI, 0, 'YXZ'));
let sicht = 0, kameraSprung = true, kw = 0, kreis = 2.5, kh = 0;
const blickruhe = new THREE.Euler(); let film = 0; const filmort = new THREE.Vector3(), filmziel = new THREE.Vector3();
const ziel = new THREE.Vector3(), ziel2 = new THREE.Vector3(), zuschauer = new THREE.Vector3(), mitte = new THREE.Vector3();
let schau = 0, wackeln = 0, schiene = 0;
const schienenOrt = new THREE.Vector3(), schienenOben = new THREE.Vector3(0, 1, 0), trueb = new THREE.Color();
function fuehreKamera(dt) {
  const f = fahrzeug, p = auto.gruppe.position;
  if (zustand === 'garage') {
    kamera.up.set(0, 1, 0); kreis += dt * 0.25;
    const hochkant = innerHeight > innerWidth, r = (hochkant ? 10.5 : 8) + klemm((auto.hoch - 1.3) * 1.6, 0, 2.2);
    kamera.position.set(f.x + Math.sin(kreis) * r, f.y + 2.5, f.z + Math.cos(kreis) * r);
    kamera.position.y = Math.max(kamera.position.y, bodenHoehe(kamera.position.x, kamera.position.z) + 1);
    ziel.set(f.x, f.y + klemm(auto.hoch / 2, 0.7, 1.4), f.z); kamera.lookAt(ziel); kameraSprung = true;
  } else {
    const S = SICHTEN[sicht];
    let d = f.w - kw; d = Math.atan2(Math.sin(d), Math.cos(d));
    if (kameraSprung) { kw = f.w; kh = p.y; schau = 0; schiene = 0; kameraSprung = false; } else { kw += d * (1 - Math.exp(-dt * 5)); kh += (p.y - kh) * (1 - Math.exp(-dt * 9)); }
    const v = f.tempo / 44, g = 1 + (kraftbild.gross - 1) * 0.35, weit = (S.weit + v * 2) * g;
    kamera.position.set(f.x - Math.sin(kw) * weit, kh + S.hoch * g, f.z - Math.cos(kw) * weit);
    kamera.position.y = Math.max(kamera.position.y, hoehe(kamera.position.x, kamera.position.z) + 1.1);
    // In Tunnel und Höhle bleibt sie unter der Decke, auf dem Hügel darüber
    const o = gewoelbe.ort(kamera.position.x, kamera.position.z);
    if (o && kamera.position.y < o.dach + 1) {
      if (f.drinnen || (Math.abs(o.q) < o.s.W && kamera.position.y < o.decke)) {
        const q = klemm(o.q, 1 - o.s.W, o.s.W - 1); kamera.position.x += o.s.dz * (q - o.q); kamera.position.z -= o.s.dx * (q - o.q);
        kamera.position.y = klemm(kamera.position.y, bodenHoehe(kamera.position.x, kamera.position.z) + 0.6, o.s.y + deckenHoehe(o.s, q) - 0.6);
      } else kamera.position.y = o.dach + 1;
    }
    ziel.set(f.x + Math.sin(kw) * 3, kh + S.blick, f.z + Math.cos(kw) * 3);
    // Während einer Kettenreaktion schaut die Kamera von oben der Maschine zu
    const K = f.halt; film += ((K ? 1 : 0) - film) * (1 - Math.exp(-dt * (K ? 2.5 : 4)));
    if (K) { const a = K.w + 0.6 + K.zeit * 0.13, b = K.blick(); filmort.set(K.x + Math.sin(a) * 25, Math.max(K.y + 13, bodenHoehe(K.x + Math.sin(a) * 25, K.z + Math.cos(a) * 25) + 3), K.z + Math.cos(a) * 25); filmziel.lerp(mitte.set(misch(K.x, b.x, 0.7), b.y, misch(K.z, b.z, 0.7)), film < 0.05 ? 1 : 1 - Math.exp(-dt * 4)); }
    if (film > 0.01) { kamera.position.lerp(filmort, film); ziel.lerp(filmziel, film); } else film = 0;
    // Beim Looping schräg von hinten zuschauen, danach weich zurück
    schau += ((f.looping ? 1 : 0) - schau) * (1 - Math.exp(-dt * (f.looping ? 5 : 2.5)));
    if (f.looping) { const r = f.looping.richtung, s = Math.sin(LOOPING.w) * r, c = Math.cos(LOOPING.w) * r; zuschauer.set(LOOPING.x - s * 21 + c * 13, LOOPING.y + 8, LOOPING.z - c * 21 - s * 13); }
    if (schau > 0.01) { kamera.position.lerp(zuschauer, schau); ziel.lerp(mitte.set(LOOPING.x, LOOPING.y + LOOPING.r * 0.9, LOOPING.z), schau * 0.75); } else schau = 0;
    // Unter Wasser bleibt auch die Kamera unter der Oberfläche, sobald es tief genug ist
    if (f.tauch && SEE.y - p.y > 2.6) kamera.position.y = Math.max(Math.min(kamera.position.y, SEE.y - 0.7), hoehe(kamera.position.x, kamera.position.z) + 0.9);
    // Auf der Achterbahn fährt sie auf den Schienen hinterher und dreht sich im Überschlag mit
    schiene += ((f.bahn ? 1 : 0) - schiene) * (1 - Math.exp(-dt * (f.bahn ? 4 : 3))); kamera.up.set(0, 1, 0);
    if (f.bahn) { const l = bahn.lage(f.bahn.s - 8.5); schienenOben.lerp(ziel2.set(...l.oben), 1 - Math.exp(-dt * 10)).normalize(); schienenOrt.set(...l.p).addScaledVector(schienenOben, 3.4); }
    if (schiene > 0.01) { kamera.position.lerp(schienenOrt, schiene); if (f.bahn) { ziel.lerp(ziel2.copy(p).addScaledVector(schienenOben, 1.2), schiene); kamera.up.lerp(schienenOben, schiene).normalize(); } } else { schiene = 0; schienenOben.set(0, 1, 0); }
    if (wackeln > 0) { wackeln = Math.max(0, wackeln - dt); ziel.x += Math.sin(zeit * 60) * wackeln * 0.6; ziel.y += Math.cos(zeit * 47) * wackeln * 0.6; }
    kamera.lookAt(ziel);
    // Ich-Sicht: fest im Auto, auch im Looping und auf der Achterbahn
    if (S.innen && film < 0.02) {
      const g = auto.gruppe; g.updateMatrixWorld(); kamera.position.copy(auto.auge).applyMatrix4(g.matrixWorld); (f.wirbel ? kamera.quaternion.setFromEuler(blickruhe.set(-optik.nick, f.w, optik.roll, 'YXZ')) : kamera.quaternion.copy(g.quaternion)).multiply(wende);      // beim Überschlag dreht sich die Sicht nicht mit
      if (wackeln > 0) kamera.position.y += Math.sin(zeit * 60) * wackeln * 0.12;
    }
  }
  lenkrad.zeichne(zustand === 'fahrt' && !!SICHTEN[sicht].innen && film < 0.02, f.lenk, kamera.aspect);
  const fov = zustand === 'garage' ? 45 : 58 + 16 * klemm(f.tempo / 44, 0, 1) + (f.boost > 0 ? 9 : 0);
  if (Math.abs(fov - kamera.fov) > 0.05) { kamera.fov += (fov - kamera.fov) * (1 - Math.exp(-dt * 4)); kamera.updateProjectionMatrix(); }
  // In der Garage rückt das Auto nach oben, darunter steht die Auswahl
  if (zustand === 'garage') kamera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.13, innerWidth, innerHeight); else if (kamera.view?.enabled) kamera.clearViewOffset();
  const unter = unterwasser && kamera.position.y < SEE.y && Math.hypot(kamera.position.x - SEE.x, kamera.position.z - SEE.z) < SEE.r + 20;
  if (unter) { szene.fog.color.copy(trueb.set(T.see.farbe).multiplyScalar(0.75)); szene.fog.near = 6; szene.fog.far = 75; } else { szene.fog.color.set(T.nebel[0]); szene.fog.near = T.nebel[1]; szene.fog.far = T.nebel[2]; }
  // Schatten in ganzen Schritten nachführen, sonst flimmern die Kanten
  sonne.target.position.set(Math.round(f.x / 4) * 4, Math.round(f.y / 4) * 4, Math.round(f.z / 4) * 4); sonne.position.copy(sonne.target.position).add(SONNE);
}

// ---------- Karte ----------
const KARTE = 1010, karte = $('karte'), kk = karte.getContext('2d'), grundkarte = document.createElement('canvas');
function zeichneGrundkarte() {
  grundkarte.width = grundkarte.height = karte.width;
  const k = grundkarte.getContext('2d'), m = karte.width / KARTE, q = v => (v + KARTE / 2) * m;
  k.lineCap = k.lineJoin = 'round';
  k.fillStyle = T.see.farbe; k.beginPath(); k.arc(q(-SEE.x), q(-SEE.z), SEE.r * m, 0, 7); k.fill();
  // Karte zeigt +z nach oben und +x nach links, passend zum Blick in Fahrtrichtung
  if (bahn) { k.setLineDash([9, 6]); k.strokeStyle = '#e8322c'; k.lineWidth = 4; k.beginPath(); bahn.lagen.forEach(({ p }, i) => k[i ? 'lineTo' : 'moveTo'](q(-p[0]), q(-p[2]))); k.stroke(); k.setLineDash([]); }
  for (const [dick, f] of [[9, () => '#ffffff'], [5, s => T.strasse[s.art][0]]]) for (const s of STRASSEN) {
    k.strokeStyle = f(s); k.lineWidth = dick; k.beginPath(); s.stellen.forEach((p, i) => k[i ? 'lineTo' : 'moveTo'](q(-p.x), q(-p.z))); k.stroke();
  }
  for (const g of gewoelbe.liste) for (const [dick, f] of [[13, '#14263b'], [7, g.art === 'hoehle' ? '#9f7bff' : '#c9d2da']]) { k.lineCap = 'butt'; k.strokeStyle = f; k.lineWidth = dick; k.beginPath(); g.st.forEach((p, i) => k[i ? 'lineTo' : 'moveTo'](q(-p.x), q(-p.z))); k.stroke(); }
}
zeichneGrundkarte();
function zeichneKarte() {
  const n = karte.width, m = n / KARTE, M = KARTE / 2, f = fahrzeug;
  kk.clearRect(0, 0, n, n); kk.drawImage(grundkarte, 0, 0);
  if (f.flug || sammlung.fluegel) for (const d of luft.ringe) if (!d.weg) { kk.fillStyle = d.art === 'gold' ? '#ffe04a' : '#4fd6ff'; kk.beginPath(); kk.arc((M - d.x) * m, (M - d.z) * m, 4.5, 0, 7); kk.fill(); }
  if (bahn) { kk.fillStyle = '#ffe04a'; kk.strokeStyle = '#14263b'; kk.lineWidth = 3; kk.beginPath(); kk.arc((M - TOR.x) * m, (M - TOR.z) * m, 9, 0, 7); kk.fill(); kk.stroke(); }
  kk.save(); kk.translate((M - f.x) * m, (M - f.z) * m); kk.rotate(-f.w);
  kk.fillStyle = '#ff4a12'; kk.strokeStyle = '#fff'; kk.lineWidth = 3; kk.beginPath(); kk.moveTo(0, -14); kk.lineTo(10, 11); kk.lineTo(0, 5); kk.lineTo(-10, 11); kk.closePath(); kk.stroke(); kk.fill(); kk.restore();
}

// ---------- Sammeln und Vorräte ----------
/** Ankündigung am Eingang, dunkler und mit Lampe, solange das Auto drinnen ist. */
function beleuchte(dt) {
  const o = zustand === 'fahrt' ? fahrzeug.drinnen?.g ?? null : null;
  if (o && o !== drin) { melde(o.art === 'hoehle' ? `${o.name}! Findest du den Schatz?` : o.ast ? o.name : `${o.name}: Hup mal!`); klang.ton(o.art === 'hoehle' ? [330, 392, 494, 659] : [262, 330], 0.12, 0.1, 'sine'); lampe.color.set(o.art === 'hoehle' ? '#9fd8ff' : '#ffe2a8'); }
  drin = o; dunkel += ((o ? 1 : 0) - dunkel) * (1 - Math.exp(-dt * 5));
  himmelslicht.intensity = T.licht[4] * (1 - 0.55 * dunkel); szene.environmentIntensity = 0.45 * (1 - 0.5 * dunkel); lampe.intensity = 75 * dunkel;
  lampe.position.set(fahrzeug.x + Math.sin(fahrzeug.w) * 2, fahrzeug.y + 4.6, fahrzeug.z + Math.cos(fahrzeug.w) * 2);
}
/** Nach einem Treffer in einer Stafette: Was war falsch? */
const tempoTipp = ({ tipp, soll }, sonst) => ({ schnell: `Zu schnell, fahr ${soll}`, langsam: `Zu langsam, fahr ${soll}`, knapp: 'Tempo stimmt, warte auf Grün' })[tipp] ?? sonst;
const GEFUNDEN = {
  schub: () => { klang.zisch(1.3); klang.ton([392, 587, 784, 1175], 0.05, 0.11); melde('Pfeile mit Schwung!'); },
  bremsfeld: () => { klang.ton([392, 294, 220, 165], 0.07, 0.12); melde('Falsche Richtung: Die Pfeile bremsen!'); },
  pendel: e => { klang.rumms(20, 90); klang.poltern(); wackeln = 1.1; melde('KAWUMM! ' + tempoTipp(e, 'Abflug!')); for (let i = 0; i < 24; i++) korn(fahrzeug.x, fahrzeug.y + 1, fahrzeug.z, 'staub', 3); },
  drehkreuz: () => { klang.rumms(8, 220); melde('Weggefegt!'); },
  platt: e => { klang.rumms(18, 70); wackeln = 0.9; melde('Platsch! ' + tempoTipp(e, 'Platt wie eine Flunder!')); for (let i = 0; i < 16; i++) korn(fahrzeug.x, fahrzeug.y + 0.3, fahrzeug.z, 'staub', 2.6); },
  stafettensicht: e => { klang.ton([523, 523, 784], 0.12, 0.1); melde(`Stafette! Fahr genau ${e.stafette.soll} km/h`); },
  stafettentor: e => { klang.ton([523 * 2 ** (e.nummer / 6), 784 * 2 ** (e.nummer / 6)], 0.06, 0.12, 'triangle'); melde(`Tor ${e.nummer} von ${e.von}`); },
  stafette: e => { sammlung.sterne += STAFETTE.sterne; klang.ton([523, 659, 784, 1047, 1319, 1568], 0.09, 0.14, 'triangle'); melde(`Stafette geschafft! ${STAFETTE.sterne} Sterne`); },
  kettenstart: () => { klang.ton([196, 262], 0.09, 0.14); melde('Klick! Was war das denn?'); },
  dominostart: () => melde('Oh! Die Steine fallen …'),
  klack: e => klang.ton([500 + e.nummer * 22], 0.045, 0.12, 'triangle'),
  kugel: () => { klang.rumms(6, 140); klang.zisch(KETTE.rollt); },
  wippe: () => klang.rumms(12, 110),
  glocke: () => klang.ton([1568, 1568, 2093], 0.16, 0.16, 'sine'),
  lift: () => klang.ton([131, 147, 165, 175, 196, 220, 247, 262], 0.28, 0.1, 'triangle'),
  finale: e => {
    const F = FINALE[e.finale];
    if (!e.drauf) { melde('Der Aufzug fährt ohne dich! Steh auf der Platte'); return; }
    const neu = !geheim.has(e.finale); geheim.add(e.finale); speicher.schreib('geheim', [...geheim].join()); const s = neu ? KETTE.neu : KETTE.wieder; sammlung.sterne += s;
    if (e.finale === 'katapult') { klang.rumms(20, 80); klang.zisch(2); wackeln = 1; } else verkleidung.setze(e.finale, auto);
    klang.ton([523, 659, 784, 1047, 1319, 1568, 2093], 0.09, 0.14, 'triangle'); for (let i = 0; i < 30; i++) korn(fahrzeug.x, fahrzeug.y + 1, fahrzeug.z, i % 2 ? 'wasser' : 'rauch', 3);
    melde(neu ? `Geheimnis ${geheim.size} von ${Object.keys(FINALE).length}: ${F.name}! ${s} Sterne` : `${F.name}! ${s} Sterne`);
  },
  kettenende: () => {},
  drehtuer: () => { klang.ton([330, 440, 554], 0.05, 0.1); melde('Und rum damit!'); },
  trampolin: () => { klang.ton([196, 294, 440, 659], 0.06, 0.14, 'sine'); melde('Hui!'); },
  schatz: () => { klang.ton([523, 659, 784, 1047, 1319], 0.09, 0.13, 'triangle'); melde(`Schatz gefunden: ${SCHATZ} Sterne!`); },
  reifen: () => { sammlung.sterne += REIFEN.sterne; klang.ton([659, 880, 1319], 0.08, 0.13, 'triangle'); melde(`Durch den Feuerreifen! ${REIFEN.sterne} Sterne`); for (let i = 0; i < 10; i++) korn(fahrzeug.x, fahrzeug.y + 1, fahrzeug.z, 'rauch', 1.6); },
  stern: () => klang.ton([988, 1319], 0.07, 0.09, 'triangle'),
  blitz: () => { klang.ton([330, 494, 740], 0.07, 0.12); melde('Superboost! Zünden mit ' + (beruehrung ? 'der Boost-Taste' : 'Umschalt')); },
  fluegel: () => { klang.ton([659, 784, 988, 1319], 0.08, 0.1, 'triangle'); melde(sammlung.fluegel > 1 ? `${sammlung.fluegel} Paar Flügel: noch länger fliegen!` : 'Flügel! Jetzt über eine Rampe springen'); },
  sternboost: () => melde(sammlung.sterne >= FLUEGEL_PREIS && sammlung.fluegel < FLUG.paare ? `Superboost extra! Flügel kaufen ${beruehrung ? 'mit dem Knopf links' : 'mit F'}` : `${STERNE_FUER_BOOST} Sterne: ein Superboost extra!`),
  ring: e => {
    const hoch = 2 ** (Math.min(e.nummer, 14) / 12);
    klang.ton(e.farbe === 'gold' ? [660 * hoch, 990 * hoch] : [440 * hoch, 880 * hoch, 1320 * hoch], 0.07, 0.12, 'triangle');
    if (e.farbe === 'blau') klang.zisch(1.6);
    if (e.nummer % 5 === 0) melde(`${e.nummer} Ringe!`);
  },
  gewitter: () => { klang.donner(); wackeln = 0.6; melde('Gewitter! Das kostet Flugzeit'); },
  blase: () => { klang.ton([392, 587, 880], 0.06, 0.12, 'sine'); melde('Frische Luft!'); },
  ballon: () => { klang.ton([220, 440, 330], 0.08, 0.16, 'sine'); melde('Boing!'); },
};
const beruehrung = matchMedia('(pointer: coarse)').matches;
let letzterStand = '';
function zeigeVorrat() {
  const f = fahrzeug, stand = [sammlung.boosts, sammlung.sterne, sammlung.fluegel].join();
  if (stand !== letzterStand) {
    letzterStand = stand; $('sterne').textContent = sammlung.sterne;
    [...$('boosts').children].forEach((b, i) => b.classList.toggle('voll', i < sammlung.boosts));
    $('boosts').setAttribute('aria-label', `${sammlung.boosts} von ${BOOST.vorrat} Superboosts`); $('fluegel').classList.toggle('voll', !!sammlung.fluegel); $('paare').textContent = sammlung.fluegel > 1 ? '×' + sammlung.fluegel : '';
  }
  const T0 = TALENTE[f.talent], an = f.kraft ? f.kraft.rest / T0.dauer : 1 - f.ladung / T0.laden;
  $('talent').style.setProperty('--voll', Math.round(Math.max(0, an) * 100) + '%'); $('talent').classList.toggle('bereit', !f.kraft && !f.ladung); $('talent').classList.toggle('wirkt', !!f.kraft);
  $('kaufen').hidden = !!f.halt || !!f.flug || sammlung.sterne < FLUEGEL_PREIS || sammlung.fluegel >= FLUG.paare;
  const rest = f.tauch ? f.tauch.luft / LUFT.dauer : f.flug ? f.flug.rest / FLUG.laengstens : f.boost / BOOST.dauer;
  $('kraft').style.visibility = rest > 0 ? 'visible' : 'hidden'; $('kraft').firstElementChild.style.width = rest * 100 + '%'; $('kraft').classList.toggle('fliegt', !!f.flug); $('kraft').classList.toggle('taucht', !!f.tauch); $('kraft').classList.toggle('knapp', !!f.tauch && f.tauch.luft < LUFT.knapp);
}

// ---------- Ablauf ----------
/** Ein Haus hat Risse bekommen oder stürzt ein. */
function getroffen({ art, haus, noch }, e) {
  const p = haus.plan;
  if (art === 'riss') {
    klang.knacks(e.wucht); abriss.ruettle(haus);
    for (let i = 0; i < 10; i++) korn(e.x, e.y + 0.5 + Math.random() * 1.5, e.z, 'putz', 1.3);
    melde(noch === 1 ? `Knacks! ${p.name} wackelt schon` : `Knacks! ${p.name} bekommt Risse`);
  } else {
    klang.poltern(); wackeln = 0.9; melde(`Rumms! ${p.name} stürzt ein!`);
    for (let i = 0; i < 60; i++) korn(p.x + (Math.random() - 0.5) * p.b * 1.3, p.y + Math.random() * 4, p.z + (Math.random() - 0.5) * p.t * 1.3, 'putz', 2.6);
  }
}
function verarbeite(ereignisse) {
  for (const e of ereignisse.splice(0)) {
    if (e.art === 'stoss') { const t = haeuser.treffer(e); if (t) getroffen(t, e); else klang.rumms(e.wucht); optik.federV += Math.min(1.5, e.wucht * 0.1); }
    if (e.art === 'talent') {
      const K = TALENTE[e.talent], F = fahrzeug; melde(K.name + '!'); kraftbild.stosse(F.x, F.y, F.z, K.farbe, e.talent === 'donner' ? 26 : 7);
      if (e.talent === 'donner') { klang.donner(); wackeln = 0.7; } else if (e.talent === 'rakete') klang.zisch(K.dauer); else if (e.talent === 'sprung') klang.miau(); else klang.ton({ riese: [131, 165, 196, 262], geist: [880, 740, 622], eis: [1319, 1568, 2093], blitz: [1760, 880] }[e.talent] ?? [440, 554, 659], 0.09, 0.13, 'triangle');
      if (e.talent === 'blitz') { kameraSprung = true; for (let i = 0; i < 14; i++) korn(e.von.x, e.von.y + 0.5, e.von.z, 'wasser', 1.8); }
    }
    if (e.art === 'talentende') klang.ton([523, 392], 0.08, 0.08, 'triangle');
    if (e.art === 'baum') {
      const b = baeume.faelle(e); if (!e.still) klang.brich(); optik.federV += Math.min(1.2, e.wucht * 0.05);
      for (let i = 0; i < 8; i++) korn(b.x, b.y + 1 + Math.random() * 2, b.z, 'laub', 1.4);
      if (baeume.gefaellt === 1) melde('Baum fällt!'); else if (baeume.gefaellt % 10 === 0) melde(`${baeume.gefaellt} Bäume umgefahren!`);
    }
    if (e.art === 'kartons' && parcours.sprenge(e)) { klang.poltern(); optik.federV += 0.6; melde(e.wucht > 25 ? 'Volltreffer!' : 'Rumms, mitten durch!'); for (let i = 0; i < 10; i++) korn(e.x, e.y ?? fahrzeug.y + 1, e.z, 'putz', 1.5); }
    if (e.art === 'looping') { klang.ton([523, 659, 784, 1047], 0.1); melde('Looping geschafft!'); }
    if (e.art === 'abgestuerzt' || e.art === 'zurueckgerollt') melde('Zu langsam! Mit Superboost klappt es.');
    if (e.art === 'abgehoben') { sammlung.abgehoben(); klang.ton([392, 523, 659, 784], 0.09, 0.12, 'triangle'); melde('Du fliegst! Durch die Ringe lenken'); }
    if (e.art === 'flugende') melde('Der Tank ist leer: sanft landen …');
    if (e.art === 'landung') {
      klang.rumms(e.wucht, 90); optik.federV -= Math.min(3, e.wucht * 0.25);
      for (let i = 0; i < 12; i++) korn(fahrzeug.x, fahrzeug.y, fahrzeug.z, 'staub', 2);
      if (e.luftzeit > 0.7) melde(`${e.luftzeit.toFixed(1).replace('.', ',')} Sekunden ${e.geflogen ? `geflogen, ${e.ringe} ${e.ringe === 1 ? 'Ring' : 'Ringe'}` : 'in der Luft'}!`);
    }
    if (e.art === 'eingetaucht') { klang.rumms(9, 300); for (let i = 0; i < 25; i++) korn(fahrzeug.x, SEE.y, fahrzeug.z, 'wasser', 2.4); melde(T.see.text); }
    if (e.art === 'aufgetaucht') { klang.rumms(5, 400); for (let i = 0; i < 12; i++) korn(fahrzeug.x, SEE.y, fahrzeug.z, 'wasser', 1.6); melde('Puh, wieder an der Luft!'); }
    if (e.art === 'luftknapp') { klang.ton([740, 0.001, 740], 0.12, 0.1, 'sine'); melde('Schnell nach oben, die Luft wird knapp!'); }
    if (e.art === 'luftleer') { klang.rumms(7, 200); melde('Luft alle! Zurück auf die Straße'); kameraSprung = true; }
    if (e.art === 'bahnstart') { klang.ton([392, 494, 587, 784], 0.1, 0.12, 'triangle'); melde('Festhalten, los geht’s!'); }
    if (e.art === 'bahnfahrt') { klang.ton([523, 659, 784, 1047], 0.1); melde('Achterbahn geschafft! Noch eine Runde?'); }
    if (e.art === 'wasser') { klang.rumms(9, 300); melde(T.see.text); kameraSprung = true; }
  }
}
function groesse() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setSize(innerWidth, innerHeight, false);
  kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix();
}
addEventListener('resize', groesse);

let zuletzt = performance.now(), rest = 0, zeit = 0;
function bild(jetzt) {
  const dt = Math.min(0.1, Math.max(0, (jetzt - zuletzt) / 1000)); zuletzt = jetzt; zeit += dt;
  const e = zustand === 'fahrt' ? eingabe() : { gas: 0, bremse: 0, lenk: 0, hand: false };
  if (zustand === 'fahrt') {
    for (rest += dt; rest >= SCHRITT; rest -= SCHRITT) fahrzeug.schritt(SCHRITT, e);
    for (const g of sammlung.schritt(dt, fahrzeug)) GEFUNDEN[g.art](g);
    for (const g of luft.schritt(dt, fahrzeug)) GEFUNDEN[g.art](g);
    for (const g of parcours.schritt(dt, fahrzeug)) GEFUNDEN[g.art](g);
    for (const k of ketten) for (const g of k.schritt(dt, fahrzeug)) GEFUNDEN[g.art](g);
    if (unterwasser) for (const g of unterwasser.schritt(fahrzeug)) GEFUNDEN[g.art](g);
    verarbeite(fahrzeug.ereignisse); zeigeVorrat(); klang.fahrt(fahrzeug, e.gas, AUTOS[nr].id === 'kraxler' ? 0.62 : 1);
    $('tacho').textContent = Math.round(fahrzeug.tempo * 3.6); zeichneKarte();
    // Vor und in einer Stafette zeigt der Tacho das Ziel: grün = Tempo passt
    const S = parcours.stafetten.find(s => s.nah), ab = S ? fahrzeug.tempo * 3.6 / S.soll : 0;
    $('tempo').dataset.ziel = !S ? '' : ab > 1.08 ? 'schnell' : ab < 0.92 ? 'langsam' : 'gut'; $('ziel').textContent = S ? `Ziel ${S.soll}` : '';
    if (S && parcours.stampfer.some(t => t.krach && Math.hypot(t.x - fahrzeug.x, t.z - fahrzeug.z) < 40)) klang.rumms(5, 70);
  }
  if (meldungEnde && jetzt > meldungEnde) { $('meldung').classList.remove('da'); meldungEnde = 0; }
  beleuchte(dt); parcoursbild.zeichne(zeit, fahrzeug); hindernisbild.zeichne(dt, fahrzeug); kettenbild.zeichne(zeit, fahrzeug); zeigeAuto(Math.max(dt, 1e-3), e); stauben(dt); dinge.zeichne(dt, zeit, fahrzeug.x, fahrzeug.z); extras.zeichne(dt, zeit, fahrzeug, sammlung.fluegel); himmel.zeichne(dt, zeit); for (const b of baeume.schritt(dt, fahrzeug)) { if (Math.hypot(b.x - fahrzeug.x, b.z - fahrzeug.z) < 60) klang.rumms(5, 90); for (let i = 1; i < 6; i++) { const l = i / 5 * b.hoch * b.s; korn(b.x + b.dx * l, bodenHoehe(b.x + b.dx * l, b.z + b.dz * l), b.z + b.dz * l, 'staub', 1.3); } } waldarbeit.zeichne(baeume); kraftbild.zeichne(dt, zeit, fahrzeug, auto, TALENTE); platte(dt); if (verkleidung.zeichne(dt, zeit, auto)) { klang.ton([784, 523, 392], 0.08, 0.1, 'triangle'); melde('Puh, wieder normal!'); } haeuser.schritt(dt, fahrzeug); abriss.zeichne(dt, zeit); fuehreKamera(dt); blasen?.zeichne(zeit); welt.aktualisiere(dt, zeit, kamera, fahrzeug);
  renderer.render(szene, kamera);
}

if (speicher.lies('stumm')) aktionen.KeyM();
groesse(); waehle(nr);
document.body.dataset.zustand = 'garage';
if (location.hash === '#test') {
  // Für automatische Prüfungen: Bilder nur auf Abruf, mit fester Zeitfolge
  let t = zuletzt;
  window.spiel = {
    get fahrzeug() { return fahrzeug; }, get sammlung() { return sammlung; }, get luft() { return luft; }, get haeuser() { return haeuser; }, get welt() { return welt; }, get bahn() { return bahn; }, get baeume() { return baeume; }, get gewoelbe() { return gewoelbe; }, get parcours() { return parcours; }, get ketten() { return ketten; }, verkleidung, kraftbild, get hindernisse() { return hindernisse; }, sehe: n => { sicht = n; kameraSprung = true; }, get unterwasser() { return unterwasser; }, kamera,
    waehle, losfahren, renderer, tasten, THEMEN, betrete: id => { wunschWelt = THEMEN.findIndex(t => t.id === id); zeigeWelt(); betreteWelt(); },
    kreis: v => { kreis = v; }, springe: () => { kameraSprung = true; },
    /** Auto frei ansehen, z. B. zum Vergleich mit den Fotos: Winkel um das Auto, Höhenwinkel, Bildbreite in Metern; welt = Landschaft mitzeichnen */
    ansicht: (um, auf, breit, welt = false) => {
      const f = fahrzeug, d = welt ? 14 : 40, w = f.w + um, mitte = f.y + (auf > 1 ? 0 : auto.hoch / 2);
      kamera.clearViewOffset(); kamera.fov = 2 * Math.atan(breit / kamera.aspect / 2 / d) * 180 / Math.PI; kamera.updateProjectionMatrix();
      const versteckt = welt ? [] : szene.children.filter(o => o !== auto.gruppe && !o.isLight && o.visible); versteckt.forEach(o => { o.visible = false; });
      const nebel = szene.fog; szene.fog = null; if (!welt) szene.background = new THREE.Color('#dfe6ee');
      kamera.position.set(f.x + Math.sin(w) * Math.cos(auf) * d, mitte + Math.sin(auf) * d, f.z + Math.cos(w) * Math.cos(auf) * d); kamera.lookAt(f.x, mitte, f.z);
      renderer.render(szene, kamera);
      versteckt.forEach(o => { o.visible = true; }); szene.fog = nebel; szene.background = null;
    },
    bilder: n => { for (let i = 0; i < n; i++) bild(t += 1000 / 60); },
  };
} else renderer.setAnimationLoop(bild);
