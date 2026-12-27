// L'orchestre : batterie, basse, accords et guitare solo, synthétisés pas à pas.
import { audio, midi } from './son.js';
const RYTHME = { // grosse caisse, caisse claire, charleston
  doux: [[0], [], [4, 12]], nuage: [[0, 10], [8], [0, 4, 8, 12]], pas: [[0, 8], [], [4, 12]], pop: [[0, 6, 8], [4, 12], [0, 2, 4, 6, 8, 10, 12, 14]], rock: [[0, 6, 8], [4, 12], [0, 2, 4, 6, 8, 10, 12, 14]],
  galop: [[0, 8], [4, 12], [2, 6, 10, 14]], fete: [[0, 4, 8, 12], [4, 12], [2, 6, 10, 14]], fin: [[0], [0], []] };
const SON = { clair: { k: 2.2, lp: 3600, v: .24, a: 'sawtooth', b: 'triangle' }, synthe: { k: 1.6, lp: 4200, v: .2, a: 'square', b: 'sawtooth' }, rock: { k: 6, lp: 4000, v: .19, a: 'sawtooth', b: 'square' }, cloche: { k: 1, lp: 5200, v: .3, a: 'triangle', b: 'sine' } };
export class Groupe {
  constructor(m) {
    const c = this.c = audio.ctx, r = this.r = SON[m.son]; this.m = m; this.out = audio.bus(.85, audio.master); this.vanne = audio.bus(1, this.out); this.N = new Set();
    const ampli = (k, lp, v, dest) => { const i = c.createGain(), w = c.createWaveShaper(), h = c.createBiquadFilter(), f = c.createBiquadFilter(), g = c.createGain(), a = new Float32Array(1024); for (let j = 0; j < 1024; j++) a[j] = Math.tanh((j / 512 - 1) * k); w.curve = a; w.oversample = '2x'; h.type = 'highpass'; h.frequency.value = 110; f.type = 'lowpass'; f.frequency.value = lp; g.gain.value = v; i.connect(w).connect(h).connect(f).connect(g).connect(dest); return [i, g]; };
    let g;[this.solo, g] = ampli(r.k, r.lp, r.v, this.vanne);[this.ryt] = ampli(5, 2400, .1, this.out);
    const d = c.createDelay(1), fb = c.createGain(), w = c.createGain(); d.delayTime.value = m.T[1] * 3; fb.gain.value = .28; w.gain.value = .28; g.connect(d); d.connect(fb).connect(d); d.connect(w).connect(this.vanne); g.connect(audio.verb);
  }
  osc(type, f, t, d, v, dest, det = 0, vib) { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.setTargetAtTime(v * .55, t + .02, .25); g.gain.setValueAtTime(v * .6, Math.max(t + .03, t + d - .05)); g.gain.linearRampToValueAtTime(0, t + d); if (vib) { const l = c.createOscillator(), a = c.createGain(); l.frequency.value = 5.4; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(16, t + Math.min(d, .5)); l.connect(a).connect(o.detune); l.start(t); l.stop(t + d); } o.connect(g).connect(dest); o.start(t); o.stop(t + d + .02); this.N.add(o); o.onended = () => this.N.delete(o); }
  pas(n, t) {
    const { m, out: o } = this, b = m.B[n >> 4]; if (!b) return; const p = n % 16, st = b.s.style, S = m.T[n + 1] - m.T[n], a = b.ch[p < 8 ? 0 : 1], [K, C, H] = RYTHME[st], doux = ['doux', 'nuage', 'pas'].includes(st), fin = st === 'fin';
    if (K.includes(p)) { audio.tone({ f: 145, to: 46, type: 'sine', dur: .22, vol: doux ? .5 : .8, t, bus: o }); if (!doux) audio.noise({ dur: .012, vol: .16, f: 2600, t, bus: o }); }
    if (C.includes(p)) { if (st === 'nuage') audio.noise({ dur: .05, vol: .16, type: 'bandpass', f: 1900, t, bus: o, verb: true }); else { for (const d of [0, .011]) audio.noise({ dur: .14, vol: .24, type: 'bandpass', f: 1700, q: .6, t: t + d, bus: o, verb: true }); audio.tone({ f: 230, to: 150, type: 'triangle', dur: .1, vol: .32, t, bus: o }); } }
    if (H.includes(p)) audio.noise({ dur: st === 'fete' ? .09 : .035, vol: st === 'fete' ? .12 : .07, f: 8200, t, bus: o });
    if (st === 'fete' && p % 2 === 0) audio.noise({ dur: .03, vol: .035, f: 9500, t: t + S, bus: o });
    if (!p && !b.i && !doux) audio.noise({ dur: 1.6, vol: .2, f: 5400, t, bus: o, verb: true }); if (b.fin && !fin && p >= 12 && !doux) audio.tone({ f: 300 - (p - 12) * 42, to: 80, type: 'sine', dur: .16, vol: .45, t, bus: o });
    if (b.fin && b.s.style !== 'fete' && p === 8) audio.noise({ dur: S * 8, vol: .09, type: 'bandpass', f: 700, to: 5200, attack: S * 7, t, bus: o });
    // basse
    const f0 = midi(36 + a.pc), basse = (f, d) => { this.osc('triangle', f, t, d, .34, o); this.osc('sawtooth', f, t, d, .05, o); };
    if (fin) { if (!p) basse(f0, S * 14); } else if (st === 'doux' || st === 'nuage') { if (p === 0 || p === 8) basse(f0, S * 7); } else if (st === 'pas') { if (p % 4 === 0) basse(p % 8 ? f0 * 1.5 : f0, S * 1.6); } else if (st === 'galop') { if (p % 4 === 0) basse(p % 8 ? f0 * 1.5 : f0, S * 2.4); } else if (st === 'fete') { if (p % 2 === 0) basse(p % 4 ? f0 * 2 : f0, S * 1.7); } else if (p % 2 === 0 && p !== 2) basse(p === 14 ? f0 * 1.5 : f0, S * 1.7);
    // accords
    const N = a.tierce ? [0, a.tierce, 7, 12] : [0, 7, 12], ac = i => midi(48 + a.pc + N[i % N.length] + 12 * (i / N.length | 0)), gratte = (v, br = .5) => N.forEach((_, i) => audio.pluck(ac(i), { vol: v, t: t + i * .012, bus: o, bright: br }));
    if (fin) { if (!p) { gratte(.3); this.accord(a, t, S * 14, .2); } } else if (st === 'doux' || st === 'nuage') { if (p % 2 === 0) audio.pluck(ac([0, 2, 1, 3, 2, 4, 3, 2][p / 2]) * (st === 'nuage' ? 2 : 1), { vol: .15, t, bus: o, bright: .35 }); if (p % 8 === 0) for (const i of [0, 1, 2]) audio.tone({ f: ac(i), type: 'sine', dur: S * 9, vol: .045, attack: S * 2, t, bus: o, verb: true }); }
    else if (st === 'pas') { if (p % 4 === 2) audio.pluck(ac(p >> 2), { vol: .16, t, bus: o, bright: .3 }); } else if (st === 'galop') { if (p % 4 === 2) gratte(.17, .7); } else if (st === 'pop') { if ([0, 6, 10, 14].includes(p)) gratte(.16, .6); } else if (st === 'rock') { if ([0, 3, 6, 8, 11, 14].includes(p)) this.accord(a, t, S * 1.4, .24); } else if (p % 4 === 2) { gratte(.13, .7); if (m.son === 'rock') this.accord(a, t, S * 1.6, .2); }
    if (st === 'fete' && p % 2 === 0) audio.tone({ f: ac([0, 1, 2, 3, 4, 3, 2, 1][p / 2]) * 2, type: 'triangle', dur: .12, vol: .035, t, bus: o, verb: true });
    // guitare solo : c'est elle que l'on joue
    for (const q of m.A[n] || []) { const d = Math.max(.12, (m.T[Math.min(m.T.length - 1, n + q.l)] - m.T[n]) * .95), f = midi(q.n), L = this.r; this.osc(L.a, f, t, d, .3, this.solo, -4, q.l >= 6); this.osc(L.b, f, t, d, .16, this.solo, 5, q.l >= 6); audio.pluck(f, { vol: .34, t, bus: this.vanne, bright: .7 }); if (m.son === 'cloche') audio.tone({ f: f * 4, type: 'sine', dur: .5, vol: .05, t, bus: this.vanne, verb: true }); }
  }
  accord(a, t, d, v) { for (const [n, k] of [[0, 1], [7, .8], [12, .6]]) for (const e of [-6, 7]) this.osc('sawtooth', midi(40 + (a.pc + 8) % 12 + n), t, d, v * k, this.ryt, e); }
  jouer(on) { this.vanne.gain.setTargetAtTime(on ? 1 : .05, audio.now, .012); }
  ouvrir() { this.out.gain.cancelScheduledValues(audio.now); this.out.gain.setTargetAtTime(.85, audio.now, .02); }
  couper(f = .05) { const t = audio.now; this.out.gain.cancelScheduledValues(t); this.out.gain.setTargetAtTime(0, t, f); for (const n of this.N) try { n.stop(t + f * 5); } catch { } }
  fermer() { this.couper(.04); setTimeout(() => this.out.disconnect(), 500); }
}
