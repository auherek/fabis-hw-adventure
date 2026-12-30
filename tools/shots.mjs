// Screenshots und Startprüfung im echten Browser. Aufruf: npm run shots
// Nur einzelne Gruppen: npm run shots -- vergleich garage orte momente handy schleife haus welten wechsel abenteuer baum innen talente parcours kette
// Ergebnis in tools/shots/: Einzelbilder und Übersichten (_autos, _orte, _momente, _haus, _welten, _abenteuer, _baum, _innen, _talente, _parcours, _bildschirme),
// dazu _vergleich-<foto-ordner>: oben das Foto, darunter das Modell aus gleicher Richtung.
// Bricht mit Fehlercode ab, wenn die Seite JavaScript-Fehler meldet oder das Auto nicht losfährt.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AUTOS } from '../js/autos.js';
import { THEMEN } from '../js/themen.js';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ZIEL = path.join(WURZEL, 'tools/shots');
const TYPEN = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const datei = path.join(WURZEL, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!datei.startsWith(WURZEL)) { res.writeHead(403).end(); return; }
  fs.readFile(datei, (e, d) => { res.writeHead(e ? 404 : 200, { 'content-type': TYPEN[path.extname(datei)] ?? 'application/octet-stream' }); res.end(d); });
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`, beginn = Date.now();

// zuerst das installierte Chrome, sonst das Chromium von Playwright (npx playwright install chromium)
const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ channel: 'chrome', args }).catch(() => chromium.launch({ args }));
fs.rmSync(ZIEL, { recursive: true, force: true }); fs.mkdirSync(ZIEL, { recursive: true });

const fehler = [], bilder = { autos: [], orte: [], momente: [], haus: [], welten: [], bildschirme: [], abenteuer: [], baum: [], innen: [], talente: [], parcours: [], kette: [] };
async function seite(groesse, hash = '#test') {
  const p = await (await browser.newContext(groesse)).newPage();
  p.on('console', m => m.type() === 'error' && fehler.push(m.text()));
  p.on('pageerror', e => fehler.push(e.message));
  await p.goto(url + hash, { waitUntil: 'load' });
  await p.waitForFunction(() => document.body.dataset.zustand === 'garage', null, { timeout: 30000 });
  return p;
}
async function unterwegs() {
  const p = await seite({ viewport: { width: 640, height: 400 } });
  await p.evaluate(() => { spiel.losfahren(); document.getElementById('meldung').style.visibility = 'hidden'; });
  return p;
}
async function foto(p, gruppe, name) {
  bilder[gruppe].push((await p.screenshot({ path: path.join(ZIEL, name + '.png') })).toString('base64'));
}

// [Name, Auto, x, z, Winkel, Sekunden Vollgas vor dem Bild]
const ORTE = [
  ['see', 'flitzer', 150, -215, -0.75, 0], ['rampe', 'katze', -38, 137, -0.69, 1.75], ['berge', 'kraxler', -478, -50, 3.6, 0],
  ['ring', 'van', 240, -10, 0.2, 0], ['scheune', 'eiswagen', -14, 70, 0, 0], ['muehle', 'katze', 60, -8, 0.9, 0],
];
const aufgaben = {
  vergleich: async () => { // Vergleich mit den Fotos
    const p = await seite({ viewport: { width: 640, height: 330 } });
    await p.addStyleTag({ content: 'main { display: none !important; }' });
    const blicke = [['links', Math.PI / 2, 0.08], ['rechts', -Math.PI / 2, 0.08], ['oben', 0, 1.45], ['vorne', 0, 0.35], ['hinten', Math.PI, 0.2], ['schraeg', 0.7, 0.35]];
    await Promise.all(await AUTOS.reduce(async (kette, a, i) => {
      const fertig = await kette;
      if (!a.foto) return fertig;
      const paare = [];
      for (const [n, um, auf] of blicke) {
        await p.evaluate(([i, um, auf, b]) => { spiel.waehle(i); spiel.bilder(1); spiel.ansicht(um, auf, b); }, [i, um, auf, n === 'oben' ? 10 : /vorne|hinten/.test(n) ? 4.6 : 5]);
        const datei = path.join(WURZEL, 'fotos', a.foto, n + '.jpg');
        paare.push([fs.existsSync(datei) ? 'data:image/jpeg;base64,' + fs.readFileSync(datei).toString('base64') : '', 'data:image/png;base64,' + (await p.screenshot()).toString('base64')]);
      }
      fertig.push((async () => {
        const v = await browser.newPage({ viewport: { width: 1290, height: 900 } });
        await v.setContent('<body style="margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;background:#fff">' + paare.map(([f, m]) => `<div><img style="width:100%;height:215px;object-fit:contain;${f ? '' : 'visibility:hidden'}" src="${f}"><img style="width:100%" src="${m}"></div>`).join(''));
        await v.screenshot({ path: path.join(ZIEL, `_vergleich-${a.foto}.png`), fullPage: true });
      })());
      return fertig;
    }, Promise.resolve([])));
  },
  garage: async () => {
    const p = await seite({ viewport: { width: 640, height: 480 } });
    for (let i = 0; i < AUTOS.length; i++) for (const [n, k] of [['vorn', 2.45], ['hinten', 4.9]].slice(0, AUTOS[i].foto ? 2 : 1)) {
      await p.evaluate(([i, k]) => { spiel.waehle(i); spiel.kreis(k); spiel.bilder(2); }, [i, k]);
      await foto(p, 'autos', `auto${i}-${n}`);
    }
  },
  orte: async () => {
    const p = await unterwegs();
    for (const [n, ...o] of ORTE) {
      await p.evaluate(([i, x, z, w, gas]) => {
        spiel.waehle(i); spiel.fahrzeug.setze(x, z, w); spiel.springe();
        if (gas) { const r = spiel.renderer.render; spiel.renderer.render = () => {}; spiel.tasten.add('ArrowUp'); spiel.bilder(gas * 60); spiel.renderer.render = r; }
        spiel.bilder(2); spiel.tasten.clear();
      }, [AUTOS.findIndex(a => a.id === o[0]), ...o.slice(1)]);
      await foto(p, 'orte', n);
    }
  },
  momente: async () => {
    const p = await unterwegs();
    // Besondere Momente: Looping, Flug, Boost. Fährt ohne zu zeichnen, bis die Bedingung stimmt.
    for (const [n, id, ort, , bis] of [['looping-1', 'flitzer', 'loop', 0, 'f.looping?.runde > 1.3'], ['looping-2', 'katze', 'loop', 0, 'f.looping?.runde > 3'], ['looping-anfahrt', 'van', 'loop', 0, 'f.tempo > 11'], ['flug', 'katze', 'rampe', 1, 'f.flug && f.flug.zeit > 2.4'], ['boost', 'flitzer', 'ring', 0, 'f.tempo > 30']]) {
      await p.evaluate(async ([i, ort, bis]) => {
        const g = await import('./js/gelaende.js'), pr = new Function('f', 'return ' + bis);
        spiel.waehle(i); const f = spiel.fahrzeug;
        if (ort === 'loop') { const L = g.LOOPING, q = g.loopingSpur(0, 1); f.setze(L.x - Math.sin(L.w) * 60 + Math.cos(L.w) * q, L.z - Math.cos(L.w) * 60 - Math.sin(L.w) * q, L.w); }
        if (ort === 'rampe') { spiel.sammlung.fluegel = 1; const R = g.RAMPEN[1]; f.setze(R.x - Math.sin(R.w) * 30, R.z - Math.cos(R.w) * 30, R.w); }
        if (ort === 'ring') { const s = g.STRASSEN[0].stellen[60]; f.setze(s.x, s.z, Math.atan2(s.dx, s.dz)); f.zuendeBoost(); }
        spiel.springe(); spiel.tasten.add('ArrowUp');
        const r = spiel.renderer.render; spiel.renderer.render = () => {};
        for (let k = 0; k < 900 && !pr(f); k++) spiel.bilder(1);
        spiel.renderer.render = r; const ok = pr(f); spiel.bilder(1); spiel.tasten.clear();
        if (!ok) throw new Error('Moment nicht erreicht: ' + bis);
      }, [AUTOS.findIndex(a => a.id === id), ort, bis]);
      await foto(p, 'momente', n);
    }
    // Räder im Looping aus der Nähe, je einmal unten, seitlich und oben
    for (const [n, id, runde] of [['raeder-1', 'flitzer', 0.8], ['raeder-2', 'kraxler', 1.6], ['raeder-3', 'katze', 3.1]]) {
      await p.evaluate(async ([i, runde]) => {
        const { LOOPING: L } = await import('./js/gelaende.js');
        spiel.waehle(i); const f = spiel.fahrzeug; f.setze(L.x, L.z, L.w); f.looping = { richtung: 1, runde, v: 20, daneben: 0 }; f.schritt(0, {}); spiel.bilder(1); spiel.ansicht(1.35, 0.05, 11, true);
      }, [AUTOS.findIndex(a => a.id === id), runde]);
      await foto(p, 'momente', n);
    }
    // Flügel ausgeklappt im Flug und angelegt auf der Straße
    for (const [n, id, fliegt] of [['fluegel-flug', 'van', true], ['fluegel-katze', 'katze', true], ['fluegel-strasse', 'flitzer', false]]) {
      await p.evaluate(([i, fliegt]) => {
        spiel.waehle(i); const f = spiel.fahrzeug; f.setze(-30, -60, 0.6); spiel.sammlung.fluegel = 1;
        if (fliegt) { f.y += 24; f.flug = { rest: 15, zeit: 0, ringe: 0 }; f.vx = Math.sin(0.6) * 27; f.vz = Math.cos(0.6) * 27; }
        spiel.springe(); spiel.tasten.add('ArrowUp'); spiel.bilder(fliegt ? 45 : 30); spiel.tasten.clear(); spiel.ansicht(0.75, 0.3, 9, true);
      }, [AUTOS.findIndex(a => a.id === id), fliegt]);
      await foto(p, 'momente', n);
    }
    // Auf Ringe, Wolke und Ballon zufliegen
    for (const [n, id, art, nr] of [['ringe', 'flitzer', 'ringe', 11], ['wolke', 'van', 'wolken', 1], ['ballon', 'eiswagen', 'ballons', 1]]) {
      await p.evaluate(([i, art, nr]) => {
        spiel.waehle(i); const f = spiel.fahrzeug, d = spiel.luft[art][nr], w = d.w; f.setze(d.x - Math.sin(w) * 24, d.z - Math.cos(w) * 24, w); f.y = d.y - 1; f.flug = { rest: 9, zeit: 3, ringe: 0 };
        f.vx = Math.sin(w) * 27; f.vz = Math.cos(w) * 27; spiel.springe(); spiel.tasten.add('ArrowUp'); spiel.bilder(6); spiel.tasten.clear();
      }, [AUTOS.findIndex(a => a.id === id), art, nr]);
      await foto(p, 'momente', n);
    }
  },
  haus: async () => { // wiederholt mit Vollgas gegen Haus, Scheune und Mühle, bis sie einstürzen
    const p = await unterwegs();
    for (const [name, nr, auto] of [['haus', 2, 'flitzer'], ['scheune', -2, 'kraxler'], ['muehle', -1, 'van']]) {
      const lauf = art => p.evaluate(([nr, i, art]) => {
        const h = spiel.haeuser.liste.at(nr), q = h.plan, w = q.w + Math.PI, r = spiel.renderer.render;
        if (art === 'anlauf') {
          spiel.waehle(i); const f = spiel.fahrzeug, vorher = h.schaden;
          f.setze(q.x - Math.sin(w) * (q.t / 2 + 11) + Math.cos(w) * 1.5, q.z - Math.cos(w) * (q.t / 2 + 11) - Math.sin(w) * 1.5, w); f.vx = Math.sin(w) * 9; f.vz = Math.cos(w) * 9; spiel.springe();
          spiel.tasten.add('ArrowUp'); spiel.renderer.render = () => {};
          for (let k = 0; k < 240 && h.schaden === vorher; k++) spiel.bilder(1);
          spiel.tasten.clear(); spiel.tasten.add('ArrowDown'); spiel.bilder(35); spiel.tasten.clear(); spiel.renderer.render = r; spiel.bilder(1);
          if (h.schaden === vorher) throw new Error('Haus nicht getroffen');
        } else { spiel.renderer.render = () => {}; spiel.bilder(art); spiel.renderer.render = r; spiel.bilder(1); }
        return !!h.truemmer;
      }, [nr, AUTOS.findIndex(a => a.id === auto), art]);
      await lauf('anlauf'); await foto(p, 'haus', name + '-1');
      let n = 1, weg = false; while (!weg && n++ < 6) { weg = await lauf('anlauf'); if (!weg && n === 4) await foto(p, 'haus', name + '-4'); }
      if (!weg) throw new Error(name + ' stürzt nicht ein');
      await foto(p, 'haus', name + '-faellt'); await lauf(240); await foto(p, 'haus', name + '-truemmer');
    }
  },
  welten: async () => { // jede Welt: im Dorf, auf der Ringstraße und von oben; in drei Seiten gleichzeitig
    const alle = THEMEN.map(t => t.id), fertig = {};
    await Promise.all([0, 1, 2].map(async teil => {
      const p = await unterwegs();
      for (let i = teil; i < alle.length; i += 3) {
        const id = alle[i], ms = await p.evaluate(id => { const t = performance.now(); spiel.betrete(id); return performance.now() - t; }, id);
        fertig[id] = { ms, l: [] };
        // Schaustück: das größte der Welt, sonst eine Stelle mit Blick auf Achterbahn, Saturn oder Schwarm
        const schau = await p.evaluate(id => {
          const g = spiel.welt.schaustuecke.sort((a, b) => b.r - a.r)[0];
          return g ? [g.x - g.r * 1.2 - 16, g.z - g.r * 1.2 - 16, Math.PI / 4, 2] : ({ achterbahn: [20, -67, 1.57, 0], spuk: [-160, 40, 0.7, 6], weltraum: [40, 0, -0.45, 5] })[id] ?? [-160, 40, 0.8, 9];
        }, id);
        for (const [n, x, z, w, hoch] of [['dorf', -40, -12, 1.5, 0], ['weit', -52, 150, 2.6, 26], ['see', 150, -215, -0.75, 12], ['schau', ...schau], ['bahn', 128, 118, -0.16, 0]]) {
          await p.evaluate(([i, x, z, w, hoch]) => {
            spiel.waehle(i); const f = spiel.fahrzeug; f.setze(x, z, w); if (hoch) { f.y += hoch; f.flug = { rest: 9, zeit: 3, ringe: 0 }; }
            const r = spiel.renderer.render; spiel.renderer.render = () => {}; spiel.springe(); spiel.bilder(3); spiel.renderer.render = r; spiel.bilder(1);
          }, [i % AUTOS.length, x, z, w, hoch]);
          if (n === 'dorf') fertig[id].last = await p.evaluate(() => { const i = spiel.renderer.info.render; return `${i.calls}, ${Math.round(i.triangles / 1000)}k`; });
          fertig[id].l.push((await p.screenshot({ path: path.join(ZIEL, `welt-${id}-${n}.png`) })).toString('base64'));
        }
      }
    }));
    for (const id of alle) bilder.welten.push(...fertig[id].l);
    console.log('Welt: Aufbau in ms, Zeichenaufrufe, Dreiecke\n' + alle.map(id => `${id}: ${fertig[id].ms.toFixed(0)}, ${fertig[id].last}`).join('\n'));
  },
  wechsel: async () => { // Welt über die Knöpfe wechseln, Sterne behalten, Speicher prüfen, Hochhaus umfahren
    const p = await seite({ viewport: { width: 640, height: 480 } });
    await p.evaluate(() => { spiel.sammlung.sterne = 7; }); await p.click('#welt-vor'); await p.waitForTimeout(500);
    const da = await p.evaluate(() => { spiel.bilder(2); return [document.getElementById('welt').textContent, localStorage.getItem('fahr-welt'), spiel.sammlung.sterne].join(); });
    if (da !== 'Stadt,stadt,7') throw new Error('Weltwechsel über Knopf: ' + da);
    await foto(p, 'haus', 'garage-stadt');
    await p.click('#welt-vor'); await p.click('#los');     // sofort losfahren, ohne zu warten
    if (await p.evaluate(() => localStorage.getItem('fahr-welt')) !== 'weltraum') throw new Error('Losfahren übernimmt die gewählte Welt nicht');
    const speicher = () => p.evaluate(() => { spiel.bilder(1); const m = spiel.renderer.info.memory; return [m.geometries, m.textures]; });
    const runde = async () => { for (const id of THEMEN.slice(0, 4).map(t => t.id)) { await p.evaluate(id => spiel.betrete(id), id); await speicher(); } await p.evaluate(() => spiel.betrete('stadt')); return speicher(); };
    const a = await runde(), b = await runde(); console.log('Speicher nach 1 und 2 Runden (Geometrien, Texturen): ' + a + ' | ' + b);
    if (b[0] > a[0] + 5 || b[1] > a[1] + 2) throw new Error('Beim Weltwechsel bleibt Speicher liegen');
    for (const [n, k] of [['risse', 1], ['faellt', 30], ['truemmer', 260]]) {
      await p.evaluate(([n, k]) => {
        const h = spiel.haeuser.liste.filter(h => h.plan.h > 18)[0], q = h.plan, w = q.w + Math.PI, f = spiel.fahrzeug, r = spiel.renderer.render;
        if (n !== 'truemmer') { h.schaden = n === 'risse' ? 2 : 4; h.pause = 0; f.setze(q.x - Math.sin(w) * (q.t / 2 + 12), q.z - Math.cos(w) * (q.t / 2 + 12), w); f.vx = Math.sin(w) * 9; f.vz = Math.cos(w) * 9; spiel.springe(); const vor = h.schaden; spiel.tasten.add('ArrowUp'); spiel.renderer.render = () => {}; for (let i = 0; i < 200 && h.schaden === vor; i++) spiel.bilder(1); spiel.tasten.clear(); }
        spiel.renderer.render = () => {}; spiel.bilder(k); spiel.renderer.render = r; spiel.bilder(1); spiel.ansicht(Math.PI + 0.5, 0.35, 34, true);
      }, [n, k]);
      await foto(p, 'haus', 'hochhaus-' + n);
    }
  },
  abenteuer: async () => { // Tauchen und Achterbahnfahrt, mit den echten Abläufen
    const p = await unterwegs();
    const bis = (bedingung, hoechstens = 5400) => p.evaluate(([b, n]) => {
      const pr = new Function('f', 'return ' + b), r = spiel.renderer.render; spiel.renderer.render = () => {}; let k = 0; for (; k < n && !pr(spiel.fahrzeug); k++) spiel.bilder(1);
      spiel.renderer.render = r; const ok = pr(spiel.fahrzeug); spiel.bilder(1); if (!ok) throw new Error('Nicht erreicht: ' + b); return k / 60;
    }, [bedingung, hoechstens]);
    for (const [welt, id] of [['land', 'flitzer'], ['bonbon', 'bat'], ['pirat', 'monster']]) {
      await p.evaluate(([w, i]) => { spiel.betrete(w); spiel.waehle(i); spiel.fahrzeug.setze(155, -205, -0.785); spiel.springe(); spiel.tasten.add('ArrowUp'); }, [welt, AUTOS.findIndex(a => a.id === id)]);
      await bis('f.tauch'); await bis('f.tauch?.zeit > 0.4'); if (welt === 'land') await foto(p, 'abenteuer', 'tauchen-anfang');
      await bis('f.tauch?.zeit > 3'); await foto(p, 'abenteuer', 'tauchen-' + welt);
      if (welt === 'land') { await p.evaluate(() => spiel.tasten.clear()); await bis('f.tauch?.luft < 3'); await foto(p, 'abenteuer', 'tauchen-knapp'); await bis('!f.tauch'); await foto(p, 'abenteuer', 'tauchen-zurueck'); }
      await p.evaluate(() => spiel.tasten.clear());
    }
    await p.evaluate(async i => { const { TOR } = await import('./js/bahn.js'); spiel.betrete('achterbahn'); spiel.waehle(i); spiel.fahrzeug.setze(TOR.x - 38, TOR.z, TOR.w); spiel.springe(); spiel.bilder(1); }, AUTOS.findIndex(a => a.id === 'renner'));
    await foto(p, 'abenteuer', 'bahn-tor');
    const frei = await p.evaluate(() => { // Abstand der Auf- und Abfahrt zu allen Häusern
      let eng = 99; const b = spiel.bahn; for (let s = 0; s < b.laenge; s++) if (s < b.rauf || s > b.runter) { const { p: [x, y, z] } = b.lage(s); for (const h of spiel.welt.bauten) { const dx = x - h.x, dz = z - h.z, c = Math.cos(h.w), n = Math.sin(h.w), a = Math.max(0, Math.abs(dx * c - dz * n) - h.b / 2, Math.abs(dx * n + dz * c) - h.t / 2); if (a < 2.5) eng = Math.min(eng, y - h.y - h.h - (h.first ?? 0)); } } return eng;
    });
    if (frei < 1) throw new Error(`Achterbahn streift ein Haus: ${frei.toFixed(1)} m`);
    await p.evaluate(() => spiel.tasten.add('ArrowUp')); await bis('f.bahn?.s > 45'); await foto(p, 'abenteuer', 'bahn-auffahrt');
    // Kamera und Auto dürfen nie springen
    const ruck = await p.evaluate(() => { const r = spiel.renderer.render, k = spiel.kamera, a = k.position.clone(), q = k.quaternion.clone(); let weg = 0, dreh = 0; spiel.renderer.render = () => {}; while (spiel.fahrzeug.bahn && !(spiel.fahrzeug.bahn.s > spiel.bahn.laenge - 4)) { a.copy(k.position); q.copy(k.quaternion); spiel.bilder(1); weg = Math.max(weg, a.distanceTo(k.position)); dreh = Math.max(dreh, q.angleTo(k.quaternion)); } spiel.renderer.render = r; return [weg, dreh]; });
    console.log(`Achterbahn: ${frei.toFixed(1)} m über den Dächern, Kamera je Bild höchstens ${ruck[0].toFixed(2)} m und ${(ruck[1] * 57.3).toFixed(1)} Grad`);
    if (ruck[0] > 1.6 || ruck[1] > 0.12) throw new Error('Kamera springt auf der Achterbahn');
    await bis('!f.bahn'); await foto(p, 'abenteuer', 'bahn-landung');
    for (const [n, b] of [['hoch', 'f.y > 34'], ['kopf-1', 'spiel.bahn.lage(f.bahn?.s ?? 0).oben[1] < -0.9'], ['tal', 'f.bahn?.v > 26'], ['ende', 'f.bahn?.s > spiel.bahn.runter + 35']]) {
      if (n === 'hoch') await p.evaluate(async () => { const { TOR } = await import('./js/bahn.js'); spiel.fahrzeug.setze(TOR.x - 20, TOR.z, TOR.w); spiel.springe(); });
      await bis(b); await foto(p, 'abenteuer', 'bahn-' + n);
      if (n === 'kopf-1') { await p.evaluate(() => spiel.ansicht(1.3, 0.1, 20, true)); await foto(p, 'abenteuer', 'bahn-raeder'); }
    }
  },
  baum: async () => { // in mehreren Welten einen echten Baum anfahren
    const p = await unterwegs();
    for (const [welt, i] of [['land', 1], ['pirat', 3], ['bonbon', 9]]) {
      const lauf = n => p.evaluate(([n, i, welt]) => {
        const r = spiel.renderer.render; spiel.renderer.render = () => {};
        if (!n) {
          spiel.betrete(welt); spiel.waehle(i); const alle = [...new Set([...spiel.hindernisse.zellen.values()].flat())], f = spiel.fahrzeug;
          // freistehender Baum mit Platz davor
          const h = alle.find(h => h.baum && h.baum.s > 1.1 && Math.hypot(h.x, h.z) < 330 && !alle.some(o => o !== h && Math.abs(o.x - h.x) < 7 && o.z < h.z + 12 && o.z > h.z - 26)); f.setze(h.x, h.z - 18, 0); f.vz = 12; spiel.springe(); spiel.tasten.add('ArrowUp');
          let k = 0; for (; k < 200 && !h.weg; k++) spiel.bilder(1); if (!h.weg) throw new Error('Baum steht noch: ' + welt);
          spiel.tasten.clear(); spiel.tasten.add('ArrowDown'); spiel.bilder(20);
        } else { spiel.bilder(n); spiel.tasten.clear(); }
        spiel.renderer.render = r; spiel.bilder(1); const b = spiel.baeume.aktiv[0]; if (n) spiel.ansicht(1.2, 0.35, 26, true); return b.kipp;
      }, [n, i, welt]);
      await lauf(0); await foto(p, 'baum', `baum-${welt}-faellt`); const k = await lauf(60); if (k < 1) throw new Error('Baum liegt nicht'); await foto(p, 'baum', `baum-${welt}-liegt`);
    }
  },
  innen: async () => { // Ich-Sicht aus jedem Auto, dazu Looping, Achterbahn, Tauchen
    const p = await unterwegs();
    for (let i = 0; i < AUTOS.length; i++) {
      await p.evaluate(i => { spiel.waehle(i); spiel.sehe(3); spiel.fahrzeug.setze(-60, -14, 1.35); spiel.tasten.add(i % 2 ? 'ArrowLeft' : 'ArrowUp'); spiel.bilder(12); spiel.tasten.clear(); }, i); await foto(p, 'innen', 'innen-' + AUTOS[i].id);
    }
    await p.evaluate(async () => { const { LOOPING: L } = await import('./js/gelaende.js'); const f = spiel.fahrzeug; f.setze(L.x, L.z, L.w); f.looping = { richtung: 1, runde: 1.2, v: 18, daneben: 0 }; spiel.bilder(3); }); await foto(p, 'innen', 'innen-looping');
    await p.evaluate(() => { spiel.fahrzeug.setze(125, -175, -0.785); spiel.bilder(30); }); await foto(p, 'innen', 'innen-tauchen');
    await p.evaluate(() => { spiel.betrete('achterbahn'); spiel.fahrzeug.bahn = { s: 230, v: 18 }; spiel.bilder(20); }); await foto(p, 'innen', 'innen-bahn');
    const h = await seite({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }); await h.tap('#los'); await h.evaluate(() => { spiel.sehe(3); spiel.bilder(5); }); await foto(h, 'innen', 'innen-handy');
  },
  parcours: async () => { // Tunnel, Höhle, Rampe mit Feuerreifen, Kartonwand
    const p = await unterwegs();
    const stelle = (name, welt, auto, x, z, w, n, v = 14, y = 0, sicht = 0) => p.evaluate(([welt, auto, x, z, w, n, v, y, sicht]) => {
      const r = spiel.renderer.render; spiel.renderer.render = () => {}; if (spiel.THEMEN.findIndex(t => t.id === welt) >= 0 && spiel.weltId !== welt) { spiel.betrete(welt); spiel.weltId = welt; }
      spiel.waehle(auto); spiel.sehe(sicht); const f = spiel.fahrzeug; f.setze(x, z, w); f.y += y; f.vx = Math.sin(w) * v; f.vz = Math.cos(w) * v; spiel.springe(); spiel.tasten.add('ArrowUp'); spiel.bilder(n); spiel.tasten.clear(); spiel.renderer.render = r; spiel.bilder(1);
      return { drin: f.drinnen?.g.name ?? null, sterne: spiel.sammlung.sterne, durch: spiel.parcours.durch, kartons: spiel.parcours.waende.filter(w => w.zeit >= 0).length };
    }, [welt, auto, x, z, w, n, v, y, sicht]).then(async r => { await foto(p, 'parcours', name); return r; });
    const [T, H, R, GT, ST, SA] = await p.evaluate(() => {
      const l = n => spiel.gewoelbe.liste.find(g => g.name === n), o = (g, i, k = 0) => { const s = g.st[k], w = Math.atan2(s.dx, s.dz); return [s.x - s.dx * i, s.z - s.dz * i, w]; }, r = spiel.parcours.reifen;
      return [o(l('Waldtunnel'), 26), o(l('Kristallhöhle'), 20), r.map(q => [q.x - Math.sin(q.w) * 48, q.z - Math.cos(q.w) * 48, q.w]), o(l('Gabeltunnel'), 0, 30), o(l('Kristallstollen'), 0, 62), o(l('Abzweig Dorf'), 0, 24)];
    });
    await stelle('tunnel-davor', 'land', 1, ...T, 1);
    const t = await stelle('tunnel-drin', 'land', 1, ...T, 130, 18); if (!t.drin) throw new Error('nicht im Tunnel');
    await stelle('gabelung', 'land', 1, ...GT, 1); await stelle('gabelung-stollen', 'land', 1, ST[0], ST[1], ST[2], 1); await stelle('abzweig-dorf', 'land', 1, ...SA, 1); await stelle('abzweig-zurueck', 'land', 1, ...await p.evaluate(() => { const s = spiel.gewoelbe.liste.find(g => g.name === 'Südtunnel').st[70]; return [s.x, s.z, Math.atan2(-s.dx, -s.dz)]; }), 1);
    await stelle('hoehle-davor', 'land', 8, ...H, 1);
    const h = await stelle('hoehle-drin', 'land', 8, ...H, 130); if (h.drin !== 'Kristallhöhle') throw new Error('nicht in der Höhle');
    await stelle('hoehle-innensicht', 'land', 8, ...H, 100, 14, 0, 3);
    await stelle('reifen-davor', 'land', 6, ...R[1], 66); const s = await stelle('reifen-durch', 'land', 6, ...R[4], 115, 18); if (!s.durch) throw new Error('nicht durch den Reifen');
    const K = await p.evaluate(() => { const w = spiel.parcours.waende.find(w => w.art === 'karton' && w.kartons.length === 12); return [w.x - Math.sin(w.w) * 16, w.z - Math.cos(w.w) * 16, w.w]; });
    await stelle('kartons-davor', 'land', 4, ...K, 1); const k = await stelle('kartons-durch', 'land', 4, ...K, 75); if (!k.kartons) throw new Error('Kartons stehen noch');
    await stelle('auf-dem-huegel', 'land', 2, ...await p.evaluate(() => { const s = spiel.gewoelbe.liste[0].st[4]; return [s.x, s.z, Math.atan2(s.dx, s.dz)]; }), 45, 8, 13);
    const vor = (was, l, quer = 0, dreh = 0) => p.evaluate(([was, l, quer, dreh]) => { const o = new Function('P', 'return ' + was)(spiel.parcours), s = Math.sin(o.w + dreh), c = Math.cos(o.w + dreh); return [o.x - s * l + c * quer, o.z - c * l - s * quer, o.w + dreh]; }, [was, l, quer, dreh]);
    for (const [name, was, l, q, d, n = 1] of [['pfeile-gruen', 'P.felder[3]', 12, 0, 0], ['pfeile-rot', 'P.felder[3]', 12, 0, Math.PI], ['abrissbirne', 'P.pendel[0]', 20, -2, 0], ['drehkreuz', 'P.kreuze[0]', 14, -2, 0], ['trampolin', 'P.trampoline[0]', 12, 0, 0], ['trampolin-flug', 'P.trampoline[0]', 12, 0, 0, 70], ['slalom', "P.waende.find(w => w.art === 'kegel')", 12, 0, 0], ['faesser', "P.waende.find(w => w.art === 'fass')", 14, 0, 0]]) await stelle(name, 'land', 0, ...await vor(was, l, q, d), n);
    // Stafetten: Anfahrt, mittendrin, unter dem Stampfer
    for (const [nr, name] of [[0, 'birnen'], [1, 'stampfer']]) {
      const o = await p.evaluate(nr => { const S = spiel.parcours.stafetten[nr], t = S.tore[0]; return [t.x - Math.sin(t.w) * 30 - Math.cos(t.w) * 2.7, t.z - Math.cos(t.w) * 30 + Math.sin(t.w) * 2.7, t.w]; }, nr);
      await stelle('stafette-' + name, 'land', 6, ...o, 3, 14);
      await p.evaluate(nr => { document.getElementById('meldung').style.visibility = ''; const t = spiel.parcours.stafetten[nr].tore[2], f = spiel.fahrzeug, R = spiel.renderer.render; spiel.renderer.render = () => {}; f.setze(t.x - Math.cos(t.w) * 2, t.z + Math.sin(t.w) * 2, t.w); spiel.springe(); for (let i = 0; i < 500 && !f.wirbel && !f.platt; i++) spiel.bilder(1); if (!f.wirbel && !f.platt) throw new Error('Stafette trifft nicht'); spiel.bilder(12); spiel.renderer.render = R; spiel.bilder(1); }, nr);
      await foto(p, 'parcours', 'stafette-treffer-' + name); await p.evaluate(() => { document.getElementById('meldung').style.visibility = 'hidden'; });
    }
    // Abrissbirne trifft: Bildfolge vom Abflug. Drehkreuz: mitten hindurch
    for (const bilder of [2, 14, 16, 20, 40]) {
      await p.evaluate(([n, los]) => {
        const P = spiel.parcours, b = P.pendel[1], f = spiel.fahrzeug, R = spiel.renderer.render; spiel.renderer.render = () => {};
        if (los) { f.setze(b.x, b.z, b.w); spiel.springe(); for (let i = 0; i < 400 && !f.wirbel; i++) spiel.bilder(1); if (!f.wirbel) throw new Error('Abrissbirne trifft nicht'); }
        spiel.bilder(n - 1); spiel.renderer.render = R; spiel.bilder(1);
      }, [bilder, bilder === 2]); await foto(p, 'parcours', 'abflug-' + bilder);
    }
    if (await p.evaluate(() => !!spiel.fahrzeug.wirbel)) throw new Error('Überschlag endet nicht');
    for (const n of [35, 55, 75]) await stelle('drehkreuz-durch-' + n, 'land', 1, ...await vor('P.kreuze[1]', 22, 0, 0), n, 18);
    for (const w of ['winter', 'wasser', 'bonbon', 'weltraum']) await stelle('tunnel-' + w, w, 1, ...T, 1);
  },
  kette: async () => { // geheime Kettenreaktionen von der Entdeckung bis zum Finale
    const p = await unterwegs(); await p.evaluate(() => { document.getElementById('meldung').style.visibility = ''; });
    const bis = (n, nr) => p.evaluate(([n, nr]) => { const R = spiel.renderer.render, k = spiel.ketten[nr]; spiel.renderer.render = () => {}; for (let i = 0; i < 900 && k.zeit < n; i++) spiel.bilder(1); spiel.renderer.render = R; spiel.bilder(1); }, [n, nr]);
    for (const [nr, auto, welt] of [[0, 1, 'land'], [1, 5, 'land'], [2, 8, 'winter']]) {
      await p.evaluate(([nr, auto, welt]) => { if (welt !== 'land') spiel.betrete(welt); spiel.waehle(auto); const k = spiel.ketten[nr], a = k.w - 0.7, f = spiel.fahrzeug; f.setze(k.x + Math.sin(a) * 24, k.z + Math.cos(a) * 24, a + Math.PI); spiel.springe(); spiel.bilder(1); }, [nr, auto, welt]);
      await foto(p, 'kette', `kette-${nr}-entdeckt`);
      await p.evaluate(nr => { const k = spiel.ketten[nr]; spiel.fahrzeug.setze(k.x, k.z, k.w - 0.7 + Math.PI); }, nr);
      const Z = await p.evaluate(nr => spiel.ketten[nr].zeiten, nr);
      for (const [n, t] of [['domino', Z.domino + 1.6], ['kugel', Z.kugel + 1.9], ['glocke', Z.glocke + 0.1], ['aufzug', Z.finale - 0.3], ['finale', Z.finale + 1], ['danach', Z.ende + 1.5]]) { if (nr && ['kugel', 'glocke'].includes(n)) continue; await bis(t, nr); await foto(p, 'kette', `kette-${nr}-${n}`); }
    }
    // Das Aussehen wird zurückgenommen, wenn die Zeit um ist
    const ok = await p.evaluate(() => { const R = spiel.renderer.render; spiel.renderer.render = () => {}; const an = spiel.verkleidung.art; spiel.fahrzeug.setze(-24, 0, 1.4); spiel.bilder(46 * 60); spiel.renderer.render = R; return an === 'mini' && !spiel.verkleidung.art && spiel.verkleidung.gross > 0.99; }); if (!ok) throw new Error('Schrumpfen endet nicht');
  },
  talente: async () => { // jedes Talent über die Taste E auslösen
    const p = await unterwegs();
    await p.evaluate(() => { document.getElementById('meldung').style.visibility = ''; });
    for (let i = 0; i < AUTOS.length; i++) {
      const t = AUTOS[i].talent, [x, z, w, nach] = { eis: [150, -205, -0.785, 90], riese: [-30, 0, 1.35, 50], geist: [-60, -14, 1.35, 30], donner: [-230, 90, 2.4, 12], klettern: [-20, 490, 0, 100], magnet: [-60, -14, 1.35, 20], sprung: [-60, -14, 1.35, 35], flug: [-60, -14, 1.35, 90], rakete: [-60, -14, 1.35, 50] }[t] ?? [-60, -14, 1.35, 6];
      const r = await p.evaluate(([i, x, z, w]) => { spiel.waehle(i); spiel.fahrzeug.setze(x, z, w); spiel.springe(); const r = spiel.renderer.render; spiel.renderer.render = () => {}; spiel.bilder(2); spiel.tasten.add('ArrowUp'); spiel.bilder(25); spiel.renderer.render = r; }, [i, x, z, w]);
      await p.keyboard.press('KeyE');
      if (!await p.evaluate(() => { spiel.bilder(1); return spiel.fahrzeug.ladung > 0; })) throw new Error('Talent startet nicht: ' + t);
      await p.evaluate(n => { const r = spiel.renderer.render; spiel.renderer.render = () => {}; spiel.tasten.add('ArrowUp'); spiel.bilder(n); spiel.tasten.clear(); spiel.renderer.render = r; spiel.bilder(1); }, nach); await foto(p, 'talente', 'talent-' + t);
    }
    // Nach Riese und Tarnkappe sieht das Auto wieder normal aus
    const ok = await p.evaluate(n => { spiel.waehle(n); spiel.fahrzeug.setze(-60, -14, 1.35); spiel.fahrzeug.nutzeTalent(); const r = spiel.renderer.render; spiel.renderer.render = () => {}; spiel.bilder(5); const an = spiel.kraftbild.getarnt?.liste.size; spiel.bilder(500); spiel.renderer.render = r; return an > 3 && !spiel.kraftbild.getarnt && Math.abs(spiel.kraftbild.gross - 1) < 0.01; }, AUTOS.findIndex(a => a.talent === 'geist'));
    if (!ok) throw new Error('Tarnkappe wird nicht zurückgenommen');
  },
  handy: async () => { // Handy hochkant und quer
    const p = await seite({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true });
    for (const [n, width, height] of [['hoch', 390, 780], ['quer', 780, 360]]) {
      await p.setViewportSize({ width, height }); await p.waitForTimeout(400);
      await p.evaluate(() => spiel.bilder(2)); await foto(p, 'bildschirme', n + '-garage');
      await p.tap('#los'); await p.evaluate(() => { spiel.springe(); spiel.sammlung.sterne = 12; spiel.bilder(2); }); await foto(p, 'bildschirme', n + '-fahrt');
      await p.tap('#talent'); if (!await p.evaluate(() => { spiel.bilder(1); return spiel.fahrzeug.ladung > 0; })) throw new Error('Talent per Touch klappt nicht');
      await p.evaluate(() => { spiel.fahrzeug.kraft = null; spiel.sammlung.sterne = 12; spiel.sammlung.fluegel = 0; spiel.bilder(1); });
      if (await p.evaluate(() => { const r = [...document.querySelectorAll('#talent, #kaufen, #sternzahl, .pedale button, nav button')].map(e => e.getBoundingClientRect()); return r.some((a, i) => r.some((b, k) => k > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)); })) throw new Error('Knöpfe überlappen: ' + n);
      await p.tap('#kaufen'); await p.evaluate(() => spiel.bilder(2));
      if (!await p.evaluate(() => spiel.sammlung.fluegel === 1 && spiel.sammlung.sterne === 2 && document.getElementById('kaufen').hidden)) throw new Error('Flügelkauf per Touch klappt nicht');
      await p.evaluate(() => { spiel.sammlung.fluegel = 0; });
      await p.tap('[data-taste=Escape]');
    }
  },
  schleife: async () => { // echte Spielschleife statt Einzelbilder
    const p = await seite({ viewport: { width: 480, height: 300 } }, '');
    await p.click('#los'); await p.keyboard.down('ArrowUp');
    await p.waitForFunction(() => +document.getElementById('tacho').textContent > 12, null, { timeout: 25000 });
    await p.close();
  },
};
const nur = process.argv.slice(2);
for (const r of await Promise.allSettled(Object.entries(aufgaben).filter(([n]) => !nur.length || nur.includes(n)).map(([, f]) => f()))) if (r.status === 'rejected') fehler.push(r.reason.message);

for (const [name, liste] of Object.entries(bilder)) {
  if (!liste.length) continue;
  const p = await browser.newPage({ viewport: { width: name === 'welten' ? 2170 : 1300, height: 400 } });
  await p.setContent('<body style="margin:0;display:flex;flex-wrap:wrap;gap:4px;align-items:flex-start">' + liste.map(d => `<img style="${name === 'bildschirme' ? 'height:400px' : 'width:430px'}" src="data:image/png;base64,${d}">`).join(''));
  await p.screenshot({ path: path.join(ZIEL, `_${name}.png`), fullPage: true });
}
await browser.close(); server.close();
console.log(`${Object.values(bilder).flat().length} Bilder in tools/shots/, ${((Date.now() - beginn) / 1000).toFixed(0)} s`);
if (fehler.length) { console.error('Fehler:\n' + fehler.join('\n')); process.exitCode = 1; }
