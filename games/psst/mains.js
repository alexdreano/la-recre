// « Psst » : attraper, poser, tourner, glisser. La souris, le doigt et le clavier font exactement les mêmes gestes, envoyés aux règles.
import { THREE, V, borne, appr, halo, C } from './formes.js';
const plan = new THREE.Plane(V(0, 1, 0), 0), ray = new THREE.Raycaster(), tmp = V(), HAUT = V(0, 1, 0);

export function creerMains({ sc, cadre, tactile, jouer, son, main, secret, touche: signaler }) {
  const { S, cam } = sc; let P = new Map(), vue = null, tenu = null, foyer = null, clavier = false, survol = null, actif = false, t = 0; const pt = { x: 0, y: 0, px: 0, py: 0, la: false }, monde = V();
  const anneau = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color: C('#ffe2a8').multiplyScalar(.9), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); anneau.renderOrder = 5; S.add(anneau);
  const cg = new THREE.RingGeometry(.86, 1, 56).rotateX(-Math.PI / 2), ronds = [0, 1, 2, 3, 4, 5, 6, 7].map(() => { const m = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: C('#ffe2a8').multiplyScalar(1.5), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.renderOrder = 6; S.add(m); return m; });
  const sur = (x, y, h) => { const n = sc.vers(x, y); ray.setFromCamera(n, cam); plan.constant = -h; return ray.ray.intersectPlane(plan, V()) || V(0, h, 0); };
  const centre = p => { p.o.getWorldPosition(tmp); return tmp.clone().add(V(0, p.cy ?? p.r * .6, 0)); };
  const dispo = p => p.o.visible !== false && (!p.si || p.si());
  // ce que vise le pointeur : l'objet sous le doigt, sinon le plus proche à quelques pixels
  function viser(x, y) {
    ray.setFromCamera(sc.vers(x, y), cam); const L = []; for (const p of P.values()) if (dispo(p)) { p.o.traverse(m => { m.userData.prise = p; }); L.push(p.o); } const h = ray.intersectObjects(L, true).find(i => i.object.isMesh && i.object.visible && !i.object.userData.vide); if (h) { let o = h.object, p = null; while (o && !(p = [...P.values()].find(q => q.o === o))) o = o.parent; if (p) return p; }
    let b = null, m = tactile ? 46 : 26; for (const p of P.values()) if (dispo(p)) { const e = sc.ecran(centre(p)), d = Math.hypot(e.x - x, e.y - y); if (d < m) { m = d; b = p; } } return b;
  }
  const cibles = p => Object.entries(vue?.cibles || {}).filter(([k, c]) => !c.pour || c.pour(p.id)).map(([k, c]) => ({ k, p: typeof c.p === 'function' ? c.p() : c.p, r: c.r || .9 }));
  function proche(p) { let b = null, m = 1; for (const c of cibles(p)) { const d3 = Math.hypot(c.p.x - p.o.position.x, c.p.z - p.o.position.z) / c.r, e = sc.ecran(c.p), f = sc.ecran(p.o.position), l = Math.abs(sc.ecran(tmp.copy(c.p).add(V(c.r, 0, 0))).x - e.x), d2 = Math.min(Math.hypot(e.x - f.x, e.y - f.y), Math.hypot(e.x - pt.x, e.y - pt.y) * (clavier ? 9 : 1)) / l, d = Math.min(d3, d2); if (d < m) { m = d; b = c; } } return b; }
  const chez = p => { const l = vue.lieu?.(p.id); return l || p.libre || p.maison; };

  function prendre(p, x, y) { if (tenu) lacher(); tenu = p; p.tient = 0; p.x0 = x; p.y0 = y; p.bouge = false; p.yp = undefined; p.bute = false; p.v = 0; p.dx = 0; p.dz = 0; if (p.mode === 'pose' || p.mode === 'mene') { const q = sur(x, y, p.o.position.y); p.dx = borne(p.o.position.x - q.x, -.5, .5); p.dz = borne(p.o.position.z - q.z, -.5, .5); } if (p.mode === 'tourne') p.a0 = angle(p, x, y); if (p.mode === 'glisse') { p.g0 = sur(x, y, .4); p.n0 = p.lire(); } }
  const angle = (p, x, y) => { const e = sc.ecran(centre(p)); return Math.atan2(y - e.y, x - e.x); };
  function faire(c) { signaler?.(); return jouer(c); }
  function lacher(annule) {
    const p = tenu; if (!p) return; tenu = null; if (p.mode === 'touche' || (!p.bouge && !p.auClavier && p.tape)) { if (!annule && !p.bouge) faire(p.tape || ['touche', p.id]); p.auClavier = false; return; }
    if (p.mode === 'tourne') { if (!p.bouge && !annule && !p.auClavier) faire(['tourne', p.id, 1]); p.auClavier = false; return; } if (p.mode === 'glisse') { p.auClavier = false; p.g = null; son('pose'); return; } if (p.mode === 'mene') { p.auClavier = false; const q = p.o.position; p.libre = V(q.x, 0, q.z); if (vue.surPlaque?.(q)) p.libre = null; son('pose'); return; }
    const etait = p.auClavier; p.auClavier = false; if (!p.bouge && !etait) return; if (annule) { son('pose'); return; } const c = etait ? p.vise : proche(p), av = p.libre;
    if (c && c.k !== 'table') { const e = faire(['pose', p.id, c.k]); if (!e || e.e.startsWith('non')) { p.libre = av; p.refus = .5; if (!e) son('pose'); } else if (e.e !== 'rien') p.libre = vue.garde?.(p.id) ? av : null; return; }
    if (etait) { p.libre = null; faire(['pose', p.id, 'table']); return; } const z = vue.zone || [3.9, -2.9, 3.5], q = V(borne(p.o.position.x, -z[0], z[0]), 0, borne(p.o.position.z, z[1], z[2])); // posé librement : on évite les autres
    for (let k = 0; k < 6; k++) for (const o of [...[...P.values()].filter(o => o !== p && dispo(o) && o.mode === 'pose').map(o => ({ x: o.o.position.x, z: o.o.position.z, r: o.pied || o.r })), ...(vue.obstacles || [])]) { const d = Math.hypot(q.x - o.x, q.z - o.z) || .01, m = (p.pied || p.r) * .9 + o.r * .9; if (d < m) { q.x += (q.x - o.x) / d * (m - d); q.z += (q.z - o.z) / d * (m - d); } } q.x = borne(q.x, -z[0], z[0]); q.z = borne(q.z, z[1], z[2]);
    const e = faire(['pose', p.id, 'table']); if (vue.fixe?.(p.id)) p.libre = null; else p.libre = q; if (!e) son('pose');
  }

  /* ── Pointeur ── */
  const pos = e => { const r = cadre.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; let doigt = null;
  const sens = e => { const [x, y] = pos(e); pt.x = x; pt.y = y; pt.px = x / cadre.clientWidth * 2 - 1; pt.py = 1 - y / cadre.clientHeight * 2; pt.la = true; return [x, y]; };
  cadre.addEventListener('pointerdown', e => { if (!actif || e.target.tagName !== 'CANVAS' || doigt !== null || e.button) return; const [x, y] = sens(e); clavier = false; doigt = e.pointerId; try { cadre.setPointerCapture(doigt); } catch { } if (vue?.saisir?.(x, y)) { return; } const p = viser(x, y); if (p) { prendre(p, x, y); foyer = p; p.presse = 1; son('prend'); signaler?.(); } else { signaler?.(); secret(x, y); } e.preventDefault(); });
  addEventListener('pointermove', e => { if (!actif || (doigt !== null && e.pointerId !== doigt)) return; const [x, y] = sens(e); vue?.bougeSouris?.(e.movementX, e.movementY); if (vue?.trainer && doigt !== null && !tenu) vue.trainer(x, y); if (tenu && !tenu.auClavier) mouvoir(tenu, x, y); else if (doigt === null && e.pointerType === 'mouse') { survol = e.target.tagName === 'CANVAS' ? viser(x, y) : null; cadre.style.cursor = survol ? 'grab' : ''; } });
  const fin = e => { if (e.pointerId !== doigt) return; doigt = null; vue?.relacher?.(); if (tenu && !tenu.auClavier) lacher(e.type === 'pointercancel'); cadre.style.cursor = ''; if (e.pointerType !== 'mouse') pt.la = false; }; addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
  function mouvoir(p, x, y) {
    if (!p.bouge && Math.hypot(x - p.x0, y - p.y0) > (tactile ? 9 : 5)) { p.bouge = true; cadre.style.cursor = 'grabbing'; }
    if (p.mode === 'tourne' && p.bouge) { const pas = p.pas || Math.PI / 4; let a = angle(p, x, y), d = a - p.a0; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; if (p.droit) d = (p.droit === 'y' ? y - (p.yp ?? p.y0) : x - (p.yp ?? p.x0)) / 26 * pas; while (Math.abs(d) > pas) { const s = Math.sign(d); faire(['tourne', p.id, s * (p.sens || 1)]); d -= s * pas; p.a0 = a - d; p.yp = p.droit === 'y' ? y : x; } }
    if (p.mode === 'glisse' && p.bouge) { const q = sur(x, y, .4), n = p.n0 + (p.axe === 'x' ? q.x - p.g0.x : q.z - p.g0.z) / p.unite, [a, b] = p.bornes(); p.g = borne(n, a - .12, b + .12); const r = Math.round(borne(n, a, b)); if (r !== p.lire()) faire(['glisse', p.id, r]); else if ((n < a - .5 || n > b + .5) && !p.bute) { p.bute = true; faire(['glisse', p.id, Math.round(n)]); } if (n > a - .3 && n < b + .3) p.bute = false; }
  }

  /* ── Clavier : les flèches vont d'un objet à l'autre ; Espace touche ou attrape ; les flèches choisissent où poser ── */
  const DIRS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function dans(d, de, L) { let b = null, m = 1e9; for (const q of L) { const x = q.x - de.x, y = q.y - de.y, a = x * d[0] + y * d[1], l = Math.abs(x * d[1]) + Math.abs(y * d[0]); if (a < 4 || l > a * 2.6) continue; const k = a + l * 1.8; if (k < m) { m = k; b = q; } } return b; }
  function touche(code, maj) {
    if (!actif) return false; const d = DIRS[code]; if (vue?.clavier?.(code)) { clavier = true; return true; } if (!d && code !== 'Space' && code !== 'Enter' && code !== 'Tab') return false; clavier = true; signaler?.(); const L = [...P.values()].filter(dispo); if (!L.length) return true; if (!foyer || !dispo(foyer) || !P.has(foyer.id)) { foyer = null; }
    if (tenu?.auClavier) { const p = tenu; if (code === 'Space' || code === 'Enter') { lacher(); return true; } if (!d) return true; if (p.mode === 'mene') { const c = vue.pas?.(p.id, d); if (c !== null && c !== undefined) faire(['mene', p.id, c]); return true; } if (p.mode === 'glisse') { const s = p.axe === 'x' ? d[0] : d[1]; if (s) faire(['glisse', p.id, p.lire() + s]); return true; } if (p.mode === 'tourne') { faire(['tourne', p.id, d[0] || -d[1]]); return true; }
      const C2 = [...cibles(p), { k: 'table', p: p.libre || p.maison, r: 1 }].map(c => ({ ...c, ...sc.ecran(c.p) })), de = p.vise ? sc.ecran(p.vise.p) : sc.ecran(p.o.position), n = dans(d, de, C2.filter(c => c.k !== p.vise?.k)); if (n) { p.vise = n; son('survol'); } return true; }
    if (code === 'Tab') { const T = L.map(p => ({ p, ...sc.ecran(centre(p)) })).sort((a, b) => Math.round((a.y - b.y) / 70) || a.x - b.x), i = T.findIndex(q => q.p === foyer); foyer = T[(i + (maj ? -1 : 1) + T.length) % T.length].p; son('survol'); return true; }
    if (d) { if (!foyer) { foyer = L.map(p => ({ p, ...sc.ecran(centre(p)) })).sort((a, b) => a.x - b.x)[0].p; } else { const n = dans(d, sc.ecran(centre(foyer)), L.filter(p => p !== foyer).map(p => ({ p, ...sc.ecran(centre(p)) }))); if (n) foyer = n.p; } son('survol'); return true; }
    if (!foyer) { foyer = L[0]; return true; } const p = foyer; p.presse = 1; if (p.mode === 'touche') { faire(p.tape || ['touche', p.id]); return true; } if (p.mode === 'tourne') { faire(['tourne', p.id, 1]); return true; } son('prend'); tenu = p; p.auClavier = true; p.bouge = true; p.tient = 0; p.v = 0; p.vise = cibles(p).map(c => ({ ...c, d: c.p.distanceTo(p.o.position) })).sort((a, b) => a.d - b.d)[0] || { k: 'table', p: p.maison }; return true;
  }
  const secondaire = () => { const p = foyer; if (p?.tape && !tenu) { faire(p.tape); return true; } }; // Entrée : toucher un objet qu'on peut aussi attraper

  return {
    noms: { anneau, ronds }, P, get tenu() { return tenu; }, get foyer() { return foyer; }, set foyer(v) { foyer = v; }, get clavier() { return clavier; }, pt, monde, viser, sur, centre, touche, secondaire, chez, cibles, lacher,
    activer(v) { actif = v; if (!v) { if (tenu) { const p = tenu; tenu = null; p.auClavier = false; } doigt = null; survol = null; } },
    vider() { P = new Map(); this.P = P; tenu = foyer = survol = null; vue = null; for (const r of ronds) r.material.opacity = 0; }, monter(v) { vue = v; },
    // o : l'objet ; mode : touche, pose, tourne, glisse ou mene ; r : son rayon ; tape : le geste quand on le touche sans le déplacer
    prise(id, o, q = {}) { const p = { id, o, mode: 'touche', r: .7, haut: .75, presse: 0, saut: 0, refus: 0, maison: o.position.clone(), vit: V(), y: 0, e: 1, e0: o.scale.x, ...q }; if (p.maison0) p.maison = p.maison0; P.set(id, p); return p; },
    saisirDepuis(id, x, y) { const p = P.get(id); if (!p) return; prendre(p, x, y); p.bouge = true; p.dx = p.dz = 0; const q = sur(x, y, .8); p.o.position.copy(q); clavier = false; foyer = p; },
    capturer(i) { doigt = i; try { cadre.setPointerCapture(i); } catch { } },
    conseil: null, // [id, cible] mis en lumière par un indice
    tick(dt) {
      t += dt; const h = tenu || (clavier ? foyer : survol); if (tenu && !tenu.auClavier) monde.copy(tenu.o.position); else if (clavier && foyer) monde.copy(centre(foyer)); else if (pt.la) monde.copy(sur(pt.x, pt.y, .4)); else monde.set(Math.sin(t * .5) * 3, 1, 6);
      for (const p of P.values()) {
        p.presse = Math.max(0, p.presse - dt * 5); p.saut = Math.max(0, p.saut - dt * 2); p.refus = Math.max(0, p.refus - dt * 1.6); const o = p.o;
        if (p.mode === 'pose' || p.mode === 'mene') {
          let bx, by, bz, k = 13; const T = tenu === p; if (T) { p.tient += dt; if (p.auClavier) { const c = p.vise?.p || p.maison; bx = c.x; bz = c.z + (p.mode === 'mene' ? 0 : .15); by = c.y + (p.vise?.k === 'table' ? .4 : p.haut); if (p.mode === 'mene') { const c2 = vue.suit?.(p.id); if (c2) { bx = c2.x; bz = c2.z; by = c2.y; } } k = 9; } else { const q = sur(pt.x, pt.y - (tactile && p.bouge ? 26 : 0), p.haut); bx = p.bouge ? q.x + p.dx : o.position.x; bz = p.bouge ? q.z + p.dz : o.position.z; by = p.bouge ? p.haut : p.haut * .3; const c = p.bouge && p.mode === 'pose' ? proche(p) : null; if (c) { bx += (c.p.x - bx) * .55; bz += (c.p.z - bz) * .55; by = Math.max(by, c.p.y + p.haut * .7); } k = 22; } p.y = Math.max(0, o.position.y); }
          else { const l = chez(p); bx = l.x; bz = l.z; by = l.y || 0; const d = Math.hypot(bx - o.position.x, bz - o.position.z); if (d > .5) by += Math.min(1.1, d * .35); } if (p.fige?.()) continue;
          const f = appr(dt, k), ax = o.position.x; o.position.x += (bx - o.position.x) * f; o.position.z += (bz - o.position.z) * f; o.position.y += (by - o.position.y) * appr(dt, T ? 16 : 14); p.vit.x += ((o.position.x - ax) / Math.max(dt, .001) - p.vit.x) * appr(dt, 12); if (!p.droite) { const pen = borne(-p.vit.x * .05, -.45, .45); o.rotation.z += (pen + (p.refus > 0 ? Math.sin(p.refus * 40) * .16 * p.refus : 0) + (p.rz?.() || 0) - o.rotation.z) * appr(dt, 14); } if (p.saut > 0) o.position.y += Math.sin(p.saut * Math.PI) * .22 * dt * 14;
        }
        if (!p.sansTaille) { const e = 1 + (h === p ? .06 : 0) - p.presse * .1 + (p.saut > 0 ? Math.sin(p.saut * Math.PI) * .13 : 0) + (p.refus > 0 && p.mode !== 'pose' ? Math.sin(p.refus * 40) * .04 : 0); p.e += (e - p.e) * appr(dt, 18); o.scale.setScalar(p.e0 * p.e); }
      }
      // l'auréole de l'objet désigné, et les ronds des endroits où il peut aller
      const q = h || (this.conseil && P.get(this.conseil[0])); if (q && dispo(q)) { const c = centre(q), dir = tmp.copy(c).sub(cam.position).normalize(); anneau.position.copy(c).addScaledVector(dir, q.r * .8); anneau.scale.setScalar(q.r * (4.4 + .25 * Math.sin(t * 5))); } anneau.material.opacity += ((q ? h && !clavier && !tenu ? .5 : .8 : 0) - anneau.material.opacity) * appr(dt, 12);
      const Cb = tenu && tenu.mode === 'pose' && tenu.bouge ? cibles(tenu) : this.conseil?.[1] ? cibles(P.get(this.conseil[0]) || {}).filter(c => c.k === this.conseil[1]) : [], b = tenu && !tenu.auClavier ? proche(tenu) : tenu?.vise; ronds.forEach((r, i) => { const c = Cb[i]; if (c) { r.position.copy(c.p); r.position.y += .07; r.scale.setScalar(c.r * (.8 + .05 * Math.sin(t * 5)) * (b?.k === c.k ? 1.12 : 1)); } r.material.opacity += ((c ? b?.k === c.k ? .95 : .34 : 0) - r.material.opacity) * appr(dt, 14); });
    },
    destroy() { S.remove(anneau, ...ronds); },
  };
}
