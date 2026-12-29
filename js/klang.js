// Alle Geräusche werden im Browser erzeugt, es gibt keine Tondateien.
export class Klang {
  constructor() { this.an = true; this.k = null; }
  /** Erst nach einer Eingabe erlaubt der Browser Ton. */
  start() {
    if (this.k) { this.k.resume().catch(() => {}); return; }
    const K = window.AudioContext ?? window.webkitAudioContext;
    if (!K) return;
    const k = this.k = new K();
    this.aus = k.createGain(); this.aus.gain.value = this.an ? 0.5 : 0; this.aus.connect(k.destination);
    this.filter = k.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 500;
    this.motor = k.createGain(); this.motor.gain.value = 0; this.filter.connect(this.motor).connect(this.aus);
    this.toene = [['sawtooth', 1, 0.5], ['square', 0.5, 0.35], ['sawtooth', 1.51, 0.12]].map(([typ, mal, laut]) => {
      const o = k.createOscillator(), g = k.createGain(); o.type = typ; g.gain.value = laut; o.connect(g).connect(this.filter); o.start(); return { o, mal };
    });
    const puffer = this.puffer = k.createBuffer(1, k.sampleRate, k.sampleRate), d = puffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const r = k.createBufferSource(); r.buffer = puffer; r.loop = true;
    this.reifenFilter = k.createBiquadFilter(); this.reifenFilter.type = 'bandpass'; this.reifenFilter.frequency.value = 900; this.reifenFilter.Q.value = 2;
    this.reifen = k.createGain(); this.reifen.gain.value = 0;
    r.connect(this.reifenFilter).connect(this.reifen).connect(this.aus); r.start();
    k.resume().catch(() => {});
  }
  stumm(aus) { this.an = !aus; if (this.k) this.aus.gain.setTargetAtTime(aus ? 0 : 0.5, this.k.currentTime, 0.05); }
  fahrt(f, gas, tiefe = 1) {
    if (!this.k) return;
    const t = this.k.currentTime, v = f.tempo / f.werte.tempo, gang = Math.min(3, Math.floor(v * 4)), dreh = 0.35 + 0.65 * (v * 4 - gang) * (gang ? 0.75 : 1) + (gang ? 0.16 : 0);
    const hz = (38 + 95 * dreh + (f.amBoden ? 0 : 25)) * tiefe;
    for (const { o, mal } of this.toene) o.frequency.setTargetAtTime(hz * mal, t, 0.06);
    this.filter.frequency.setTargetAtTime((300 + 900 * v + 500 * gas) * (f.tauch ? 0.3 : 1), t, 0.08);
    this.motor.gain.setTargetAtTime(0.1 + 0.1 * gas, t, 0.08);
    const quietscht = f.amBoden && f.rutscht > 3.5 && f.tempo > 5;
    this.reifenFilter.frequency.setTargetAtTime(quietscht && !f.neben ? 1100 : 320, t, 0.05);
    this.reifen.gain.setTargetAtTime(quietscht ? Math.min(0.45, f.rutscht * 0.04) : f.amBoden && f.neben ? 0.25 * v : 0, t, 0.06);
  }
  still() { if (this.k) for (const g of [this.motor, this.reifen]) g.gain.setTargetAtTime(0, this.k.currentTime, 0.1); }
  rumms(wucht, hz = 160) {
    if (!this.k) return;
    const k = this.k, t = k.currentTime, s = k.createBufferSource(), f = k.createBiquadFilter(), g = k.createGain();
    s.buffer = this.puffer; f.type = 'lowpass'; f.frequency.value = hz * 4; g.gain.setValueAtTime(Math.min(0.9, wucht * 0.07), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    s.connect(f).connect(g).connect(this.aus); s.start(t); s.stop(t + 0.32);
  }
  /** Fauchen beim Superboost */
  zisch(dauer) {
    if (!this.k) return;
    const k = this.k, t = k.currentTime, s = k.createBufferSource(), f = k.createBiquadFilter(), g = k.createGain();
    s.buffer = this.puffer; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.8;
    f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.35); f.frequency.exponentialRampToValueAtTime(500, t + dauer);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.6, t + 0.08); g.gain.linearRampToValueAtTime(0, t + dauer);
    s.connect(f).connect(g).connect(this.aus); s.start(t); s.stop(t + dauer);
  }
  donner() {
    this.rumms(12, 60);
    if (this.k) setTimeout(() => this.rumms(8, 40), 180);
  }
  /** Knacksen, wenn eine Wand reißt */
  knacks(wucht) {
    this.rumms(Math.min(12, 5 + wucht * 0.4), 120);
    if (this.k) for (const [t, hz] of [[60, 900], [130, 700], [230, 1100]]) setTimeout(() => this.rumms(3.5, hz), t);
  }
  /** Ein Baum bricht ab */
  brich() { this.rumms(6, 260); if (this.k) for (const [t, hz] of [[50, 1200], [120, 800]]) setTimeout(() => this.rumms(3, hz), t); }
  /** Poltern beim Einsturz */
  poltern() {
    this.rumms(13, 45);
    if (this.k) for (let i = 1; i < 12; i++) setTimeout(() => this.rumms(11 - i * 0.7, 50 + Math.random() * 220), i * 110 + Math.random() * 60);
  }
  /** Katzenhupe */
  miau() {
    if (!this.k) return;
    const k = this.k, t = k.currentTime, o = k.createOscillator(), f = k.createBiquadFilter(), g = k.createGain();
    o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 3;
    o.frequency.setValueAtTime(420, t); o.frequency.linearRampToValueAtTime(760, t + 0.22); o.frequency.linearRampToValueAtTime(330, t + 0.85);
    f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1900, t + 0.28); f.frequency.linearRampToValueAtTime(600, t + 0.85);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.55, t + 0.1); g.gain.setValueAtTime(0.5, t + 0.45); g.gain.linearRampToValueAtTime(0, t + 0.88);
    o.connect(f).connect(g).connect(this.aus); o.start(t); o.stop(t + 0.9);
  }
  ton(noten, dauer, laut = 0.14, typ = 'square') {
    if (!this.k) return;
    const k = this.k; let t = k.currentTime;
    for (const akkord of noten) {
      for (const hz of [akkord].flat()) {
        const o = k.createOscillator(), g = k.createGain(); o.type = typ; o.frequency.value = hz;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + 0.02); g.gain.setValueAtTime(laut, t + dauer * 0.8); g.gain.linearRampToValueAtTime(0, t + dauer);
        o.connect(g).connect(this.aus); o.start(t); o.stop(t + dauer);
      }
      t += dauer;
    }
  }
}
