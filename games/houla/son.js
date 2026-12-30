// Tout le son du jeu est synthétisé ici (WebAudio) : aucun fichier audio à charger.
export const lire = k => { try { return localStorage.getItem(k); } catch { return null; } };
export const ecrire = (k, v) => { try { localStorage.setItem(k, v); } catch { } };
// Le son a trois réglages : 0, musique et sons du jeu ; 1, sons du jeu ; 2, rien. « recre:muet » les garde sous ces codes ('1' : tout est coupé, comme le lit le portail).
const CODES = ['0', '2', '1'];
class AudioEngine {
  constructor() { this.ctx = null; this.mode = Math.max(0, CODES.indexOf(lire('recre:muet'))); this.plucks = new Map(); this.busy = false; this.doubt = false; this.checked = 0;
    // Retour dans la page (navigateur quitté, appel, écran verrouillé) : on relance tout de suite, sinon au prochain contact.
    const back = () => { if (document.hidden || !this.ctx) return; this.doubt = true; this.unlock(); };
    document.addEventListener('visibilitychange', () => document.hidden ? this.ctx?.suspend().catch(() => { }) : back()); addEventListener('pageshow', back); addEventListener('focus', back);
  }

  // À appeler dans un événement clavier/souris (règle d'autoplay des navigateurs).
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      const c = this.ctx = new AC({ latencyHint: 'interactive' });
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 5;
      this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.8;
      this.master.connect(comp).connect(c.destination);
      this.porte = this.bus(this.mode ? 0 : 1); this.music = this.bus(0.5, this.porte); this.sfx = this.bus(0.9);
      const n = this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // Petite réverbération générée
      const ir = c.createBuffer(2, c.sampleRate * 1.8, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const a = ir.getChannelData(ch); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / a.length, 2.6); }
      this.verb = c.createConvolver(); this.verb.buffer = ir;
      const wet = c.createGain(); wet.gain.value = 0.35; this.verb.connect(wet).connect(this.master);
      this.salle = this.bus(this.mode ? 0 : 1, this.verb); // l'entrée de la réverbération réservée à la musique, fermée avec elle
      c.onstatechange = () => { if (c === this.ctx && c.state !== 'running' && !document.hidden) { this.doubt = true; c.resume().catch(() => { }); } }; // coupé pendant qu'on joue
    }
    if (this.ctx.state !== 'running' && !document.hidden) this.ctx.resume().catch(() => { }); // « suspended », ou « interrupted » sur iPhone
    if (this.doubt || performance.now() - this.checked > 3000) this.heal();
  }
  // Le son avance-t-il vraiment ? Un navigateur peut l'annoncer actif alors qu'il est figé.
  async alive(ms) {
    const c = this.ctx, t = c.currentTime, end = performance.now() + ms; if (c.state !== 'running') c.resume().catch(() => { });
    while (performance.now() < end) { await new Promise(r => setTimeout(r, 40)); if (c.state === 'running' && c.currentTime > t) return true; } return false;
  }
  // Répare le son : relance, puis arrêt et relance, puis moteur neuf (jamais pendant un mini-jeu, dont les sons sont branchés sur l'ancien).
  heal(force = false) {
    this.force ||= force;
    if (!this.ctx || document.hidden) return Promise.resolve(); if (this.healing) return this.healing;
    return this.healing = (async () => {
      const c = this.ctx; if (await this.alive(700)) { this.doubt = false; return; }
      await Promise.race([c.suspend().then(() => c.resume()).catch(() => { }), new Promise(r => setTimeout(r, 300))]); if (await this.alive(500)) { this.doubt = false; return; }
      if (this.busy || document.hidden || !(this.force || this.doubt)) return;
      this.doubt = false; this.ctx = null; this.plucks.clear(); c.close().catch(() => { }); this.checked = performance.now(); this.unlock(); dispatchEvent(new Event('son-neuf'));
    })().finally(() => { this.healing = null; this.force = false; this.checked = performance.now(); });
  }
  bus(v, dest) { const g = this.ctx.createGain(); g.gain.value = v; g.connect(dest || this.master); return g; }
  get now() { return this.ctx ? this.ctx.currentTime : performance.now() / 1000; }
  get muted() { return this.mode === 2; }
  // n : 0 à 2 ; dit : le joueur vient de choisir, le bouton annonce le réglage
  regler(n, dit = false) {
    this.mode = n; ecrire('recre:muet', CODES[n]);
    if (this.ctx) { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.8, this.now, 0.02); for (const g of [this.porte, this.salle]) g.gain.setTargetAtTime(n ? 0 : 1, this.now, 0.06); }
    dispatchEvent(new CustomEvent('son-regle', { detail: dit }));
  }
  // où envoyer la réverbération d'un son : celle de la musique s'arrête avec elle
  echo(bus, verb) { return verb.connect ? verb : bus === this.music ? this.salle : this.verb; }

  tone({ f = 440, to, type = 'square', dur = 0.1, vol = 0.2, at = 0, t, bus, attack = 0.004, verb = false }) {
    if (!this.ctx) return;
    const c = this.ctx, s = t ?? c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, s);
    if (to) o.frequency.exponentialRampToValueAtTime(Math.max(1, to), s + dur);
    g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(vol, s + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
    o.connect(g).connect(bus || this.sfx); if (verb) g.connect(this.echo(bus, verb));
    o.start(s); o.stop(s + dur + 0.02);
  }
  noise({ dur = 0.1, vol = 0.2, type = 'highpass', f = 2000, to, q = 0.8, at = 0, t, bus, attack = 0.002, verb = false }) {
    if (!this.ctx) return;
    const c = this.ctx, s = t ?? c.currentTime + at, n = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    n.buffer = this.noiseBuf; n.loop = true; fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f, s); if (to) fl.frequency.exponentialRampToValueAtTime(to, s + dur);
    g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(vol, s + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
    n.connect(fl).connect(g).connect(bus || this.sfx); if (verb) g.connect(this.echo(bus, verb));
    n.start(s, Math.random()); n.stop(s + dur + 0.02);
  }
  // Corde pincée (Karplus-Strong), utilisée comme koto.
  pluck(f, { vol = 0.4, t, at = 0, bus, verb = true, dur = 1.4, bright = 0.5 } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, key = Math.round(f * 10) + ':' + bright;
    let b = this.plucks.get(key);
    if (!b) {
      const sr = c.sampleRate, N = Math.max(2, Math.round(sr / f)), len = Math.floor(sr * dur), ring = new Float32Array(N);
      b = c.createBuffer(1, len, sr); const d = b.getChannelData(0);
      let last = 0; for (let i = 0; i < N; i++) { const r = Math.random() * 2 - 1; last = last + (r - last) * bright; ring[i] = last; }
      for (let i = 0; i < len; i++) { const k = i % N, v = ring[k]; d[i] = v * Math.min(1, (len - i) / (sr * .1)); ring[k] = (v + ring[(k + 1) % N]) * 0.4985; }
      this.plucks.set(key, b);
    }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = vol;
    s.connect(g).connect(bus || this.sfx); if (verb) g.connect(this.echo(bus, verb)); s.start(t ?? c.currentTime + at);
  }
  taiko({ vol = 0.8, f = 95, t, at = 0, bus } = {}) {
    if (!this.ctx) return; const s = t ?? this.now + at;
    this.tone({ f: f * 1.7, to: f * 0.55, type: 'sine', dur: 0.5, vol, t: s, bus, verb: true });
    this.noise({ dur: 0.05, vol: vol * 0.35, type: 'lowpass', f: 900, t: s, bus });
  }

  // Bruitages de l'interface
  select() { this.tone({ f: 520, dur: 0.05, vol: 0.09 }); }
  ok() { this.tone({ f: 520, dur: 0.06, vol: 0.1 }); this.tone({ f: 780, dur: 0.1, vol: 0.1, at: 0.06 }); }
  no() { this.tone({ f: 170, dur: 0.12, vol: 0.12, type: 'sawtooth' }); this.tone({ f: 130, dur: 0.18, vol: 0.12, at: 0.1, type: 'sawtooth' }); }
  step() { this.noise({ dur: 0.03, vol: 0.03, type: 'bandpass', f: 700 + Math.random() * 300 }); }
  alert() { this.tone({ f: 900, dur: 0.08, vol: 0.14 }); this.tone({ f: 1350, dur: 0.22, vol: 0.14, at: 0.08 }); }
  badge() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => { this.tone({ f, dur: 0.16, vol: 0.12, at: i * 0.1 }); this.tone({ f: f / 2, dur: 0.16, vol: 0.14, at: i * 0.1, type: 'triangle' }); }); }
}
export const audio = new AudioEngine();
export const midi = n => 440 * Math.pow(2, (n - 69) / 12);

// Séquenceur à anticipation : onStep(numéro, instant audio) pour chaque pas.
export class Sequencer {
  constructor(bpm, div, onStep) { this.bpm = bpm; this.div = div; this.onStep = onStep; this.timer = 0; }
  start() { if (this.timer || !audio.ctx) return; this.n = 0; this.t = audio.now + 0.08; this.timer = setInterval(() => this.tick(), 25); }
  tick() {
    if (audio.ctx.state !== 'running') return;
    if (Math.abs(audio.now - this.t) > 0.5) this.t = audio.now + 0.05;
    while (this.t < audio.now + 0.14) { this.onStep(this.n++, this.t); this.t += 60 / this.bpm / this.div; }
  }
  stop() { clearInterval(this.timer); this.timer = 0; }
}
