// Screenshots und Startprüfung im echten Browser. Aufruf: npm run shots
// Ergebnis in tools/shots/: Einzelbilder und Übersichten (_autos, _orte, _bildschirme),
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

const fehler = [], bilder = { autos: [], orte: [], bildschirme: [] };
async function seite(groesse, hash = '#test') {
  const p = await (await browser.newContext(groesse)).newPage();
  p.on('console', m => m.type() === 'error' && fehler.push(m.text()));
  p.on('pageerror', e => fehler.push(e.message));
  await p.goto(url + hash, { waitUntil: 'load' });
  await p.waitForFunction(() => document.body.dataset.zustand === 'garage', null, { timeout: 30000 });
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
const aufgaben = [
  async () => { // Vergleich mit den Fotos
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
  async () => { // Autos in der Garage, danach Orte in der Welt
    const p = await seite({ viewport: { width: 640, height: 480 } });
    for (let i = 0; i < AUTOS.length; i++) for (const [n, k] of [['vorn', 2.45], ['hinten', 4.9]].slice(0, AUTOS[i].foto ? 2 : 1)) {
      await p.evaluate(([i, k]) => { spiel.waehle(i); spiel.kreis(k); spiel.bilder(2); }, [i, k]);
      await foto(p, 'autos', `auto${i}-${n}`);
    }
    await p.setViewportSize({ width: 640, height: 400 }); await p.waitForTimeout(300);
    await p.evaluate(() => { spiel.losfahren(); document.getElementById('meldung').style.visibility = 'hidden'; });
    for (const [n, ...o] of ORTE) {
      await p.evaluate(([i, x, z, w, gas]) => {
        spiel.waehle(i); spiel.fahrzeug.setze(x, z, w); spiel.springe();
        if (gas) { const r = spiel.renderer.render; spiel.renderer.render = () => {}; spiel.tasten.add('ArrowUp'); spiel.bilder(gas * 60); spiel.renderer.render = r; }
        spiel.bilder(2); spiel.tasten.clear();
      }, [AUTOS.findIndex(a => a.id === o[0]), ...o.slice(1)]);
      await foto(p, 'orte', n);
    }
  },
  async () => { // Handy hochkant und quer
    const p = await seite({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true });
    for (const [n, width, height] of [['hoch', 390, 780], ['quer', 780, 360]]) {
      await p.setViewportSize({ width, height }); await p.waitForTimeout(400);
      await p.evaluate(() => spiel.bilder(2)); await foto(p, 'bildschirme', n + '-garage');
      await p.tap('#los'); await p.evaluate(() => { spiel.springe(); spiel.bilder(2); }); await foto(p, 'bildschirme', n + '-fahrt');
      await p.tap('[data-taste=Escape]');
    }
  },
  async () => { // echte Spielschleife statt Einzelbilder
    const p = await seite({ viewport: { width: 480, height: 300 } }, '');
    await p.click('#los'); await p.keyboard.down('ArrowUp');
    await p.waitForFunction(() => +document.getElementById('tacho').textContent > 12, null, { timeout: 25000 });
    await p.close();
  },
];
for (const r of await Promise.allSettled(aufgaben.map(f => f()))) if (r.status === 'rejected') fehler.push(r.reason.message);

for (const [name, liste] of Object.entries(bilder)) {
  const p = await browser.newPage({ viewport: { width: 1300, height: 400 } });
  await p.setContent('<body style="margin:0;display:flex;flex-wrap:wrap;gap:4px;align-items:flex-start">' + liste.map(d => `<img style="${name === 'bildschirme' ? 'height:400px' : 'width:430px'}" src="data:image/png;base64,${d}">`).join(''));
  await p.screenshot({ path: path.join(ZIEL, `_${name}.png`), fullPage: true });
}
await browser.close(); server.close();
console.log(`${Object.values(bilder).flat().length} Bilder in tools/shots/, ${((Date.now() - beginn) / 1000).toFixed(0)} s`);
if (fehler.length) { console.error('Fehler:\n' + fehler.join('\n')); process.exitCode = 1; }
