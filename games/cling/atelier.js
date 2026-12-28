// « Cling » : la construction. Prendre un objet, le glisser, le tourner, le retourner, l'enlever, à la souris, au doigt ou au clavier ; annuler.
import { PIECES, emprise, obstacles, caser, bouts, gene, carre } from './pieces.js';
import { LARG, HAUT, recouvre } from './physique.js';
const { min, max, abs, hypot, round, atan2, PI } = Math, NS = 'http://www.w3.org/2000/svg';
const I = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONES = { g: I('<path d="M5 12a7 7 0 1 1 2.6 5.4M5 12V6.500M5 12h5.500"/>'), d: I('<path d="M19 12a7 7 0 1 0-2.600 5.400M19 12V6.500M19 12h-5.500"/>'), f: I('<path d="M12 4v16M8.500 8 4 12l4.500 4M15.500 8 20 12l-4.500 4"/>'), x: I('<path d="M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7"/>') };
const versPoly = (P, x, y) => { let d = 1e9, dedans = true; const n = P.length; for (let i = 0; i < n; i += 2) { const a = P[i], b = P[i + 1], c = P[(i + 2) % n], e = P[(i + 3) % n], u = c - a, v = e - b, t = max(0, min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v))); if (u * (y - b) - v * (x - a) < 0) dedans = false; d = min(d, hypot(x - a - u * t, y - b - v * t)); } return dedans ? 0 : d; };

/* jeu : { N, poses, libre, actif(), reste(k), change(liste), son, vibre } */
export function creerAtelier(ui, sc, jeu) {
  const zone = ui.querySelector('.c-zone'), svg = ui.querySelector('.c-trait'), poi = ui.querySelector('.c-poignee'), out = ui.querySelector('.c-outils'), tray = ui.querySelector('.c-plateau'), anneau = document.createElementNS(NS, 'circle'), aide = document.createElementNS(NS, 'g'); svg.append(aide, anneau);
  out.innerHTML = [['g', 'Tourner à gauche'], ['d', 'Tourner à droite'], ['f', 'Retourner'], ['x', 'Enlever']].map(([k, n]) => `<button type="button" data-o="${k}" aria-label="${n}">${ICONES[k]}</button>`).join('');
  let sel = null, tir = null, tour = null, hist = [], conseil = null, rep = 0; const photo = () => JSON.stringify({ p: jeu.poses, d: jeu.N.depart, b: jeu.N.but }), noter = () => { hist.push(photo()); if (hist.length > 60) hist.shift(); };
  const echelle = () => { const [a] = sc.versEcran(0, 5), [b] = sc.versEcran(1, 5); return b - a; };
  const choisir = p => { if (sel !== p) { sel = p; if (p) jeu.son.touche(); } montrer(); };

  /* ── Aimantation : une extrémité vient se coller à l'extrémité voisine ── */
  function aimanter(q, sauf) { const B = bouts(q); if (!B.length) return q; let best = max(.26, 11 / echelle()), dx = 0, dy = 0; for (const o of [...jeu.poses, ...(jeu.N.fixes || [])]) if (o !== sauf) for (const [x, y] of bouts(o)) for (const [u, v] of B) { const d = hypot(x - u, y - v); if (d < best) { best = d; dx = x - u; dy = y - v; } } if (dx || dy) return { ...q, x: q.x + dx, y: q.y + dy, colle: 1 }; return { ...q, x: round(q.x * 20) / 20, y: round(q.y * 20) / 20 }; }
  function poser(p, x, y, aim = true, loin = 1.5) { const L = obstacles(jeu.N, jeu.poses, p), v = aim ? aimanter({ ...p, x, y }, p) : { ...p, x, y }; let q = caser(v, L); if (!q && v.colle) q = caser({ ...p, x, y }, L); if (!q || hypot(q.x - x, q.y - y) > loin) return false; const c = v.colle && hypot(q.x - v.x, q.y - v.y) < .08; if (c && !p.colle) jeu.son.clic(); p.colle = c; p.x = q.x; p.y = q.y; return true; }

  /* ── Prendre et glisser ── */
  const pt = e => sc.versMonde(e.clientX, e.clientY);
  function trouver(e) { const m = pt(e), tol = (e.pointerType === 'touch' ? 22 : 8) / echelle(); let b = null, bd = tol; for (const p of jeu.poses) for (const P of emprise(p, 0)) { const d = versPoly(P, m.x, m.y) - (p === sel ? .06 : 0); if (d < bd) { bd = d; b = p; } } return b; }
  const auBac = e => { const r = tray.getBoundingClientRect(); return e.clientX > r.left - 8 && e.clientX < r.right + 8 && e.clientY > r.top - 8 && e.clientY < r.bottom + 8; };
  function debut(e, o) { tir = { id: e.pointerId, x0: e.clientX, y0: e.clientY, touch: e.pointerType === 'touch', bouge: false, dx: 0, dy: 0, ok: true, avant: photo(), ...o }; }
  zone.addEventListener('pointerdown', e => {
    if (!jeu.actif() || tir || tour || e.button > 0) return; e.preventDefault(); const p = trouver(e), m = pt(e); if (p) { choisir(p); debut(e, { p, dx: p.x - m.x, dy: p.y - m.y, x: p.x, y: p.y }); return; }
    if (jeu.libre) for (const k of ['depart', 'but']) { const c = jeu.N[k]; if (abs(m.x - c[0]) < (k === 'but' ? 1.1 : .7) && m.y > c[1] - .5 && m.y < c[1] + 1.7) { debut(e, { fixe: k, dx: c[0] - m.x, dy: c[1] - m.y }); choisir(null); return; } }
    choisir(null); jeu.touche(m, e);
  });
  tray.addEventListener('pointerdown', e => { const b = e.target.closest('[data-k]'); if (!b || !jeu.actif() || tir || tour) return; e.preventDefault(); if (jeu.reste(b.dataset.k) < 1) return jeu.son.non(); debut(e, { k: b.dataset.k, b }); b.classList.add('in'); });
  const bouge = e => {
    if (tour?.id === e.pointerId) { const m = pt(e), a = atan2(m.y - tour.p.y, m.x - tour.p.x) * 180 / PI; tourner(tour.p, a + tour.a0, true); loupe(e, tour.p); return; }
    if (!tir || e.pointerId !== tir.id) return; const d = hypot(e.clientX - tir.x0, e.clientY - tir.y0); if (!tir.bouge) { if (d < (tir.touch ? 9 : 4)) return; tir.bouge = true; if (tir.k) { const p = { k: tir.k, x: 0, y: 0, a: 0, m: 1 }; jeu.poses.push(p); tir.p = p; tir.neuf = true; choisir(p); jeu.son.prend(); } ui.dataset.glisse = '1'; }
    const lift = tir.touch ? min(64, tir.neuf ? 64 : d * .7) : 0, m = sc.versMonde(e.clientX, e.clientY - lift), x = m.x + tir.dx, y = m.y + tir.dy;
    if (tir.fixe) { const N = jeu.N, c = N[tir.fixe], av = [...c], b = tir.fixe === 'but', W = LARG / 2 - (b ? 1.15 : .55); c[0] = round(max(-W, min(W, x)) * 20) / 20; c[1] = round(max(b ? .3 : 2, min(b ? 7.8 : 9.1, y)) * 20) / 20; const l = N.large || .7, ici = b ? carre(c[0], c[1] + .45, 2 * l + .4, 1.1) : carre(c[0], c[1] + .2, 1, 1.3), autre = b ? carre(N.depart[0], N.depart[1] + .2, 1, 1.3) : carre(N.but[0], N.but[1] + .45, 2 * l + .4, 1.1); if ([autre, ...jeu.poses.flatMap(p => emprise(p))].some(o => recouvre(o, ici))) { c[0] = av[0]; c[1] = av[1]; } jeu.change(0, 1); return; }
    const p = tir.p; tir.retour = auBac(e) && !(tir.neuf && tir.touch && e.clientY - lift < tray.getBoundingClientRect().top); tir.ok = !tir.retour && poser(p, x, y); if (!tir.ok) { p.x = x; p.y = y; } ui.dataset.ok = tir.ok ? '1' : '0'; loupe(e, p); jeu.change(tir.neuf && !tir.compte); tir.compte = true; montrer();
  };
  const fin = e => {
    if (tour?.id === e.pointerId) { tour = null; sc.loupe = null; delete ui.dataset.glisse; jeu.change(); return; } if (!tir || e.pointerId !== tir.id) return; const t = tir; tir = null; sc.loupe = null; delete ui.dataset.glisse; delete ui.dataset.ok; t.b?.classList.remove('in');
    if (!t.bouge) { if (t.k && e.type === 'pointerup') ajouter(t.k); else if (t.fixe && e.type === 'pointerup') jeu.touche(pt(e), e); return; } if (t.fixe) { hist.push(t.avant); jeu.change(); return; }
    if (t.ok && e.type === 'pointerup') { hist.push(t.avant); jeu.son.pose(t.p.k); jeu.pose?.(t.p); } else if (t.neuf || t.retour) { jeu.poses.splice(jeu.poses.indexOf(t.p), 1); if (!t.neuf) hist.push(t.avant); sel = null; jeu.son.range(); } else { t.p.x = t.x; t.p.y = t.y; jeu.son.non(); } jeu.change(1); montrer();
  };
  addEventListener('pointermove', bouge); addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
  const loupe = (e, p) => { if (e.pointerType !== 'touch') return; const r = min(78, innerWidth * .19), g = e.clientX > innerWidth / 2; sc.loupe = { x: p.x, y: p.y, t: 3.7, e: r, X: g ? r + 14 : innerWidth - r - 14, Y: innerHeight > innerWidth ? 66 + r : r + 62 }; };

  /* ── Tourner, retourner, enlever ── */
  function tourner(p, a, doux) { if (PIECES[p.k].droit) return; a = ((a + 180) % 360 + 360) % 360 - 180; if (doux) { const q = round(a / 15) * 15; a = abs(a - q) < 2.2 ? q : round(a); if (a === p.a) return; if (a === q) jeu.son.clic(); } const v = p.a, x = p.x, y = p.y; p.a = a; if (!poser(p, x, y, false, .7)) { p.a = v; p.x = x; p.y = y; return; } jeu.change(); montrer(); }
  function retourner(p) { if (!PIECES[p.k].flip) return; noter(); p.m = -(p.m || 1); p.a = -p.a || 0; if (!poser(p, p.x, p.y, false, 1.2)) { p.m = -p.m; p.a = -p.a || 0; hist.pop(); jeu.son.non(); } else jeu.son.clic(); jeu.refaire(p); jeu.change(); montrer(); }
  function enlever(p) { noter(); jeu.poses.splice(jeu.poses.indexOf(p), 1); sel = null; jeu.son.range(); jeu.change(1); montrer(); }
  function ajouter(k) { if (jeu.reste(k) < 1) return jeu.son.non(); const p = { k, x: 0, y: 5, a: 0, m: 1 }; let ok = false; for (let i = 0; i < 90 && !ok; i++) { const a = i * 2.4, r = .42 * Math.sqrt(i); ok = poser(p, Math.cos(a) * r * 1.1, 5.4 + Math.sin(a) * r, false, .6); } if (!ok) return jeu.son.non(); noter(); jeu.poses.push(p); jeu.son.pose(k); jeu.change(1); choisir(p); }
  poi.addEventListener('pointerdown', e => { if (!sel || !jeu.actif() || tir) return; e.preventDefault(); e.stopPropagation(); noter(); const m = pt(e); tour = { id: e.pointerId, p: sel, a0: sel.a - atan2(m.y - sel.y, m.x - sel.x) * 180 / PI }; ui.dataset.glisse = '1'; });
  const outil = k => { if (!sel) return; if (k === 'f') retourner(sel); else if (k === 'x') enlever(sel); else { tourner(sel, sel.a + (k === 'g' ? 1 : -1)); } };
  out.addEventListener('pointerdown', e => { const b = e.target.closest('[data-o]'); if (!b || !sel || !jeu.actif()) return; e.preventDefault(); const k = b.dataset.o; b.classList.add('in'); if (k === 'g' || k === 'd') { noter(); tourner(sel, sel.a + (k === 'g' ? 3 : -3)); let n = 0; clearInterval(rep); rep = setInterval(() => { if (++n > 6) outil(k); }, 45); } else outil(k); });
  const stop = () => { clearInterval(rep); rep = 0; out.querySelectorAll('.in').forEach(b => b.classList.remove('in')); }; addEventListener('pointerup', stop); addEventListener('pointercancel', stop); addEventListener('blur', stop);
  let tw = 0; zone.addEventListener('wheel', e => { if (!jeu.actif()) return; e.preventDefault(); const p = tir?.p || sel || trouver(e); if (!p) return; if (performance.now() - tw > 500) noter(); tw = performance.now(); if (p !== sel) choisir(p); tourner(p, round(p.a) - Math.sign(e.deltaY || e.deltaX) * (e.shiftKey ? 1 : 3)); }, { passive: false });
  zone.addEventListener('dblclick', e => { const p = jeu.actif() && trouver(e); if (p) retourner(p); });
  zone.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' && !tir) zone.style.cursor = jeu.actif() && trouver(e) ? 'grab' : ''; });

  /* ── Poignées autour de l'objet choisi, dessin du coup de pouce ── */
  function montrer() {
    const on = !!sel && jeu.actif() && !tir?.bouge; ui.dataset.sel = on ? '1' : ''; anneau.style.display = on || tir?.p ? '' : 'none'; if (sel) { const [X, Y] = sc.versEcran(sel.x, sel.y), e = echelle(), P = PIECES[sel.k]; let r = .6; for (const q of emprise({ ...sel, x: 0, y: 0 }, 0)) for (let i = 0; i < q.length; i += 2) r = max(r, hypot(q[i], q[i + 1])); r = max(46, (r + .3) * e); anneau.setAttribute('cx', X); anneau.setAttribute('cy', Y); anneau.setAttribute('r', r);
      const W = innerWidth, H = innerHeight, bord = 26; let a = -(sel.a || 0) * PI / 180; if (!tour) { const f = a => { const x = X + Math.cos(a) * r, y = Y + Math.sin(a) * r; return x > bord && x < W - bord && y > bord + 50 && y < H - bord; }; montrer.d = 0; for (const d of [0, PI, -PI / 2, PI / 2]) if (f(a + d)) { montrer.d = d; break; } } a += montrer.d || 0; poi.style.transform = `translate(${X + Math.cos(a) * r}px,${Y + Math.sin(a) * r}px)`; poi.style.display = on && !P.droit ? '' : 'none';
      const n = 4 - (P.droit ? 2 : 0) - (P.flip ? 0 : 1), w = n * 50 + 6, by = Y + r + 14 + 50 < H - (H > W ? tray.offsetHeight + 80 : 6) ? Y + r + 14 : Y - r - 64; out.style.transform = `translate(${max(8, min(W - w - 8, X - w / 2))}px,${max(58, by)}px)`; out.querySelector('[data-o=g]').hidden = out.querySelector('[data-o=d]').hidden = !!P.droit; out.querySelector('[data-o=f]').hidden = !P.flip; }
    aide.innerHTML = conseil ? emprise(conseil, 0).map(q => { let s = ''; for (let i = 0; i < q.length; i += 2) s += sc.versEcran(q[i], q[i + 1]).map(v => v.toFixed(1)).join() + ' '; return `<polygon points="${s}"/>`; }).join('') : '';
  }

  /* ── Clavier ── */
  const F = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }; let tk = 0;
  function clavier(e) {
    const c = e.code, d = F[c], mod = e.ctrlKey || e.metaKey; if (mod) { if (c === 'KeyZ' || e.key === 'z') { e.preventDefault(); annuler(); return true; } return false; }
    if (c === 'Tab') { e.preventDefault(); const L = jeu.poses; if (L.length) choisir(L[(L.indexOf(sel) + (e.shiftKey ? L.length - (sel ? 1 : 0) : 1)) % L.length]); return true; }
    if (/^(Digit|Numpad)[1-9]$/.test(c) && !e.repeat) { const b = tray.querySelectorAll('[data-k]')[+c.at(-1) - 1]; if (b) ajouter(b.dataset.k); return true; } if (d && !sel && jeu.poses.length) { e.preventDefault(); choisir(jeu.poses[0]); return true; } if (!sel) return false;
    const prep = () => { if (performance.now() - tk > 500) noter(); tk = performance.now(); };
    if (d) { e.preventDefault(); prep(); if (e.shiftKey) tourner(sel, round(sel.a) - (d[0] - d[1]) * 2); else { const p = sel, x = p.x, y = p.y, pas = e.altKey ? .02 : .1; for (let k = 1; k < 40; k++) { p.x = x; p.y = y; if (poser(p, x + d[0] * pas * k, y + d[1] * pas * k, false, .5) && (p.x - x) * d[0] + (p.y - y) * d[1] > pas * .4) break; p.x = x; p.y = y; } jeu.change(); montrer(); } return true; }
    if (c === 'KeyQ' || c === 'KeyE') { prep(); tourner(sel, round(sel.a) + (c === 'KeyQ' ? 2 : -2)); return true; } if (e.repeat) return false; if (c === 'KeyF') { retourner(sel); return true; } if (c === 'Delete' || c === 'Backspace') { e.preventDefault(); enlever(sel); return true; } if (c === 'Escape') { choisir(null); return true; } return false;
  }
  function annuler() { const h = hist.pop(); if (!h) return jeu.son.non(); const o = JSON.parse(h); jeu.poses.splice(0, jeu.poses.length, ...o.p); if (jeu.libre) { jeu.N.depart = o.d; jeu.N.but = o.b; } sel = null; jeu.son.range(); jeu.change(1, 1); montrer(); }
  return { clavier, annuler, montrer, choisir, noter, ajouter, get sel() { return sel; }, get peut() { return hist.length > 0; }, raz() { hist = []; sel = null; tir = tour = null; conseil = null; sc.loupe = null; montrer(); }, set conseil(p) { conseil = p; montrer(); }, get conseil() { return conseil; }, gene, HAUT, destroy() { removeEventListener('pointermove', bouge); removeEventListener('pointerup', fin); removeEventListener('pointercancel', fin); stop(); } };
}
