// Screenshots und Startprüfung im echten Browser. Aufruf: npm run shots
// Nur einzelne Gruppen: npm run shots -- vergleich garage orte momente handy schleife haus
// Ergebnis in tools/shots/: Einzelbilder und Übersichten (_autos, _orte, _momente, _haus, _bildschirme),
// dazu _vergleich-<foto-ordner>: oben das Foto, darunter das Modell aus gleicher Richtung.
// Bricht mit Fehlercode ab, wenn die Seite JavaScript-Fehler meldet oder das Auto nicht losfährt.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AUTOS } from '../js/autos.js';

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

const fehler = [], bilder = { autos: [], orte: [], momente: [], haus: [], bildschirme: [] };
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
  ['see', 'flitzer', 150, -215, -0.75, 0], ['rampe', 'katze', -38, 137, -0.69, 1.75], ['berge', 'kraxler', -270, 20, 3, 0],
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
  handy: async () => { // Handy hochkant und quer
    const p = await seite({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true });
    for (const [n, width, height] of [['hoch', 390, 780], ['quer', 780, 360]]) {
      await p.setViewportSize({ width, height }); await p.waitForTimeout(400);
      await p.evaluate(() => spiel.bilder(2)); await foto(p, 'bildschirme', n + '-garage');
      await p.tap('#los'); await p.evaluate(() => { spiel.springe(); spiel.sammlung.sterne = 12; spiel.bilder(2); }); await foto(p, 'bildschirme', n + '-fahrt');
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
  const p = await browser.newPage({ viewport: { width: 1300, height: 400 } });
  await p.setContent('<body style="margin:0;display:flex;flex-wrap:wrap;gap:4px;align-items:flex-start">' + liste.map(d => `<img style="${name === 'bildschirme' ? 'height:400px' : 'width:430px'}" src="data:image/png;base64,${d}">`).join(''));
  await p.screenshot({ path: path.join(ZIEL, `_${name}.png`), fullPage: true });
}
await browser.close(); server.close();
console.log(`${Object.values(bilder).flat().length} Bilder in tools/shots/, ${((Date.now() - beginn) / 1000).toFixed(0)} s`);
if (fehler.length) { console.error('Fehler:\n' + fehler.join('\n')); process.exitCode = 1; }
