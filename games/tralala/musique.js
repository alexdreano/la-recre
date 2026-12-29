// Le son de « Tralala ». Deux bandes enregistrées tournent ensemble (l'accompagnement, et l'éclat qui monte quand on joue bien) ;
// le marimba, lui, est joué en direct : la note part à l'instant même où l'enfant touche la lame. Tout est calé sur l'horloge du son.
import { audio } from './son.js';
import { lame } from './voix.js';
const TOP = .1, DEBUT = .5, NIV = { bande: .8, eclat: .8, voix: .5 }; // TOP et DEBUT : voir orchestre.js

export function creerMusique() {
  const bandes = new Map(), encours = new Map(), lames = new Map(), vives = new Set(); let g = null, src = null, fini = false, dernier = 0;
  const lire = async f => { const r = await fetch(new URL(`musique/${f}.m4a`, import.meta.url)); if (!r.ok) throw new Error(`${f} : ${r.status}`); const a = await r.arrayBuffer(), b = await new Promise((ok, non) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(a, ok, non)); const d = b.getChannelData(0); let o = 0, m = 0; for (let i = 0; i < 13230; i++) { const v = Math.abs(d[i]); if (v > m) { m = v; o = i; } } return { b, deca: m > .3 ? o / b.sampleRate - TOP : 0 }; }; // chaque navigateur décode avec un décalage différent : le « top » le donne
  function charger(id) {
    if (bandes.has(id)) return Promise.resolve(true); if (encours.has(id)) return encours.get(id);
    const p = Promise.all([lire(id), lire(id + '-eclat').catch(() => null)]).then(([base, eclat]) => { if (fini) return false; for (const k of bandes.keys()) if (bandes.size > 1 && k !== src?.id) bandes.delete(k); bandes.set(id, { base, eclat }); return true; }).catch(e => { console.warn(e.message); return false; }).finally(() => encours.delete(id)); encours.set(id, p); return p;
  }
  // le circuit : bandes → filtre (qui s'assourdit un instant quand on rate) → porte de la musique ; marimba → sortie et salle
  function circuit() {
    const c = audio.ctx; if (!c) return null; if (g?.c === c) return g; const f = c.createBiquadFilter(), ir = c.createBuffer(2, c.sampleRate * 1.7, c.sampleRate), rev = c.createConvolver(), re = c.createGain(); f.type = 'lowpass'; f.frequency.value = 16000; f.Q.value = .3; lames.clear(); src = null;
    for (let k = 0; k < 2; k++) { const a = ir.getChannelData(k); let l = 0, e = 0; for (let i = c.sampleRate * .012 | 0; i < a.length; i++) { const u = i / a.length; l += (Math.random() * 2 - 1 - l) * (.42 * (1 - u) ** 2 + .05); a[i] = l * Math.exp(-5.4 * u); e += a[i] * a[i]; } const n = 1 / Math.sqrt(e); for (let i = 0; i < a.length; i++) a[i] *= n; } rev.normalize = false; rev.buffer = ir; re.gain.value = .3;
    const sortie = audio.bus(1), voix = audio.bus(NIV.voix, sortie); f.connect(audio.porte); voix.connect(rev); rev.connect(re).connect(sortie); return g = { c, f, sortie, voix, cotes: [-.32, -.12, .12, .32].map(x => { const p = c.createStereoPanner?.(); if (!p) return voix; p.pan.value = x; p.connect(voix); return p; }) };
  }
  const tampon = (n, doux) => { const k = n + (doux ? 'd' : ''); let b = lames.get(k); if (!b) { const c = audio.ctx, a = lame(n, c.sampleRate, doux); b = c.createBuffer(1, a.length, c.sampleRate); b.getChannelData(0).set(a); lames.set(k, b); } return b; };
  // t : instant (horloge du son) ; coupe : durée avant d'étouffer la lame ; vers : glissement de hauteur
  function note(n, { vol = 1, t = 0, v = 1, doux = false, coupe = 0, vers = 1 } = {}) {
    const q = circuit(); if (!q || fini) return; const s = q.c.createBufferSource(), a = q.c.createGain(), at = Math.max(t, q.c.currentTime); s.buffer = tampon(n, doux); a.gain.setValueAtTime(vol * (1 - .012 * Math.max(0, n - 72)), at); if (coupe) a.gain.setTargetAtTime(0, at + coupe * .3, coupe / 3); if (vers !== 1) s.playbackRate.setTargetAtTime(vers, at + .01, .07); s.connect(a).connect(q.cotes[v]); s.start(at); if (coupe) s.stop(at + coupe * 3); const e = { s, a, at }; vives.add(e); s.onended = () => vives.delete(e); return at;
  }
  const couper = (d = .05) => { const c = audio.ctx; if (src && src.c === c) { for (const s of src.L) { s.g.gain.cancelScheduledValues(c.currentTime); s.g.gain.setTargetAtTime(0, c.currentTime, d); try { s.s.stop(c.currentTime + d * 6); } catch { } } } src = null; for (const e of vives) { e.a.gain.cancelScheduledValues(c.currentTime); e.a.gain.setTargetAtTime(0, c.currentTime, .03); try { e.s.stop(c.currentTime + .2); } catch { } } vives.clear(); };
  return {
    charger, pret: id => bandes.has(id), note, couper,
    chauffer(L) { L = [...new Set(L)]; const pas = () => { if (fini || !audio.ctx || !L.length) return; circuit(); tampon(L.pop()); setTimeout(pas, 8); }; pas(); },
    // la bande du morceau : l'instant `de` du morceau sonnera à l'instant `quand` de l'horloge du son
    lancer(id, de, quand, vol = 1, eclat = 0) {
      const q = circuit(), b = bandes.get(id); couper(.02); if (!q || !b) return; const L = [], c = q.c, d0 = Math.max(de, -DEBUT + .06), t0 = quand - de;
      for (const [k, x, v] of [['base', b.base, NIV.bande * vol], ['eclat', b.eclat, NIV.eclat * eclat]]) { if (!x) continue; const s = c.createBufferSource(), a = c.createGain(); s.buffer = x.b; const at = t0 + d0; a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(v, at + (de > .1 ? .06 : .004)); s.connect(a).connect(q.f); s.start(at, DEBUT + x.deca + d0); L.push({ s, g: a, k }); }
      src = { id, c, t0, L }; dernier = -1;
    },
    // où en est la bande, dans le temps du morceau (null si elle ne joue pas)
    position: () => src && src.c === audio.ctx ? audio.now - src.t0 : null, quand: t => src ? src.t0 + t : audio.now,
    eclat(v) { if (!src || Math.abs(v - dernier) < .03) return; dernier = v; const s = src.L.find(q => q.k === 'eclat'); s?.g.gain.setTargetAtTime(NIV.eclat * v, audio.now, .12); },
    // une note ratée : le marimba manque, l'orchestre s'assourdit un instant et une lame grave fait « bouh »
    rate(basse) { const q = circuit(); if (!q) return; const t = audio.now, p = q.f.frequency; p.cancelScheduledValues(t); p.setTargetAtTime(750, t, .02); p.setTargetAtTime(16000, t + .22, .16); note(basse, { vol: .5, coupe: .3, vers: .93 }); },
    vide(basse) { note(basse, { vol: .22, coupe: .1, doux: true }); }, // frappé à côté : un petit bruit de bois
    compte(L) { L.forEach((t, i) => note(i ? 67 : 72, { vol: .55, t, coupe: .16 })); },
    monte(ac, n = 6, vol = .4, dt = .06) { let k = 60, i = 0; while (i < n && k < 92) { if (ac.sons.includes(k % 12)) note(k, { vol, t: audio.now + i++ * dt, v: i % 4 }); k++; } },
    etoile(ac, i) { note(72 + ((ac.pc - 72 % 12 + 12) % 12) + [0, 7, 12][i], { vol: .6 }); note(60 + ac.pc % 12 + [0, 7, 12][i], { vol: .3 }); },
    fermer() { fini = true; if (audio.ctx) couper(.15); bandes.clear(); },
  };
}
