// Bruits doux et boisés, calculés sur place : chocs du bois, billes, marimba, crayon.
const lire = k => { try { return localStorage.getItem(k); } catch { return null; } };
export function creerSons() {
  let c, sortie, bruit, frot = null, muet = lire('recre:muet') === '1', remis = lire('recre:muet') === '2' ? '2' : '0', dernier = 0, chocs = 0;
  const GAMME = [0, 2, 4, 7, 9]; const note = n => 261.63 * 2 ** ((GAMME[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
  function reveil() {
    if (!c) {
      c = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; sortie = c.createGain(); sortie.gain.value = muet ? 0 : .8; sortie.connect(comp).connect(c.destination);
      bruit = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (c.state !== 'running' && !document.hidden) c.resume().catch(() => { });
  }
  document.addEventListener('visibilitychange', () => { if (c) document.hidden ? c.suspend().catch(() => { }) : c.resume().catch(() => { }); });
  const pret = () => c && c.state === 'running' && !muet;
  function onde(f, t, dur, v, { f2 = f, type = 'sine', att = .003, pan = 0 } = {}) { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur); sort(o.connect(g), pan); o.start(t); o.stop(t + dur + .02); }
  function sort(n, pan) { if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-.7, Math.min(.7, pan)); n.connect(p).connect(sortie); } else n.connect(sortie); }
  function souffle(t, dur, v, f, q = 1, pan = 0, f2 = f) { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = bruit; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2 !== f) b.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); sort(s.connect(b).connect(g), pan); s.start(t, Math.random() * .7, dur + .02); }
  const S = {
    reveil, get muet() { return muet; }, basculer() { muet = !muet; try { localStorage.setItem('recre:muet', muet ? '1' : remis); } catch { } reveil(); sortie.gain.setTargetAtTime(muet ? 0 : .8, c.currentTime, .03); return muet; },
    choc(genre, ton, force, pan = 0) { // force de 0 à 1
      if (!pret()) return; const t = c.currentTime; if (t - dernier > .05) { dernier = t; chocs = 0; } if (++chocs > 4) return; const v = .06 + .3 * force * force, k = 2 ** (ton / 12) * (.96 + Math.random() * .08);
      if (genre === 'verre') { onde(1180 * k, t, .09, v * .5, { pan }); onde(1890 * k, t, .05, v * .2, { pan }); souffle(t, .012, v * .5, 2600, 1, pan); }
      else if (genre === 'mou') { onde(150 * k, t, .1, v, { f2: 90, pan }); }
      else { onde(330 * k, t, .1, v, { f2: 285 * k, pan }); onde(330 * 2.76 * k, t, .045, v * .4, { pan }); souffle(t, .022, v * .8, 1100 * k, .8, pan); onde(120, t, .07, v * .45, { pan }); }
    },
    marimba(n, v = .26, dans = 0, pan = 0) { if (!pret()) return; const t = c.currentTime + dans, f = note(n); onde(f, t, .55, v, { pan }); onde(f * 3.93, t, .11, v * .22, { pan }); souffle(t, .014, v * .3, 1200, 1, pan); },
    glisse(a, b, d = .3, v = .16) { if (pret()) onde(a, c.currentTime, d, v, { f2: b, att: .02 }); },
    vent(d = .35, v = .12) { if (pret()) souffle(c.currentTime, d, v, 380, .9, 0, 1300); },
    pouet() { if (!pret()) return; const t = c.currentTime; for (const [d, f, l] of [[0, 392, .12], [.14, 523, .26]]) { onde(f, t + d, l, .17, { type: 'triangle', att: .015 }); onde(f * 2, t + d, l * .8, .035, { att: .015 }); } },
    frotte(force) { // le crayon qui trace : un seul souffle continu
      if (!pret()) return; if (!frot) { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = bruit; s.loop = true; b.type = 'bandpass'; b.frequency.value = 1500; b.Q.value = .8; g.gain.value = 0; s.connect(b).connect(g).connect(sortie); s.start(); frot = { g, b }; }
      frot.g.gain.setTargetAtTime(Math.min(.09, force * .012), c.currentTime, .03); frot.b.frequency.setTargetAtTime(1100 + Math.min(900, force * 70), c.currentTime, .05);
    },
  };
  return S;
}
