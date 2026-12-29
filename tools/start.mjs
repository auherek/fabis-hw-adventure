// Kleiner Webserver für das Spiel, nur von diesem Rechner aus erreichbar. Aufruf: npm start
// Öffnet auf dem Mac gleich den Browser. Ist Port 8000 belegt, nimmt er den nächsten freien.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  let datei;
  try { datei = path.join(WURZEL, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); } catch { res.writeHead(400).end(); return; }
  if (!datei.startsWith(WURZEL + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(datei, (e, d) => {
    res.writeHead(e ? 404 : 200, { 'content-type': TYPEN[path.extname(datei)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(e ? 'Nicht gefunden' : d);
  });
});
let port = 8000;
server.on('error', e => {
  if (e.code === 'EADDRINUSE' && port < 8020) server.listen(++port, '127.0.0.1');
  else { console.error('Der Server konnte nicht starten:', e.message); process.exit(1); }
});
server.on('listening', () => {
  const url = `http://127.0.0.1:${port}/`;
  console.log(`Das Spiel läuft: ${url}\nZum Beenden dieses Fenster schließen oder Strg+C drücken.`);
  if (process.platform === 'darwin') spawn('open', [url], { stdio: 'ignore' }).on('error', () => {});
});
server.listen(port, '127.0.0.1');
