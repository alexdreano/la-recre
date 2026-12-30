// Commandes tactiles. Chargé seulement sur téléphone ou tablette : envoie les touches que le jeu écoute déjà.
import { audio } from './son.js';
import { E, touche } from './cadre.js';
import { tesla } from '../../commun/rendu/doigt.js';
import { sticks } from '../../commun/rendu/manette.js';
const racine = document.documentElement, down = c => touche(c), up = c => touche(c, 'keyup');

// suit un doigt, même s'il sort du bouton
export function press(el, on, off, move) {
  const ids = new Set();
  el.addEventListener('pointerdown', e => { e.preventDefault(); if (e.isPrimary) for (const i of [...ids]) end({ pointerId: i }); // doigt perdu (changement d'application)
    try { el.setPointerCapture(e.pointerId); } catch { } ids.add(e.pointerId); el.classList.add('in'); on?.(e); });
  addEventListener('blur', () => { for (const i of [...ids]) end({ pointerId: i }); });
  const end = e => { if (!ids.delete(e.pointerId)) return; if (!ids.size) el.classList.remove('in'); off?.(e); };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, end);
  if (move) el.addEventListener('pointermove', e => ids.has(e.pointerId) && move(e));
  return el;
}
export function button(pad, cls, label, code) { const b = E('t-btn ' + cls, `<span>${label}</span>`); press(b, () => down(code), () => up(code)); pad.append(b); return b; }
// Joystick : la base se place sous le pouce. x et y vont de -1 à 1.
export function stick(pad) {
  const z = E('t-zone', '<div class="t-base"><i></i></div>'), base = z.firstChild, nub = base.firstChild, s = { x: 0, y: 0, on: false }, R = 46; let ox = 0, oy = 0, id = null;
  const place = () => { const r = z.getBoundingClientRect(); base.style.left = ox - r.left + 'px'; base.style.top = oy - r.top + 'px'; };
  const set = (x, y) => { const l = Math.hypot(x, y), k = l > R ? R / l : 1; if (l > R * 1.5) { ox += x * (1 - R * 1.5 / l); oy += y * (1 - R * 1.5 / l); place(); } s.x = x * k / R; s.y = y * k / R; nub.style.transform = `translate(${x * k}px,${y * k}px)`; };
  press(z, e => { if (id !== null) return; id = e.pointerId; s.on = true; ox = e.clientX; oy = e.clientY; base.style.bottom = 'auto'; place(); set(0, 0); }, e => { if (e.pointerId !== id) return; id = null; s.on = false; s.x = s.y = 0; nub.style.transform = ''; base.removeAttribute('style'); }, e => e.pointerId === id && set(e.clientX - ox, e.clientY - oy));
  pad.append(z); sticks.push(s); return s;
}
export function dirs(s, dead = .32) { const l = Math.hypot(s.x, s.y); if (l < dead) return ''; const c = s.x / l, d = s.y / l; return (c < -.383 ? 'L' : c > .383 ? 'R' : '') + (d < -.383 ? 'U' : d > .383 ? 'D' : ''); }
const FL = { L: 'ArrowLeft', R: 'ArrowRight', U: 'ArrowUp', D: 'ArrowDown' };
export function follow(etat, veut) { for (const k of 'LRUD') { const w = veut.includes(k); if (w !== !!etat[k]) { etat[k] = w; (w ? down : up)(FL[k]); } } }

export function preparer(scene) {
  racine.classList.add('touch');
  addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  for (const n of ['gesturestart', 'dblclick', 'contextmenu']) addEventListener(n, e => e.preventDefault());
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { } // iPhone : du son même avec le bouton silencieux
  for (const n of ['touchend', 'click']) addEventListener(n, () => audio.unlock(), true);
  // un téléphone n'envoie pas de « click » pour un deuxième doigt : sans ceci, la pause ne répond pas quand le pouce est sur le joystick
  addEventListener('touchend', e => { for (const t of e.changedTouches) { const b = t.target.closest?.('button, a'); if (!b) continue; e.preventDefault(); // pas de second « click »
    const r = b.getBoundingClientRect(), m = 16; if (t.clientX > r.left - m && t.clientX < r.right + m && t.clientY > r.top - m && t.clientY < r.bottom + m) b.click(); } }, { passive: false });
  // Android : plein écran au premier appui (l'iPhone ne le permet pas aux sites ; l'application des magasins l'est déjà ; dans une Tesla, rien ne permettrait d'en sortir)
  if (!('natif' in racine.dataset) && !tesla) scene.addEventListener('click', () => { if (!document.fullscreenElement && racine.requestFullscreen) racine.requestFullscreen({ navigationUI: 'hide' }).catch(() => { }); });
  const pad = E('t-pad off'); pad.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  document.body.append(pad);

  // les fiches sont réduites juste ce qu'il faut pour tenir dans l'écran
  const fit = c => { let z = 1; const cs = getComputedStyle(pad), W = innerWidth - 2 * Math.max(parseFloat(cs.paddingLeft), parseFloat(cs.paddingRight)) - 12, H = innerHeight - 84; // la place des boutons du haut
     for (let i = 0; i < 8; i++) { c.style.setProperty('--z', z); c.style.scale = z; c.style.width = 'max-content'; c.style.maxWidth = Math.min(W / z, 880) + 'px'; const k = Math.min(H / c.offsetHeight, W / c.offsetWidth) / z; if (k >= .999) break; z *= Math.max(.7, i > 5 ? k : Math.sqrt(k) * .995); } };
  const fitAll = () => scene.querySelectorAll('.carte').forEach(fit);
  const suivi = new ResizeObserver(l => requestAnimationFrame(() => { for (const { target: c } of l) if (c.isConnected && c.offsetHeight * (parseFloat(c.style.scale) || 1) > innerHeight - 82) fit(c); }));
  new MutationObserver(l => { for (const m of l) for (const n of m.addedNodes) if (n.nodeType === 1 && n.classList.contains('carte')) { fit(n); suivi.observe(n); } }).observe(scene, { childList: true, subtree: true });

  return (jeu, monter) => {
    const ui = scene.querySelector('.jeu'), maj = monter({ pad, jeu, press, button, stick, dirs, follow });
    let avant = false; (function boucle() { requestAnimationFrame(boucle); const on = ui.dataset.st === 'play'; pad.classList.toggle('off', !on); if (on || avant) maj?.(on); avant = on; })();
    const flip = matchMedia('(orientation: portrait)'), tourne = () => { if (ui.dataset.st === 'play') jeu.pause(); setTimeout(fitAll, 60); setTimeout(fitAll, 400); };
    flip.addEventListener('change', tourne); addEventListener('resize', () => setTimeout(fitAll, 30)); document.fonts?.addEventListener?.('loadingdone', fitAll); fitAll();
    // un vrai clavier est branché : les boutons se rangent jusqu'au prochain contact
    addEventListener('keydown', e => e.isTrusted && racine.classList.add('t-kbd')); addEventListener('touchstart', () => racine.classList.remove('t-kbd'), true);
  };
}
