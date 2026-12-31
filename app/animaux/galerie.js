// Un personnage de la galerie, sur son affiche vivante (l'accueil est dans accueil.js, les images à emporter dans images.js, les réglages communs dans tenue.js). L'animal vient du moteur Rust (formes, fourrure, gestes, ombres), détouré sur un paysage en papier découpé (decors.js) ; son nom passe entre les collines, il suit le doigt des yeux.
// Espèces, couleurs et gestes sont demandés au moteur (outils/scene-test/moteur/src/paf/vitrine.rs). Pour s'ouvrir vite : une photo d'abord (img/, refaites par outils/scene-test/galerie/photos.mjs), puis animaux.bin, les animaux sans le terrain , sans raquette ni terrain.
// Sert à la page du site et à celle de l'application. Sans WebGPU, les photos restent, et un bouton mène aux modèles JavaScript (atelier.html).
import { charger } from '../../games/paf/rust/charger.js';
import { NOMS, nom } from './noms.js';
import { monde, feuilles, L, H, SOL } from './decors.js';
import { gestes, reglages as garderobe, tenueDe, garderTenue, habit, nouveau } from './tenue.js';
const borne = (v, a, b) => Math.max(a, Math.min(b, v)), doigt = matchMedia('(pointer: coarse)').matches, calme = matchMedia('(prefers-reduced-motion: reduce)').matches, PENTE = Math.tan(16 * Math.PI / 180), ici = f => new URL(f, import.meta.url).href, E = (b, c, h = '') => { const e = document.createElement(b); if (c) e.className = c; e.innerHTML = h; return e; };
export const lignes = t => { const m = t.split(' '); return m.length < 2 ? [t] : m.length < 3 ? m : [m[0], m.slice(1).join(' ')]; };
export const TOUR = .38, MONTE = .07, CADRE = 2.5, VISE = .98; // la photo « debout » : carré de 2,5 m de côté, visé à 0,98 m. Les mêmes dans photos.mjs

export async function lancer(racine, depart, { versAccueil, versImage } = {}) {
  racine.innerHTML = `<section class="g-scene" tabindex="0" role="group" aria-label="Personnage à faire tourner : glisser, ou flèches au clavier ; toucher pour le faire bouger"><div class="g-monde"></div><div class="g-monde pres"></div><h2 class="g-nom" aria-live="polite"></h2><div class="g-ombre"></div><div class="g-animal"><img alt=""></div><canvas class="g-vole" aria-hidden="true"></canvas><div class="g-monde devant"></div><div class="g-grain"></div>
    <button type="button" class="g-retour"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.500 5l-7 7 7 7"/></svg>La galerie</button><div class="g-dit"><p></p><div class="g-camps"></div></div><div class="g-gestes"></div><div class="g-bande"></div>
    <div class="g-coin"><button type="button" class="g-loupe" aria-label="Voir de près" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500 21 21M10.500 8v5M8 10.500h5"/></svg></button><button type="button" class="g-habiller" aria-label="Changer d'allure" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4c.5 1.700 1.600 2.500 3 2.500S14.500 5.700 15 4l5.500 3-2 4.500-2.500-1V20H8v-9.500l-2.500 1-2-4.500z"/></svg></button><button type="button" class="g-image" aria-label="En faire une image"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.500" width="18" height="15" rx="3"/><circle cx="8.500" cy="9.500" r="1.600"/><path d="M4 17l5-4.500 3.500 3 3.500-4 4.500 5"/></svg></button></div><div class="g-tiroir" hidden></div></section>`;
  const $ = s => racine.querySelector(s), scene = $('.g-scene'), animal = $('.g-animal'), photo = $('.g-animal img'), S = { espece: Object.keys(NOMS)[0], tenue: null }; let mes = null, C = { especes: Object.keys(NOMS), camps: [], gestes: [] }, G = [];
  if (NOMS[depart]) S.espece = depart; S.tenue = tenueDe(S.espece);

  /* ── Le cadre : où tombent les pieds, quelle taille a l'animal ── */
  const cadrer = () => { const l = scene.clientWidth, h = scene.clientHeight, e = Math.max(l / L, h / H), etroit = l < 760, pieds = h - Math.max((H - SOL) * e, etroit ? 172 : 128); return mes = { l, h, e, etroit, pieds, m: Math.min((pieds - h * (etroit ? .27 : h < 480 ? .1 : .215)) / 1.72, l * .96 / 1.65) }; };
  const poserPhoto = () => { const { l, m, pieds } = mes, t = CADRE * m; photo.style.cssText = `width:${t}px;height:${t}px;left:${l / 2 - t / 2}px;top:${pieds - (VISE + CADRE / 2) * m}px`; };
  function poserNom() { const n = $('.g-nom'), { l, h, etroit } = mes; n.style.fontSize = '100px'; let w = 0; for (const s of n.children) { s.style.display = 'inline-block'; w = Math.max(w, s.offsetWidth); s.style.display = ''; } const nb = n.children.length || 1, t = Math.min(100 * l * (etroit ? .92 : .78) / (w || 1), h * (etroit ? nb > 1 ? .15 : .19 : .42)); n.style.fontSize = t + 'px'; n.dataset.y = etroit ? 118 : Math.max(8, h * .19 - t * .42); }
  function tailler() { cadrer(); poserPhoto(); poserNom(); const c = $('.g-vole'), r = Math.min(devicePixelRatio, 2); c.width = mes.l * r; c.height = mes.h * r; c.getContext('2d').setTransform(r, 0, 0, r, 0, 0); }

  /* ── Changer de monde : les feuilles montent une à une, les anciennes s'effacent ── */
  let mondes = [];
  function peindre(premier) {
    const M = monde(S.espece), F = feuilles(S.espece); scene.style.setProperty('--nom', M.nom); scene.style.setProperty('--ciel', M.ciel[1]); scene.classList.toggle('clair', !!M.clair);
    mondes = [['.g-monde:not(.pres, .devant)', F.slice(0, 2)], ['.g-monde.pres', F.slice(2, 5)], ['.g-monde.devant', F.slice(5)]].flatMap(([q, L]) => { for (const v of scene.querySelectorAll(q)) if (!v.classList.contains('part') && v.children.length) { v.classList.add('part'); setTimeout(() => v.remove(), 850); v.insertAdjacentElement('afterend', E('div', v.className.replace(' part', ''))); } const v = [...scene.querySelectorAll(q)].find(e => !e.classList.contains('part')); v.innerHTML = L.map(f => `<div>${f}</div>`).join(''); return [...v.children]; });
    if (premier) scene.style.setProperty('--d', 0); let i = 0; $('.g-nom').innerHTML = (scene.clientWidth < 760 ? lignes(nom(S.espece)) : [nom(S.espece)]).map(m => `<span>${[...m].map(c => c === ' ' ? '&nbsp;' : `<i style="--i:${i++}">${c}</i>`).join('')}</span>`).join(''); $('.g-nom').setAttribute('aria-label', nom(S.espece)); $('.g-dit p').textContent = M.phrase; if (mes) poserNom(); semer();
  }

  /* ── Ce qui vole devant ── */
  let grains = []; const semer = () => { const n = calme ? 0 : mes?.etroit ? 16 : 30; grains = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), z: .4 + Math.random() ** 2 * 1.3, a: Math.random() * 7, v: .5 + Math.random(), c: 1 + (Math.random() * 3 | 0) })); };
  function voler(dt, t) {
    const x = $('.g-vole').getContext('2d'), { l, h } = mes, M = monde(S.espece).vole, q = M[0]; x.clearRect(0, 0, l, h);
    for (const g of grains) { const lu = q === 'luciole', mo = q === 'aigrette'; g.a += dt * g.v * (lu ? .8 : 1.6); g.y += dt * g.v * g.z * (lu ? Math.sin(g.a) * .03 : mo ? -.025 : q === 'flocon' ? .05 : .06); g.x += dt * (Math.sin(g.a * .7) * .035 + (lu ? 0 : .022)) * g.z; if (g.y > 1.06) g.y = -.06; if (g.y < -.06) g.y = 1.06; if (g.x > 1.06) g.x = -.06;
      const X = g.x * l + (vu.a - TOUR) * -70 * g.z, Y = g.y * h, r = 7 * g.z; x.save(); x.translate(X, Y); x.fillStyle = M[g.c]; if (lu) { const k = .45 + .55 * Math.sin(t * 2 * g.v + g.a) ** 2, d = x.createRadialGradient(0, 0, 0, 0, 0, r * 3); d.addColorStop(0, M[g.c]); d.addColorStop(.18, M[g.c] + 'cc'); d.addColorStop(1, M[g.c] + '00'); x.globalAlpha = k; x.fillStyle = d; x.fillRect(-r * 3, -r * 3, r * 6, r * 6); } else if (q === 'flocon') { x.globalAlpha = .9; x.beginPath(); x.arc(0, 0, r * .62, 0, 7); x.fill(); } else if (mo) { x.rotate(Math.sin(g.a) * .5); x.strokeStyle = M[g.c]; x.lineWidth = 1.2; x.globalAlpha = .9; x.beginPath(); for (let i = -3; i < 4; i++) { x.moveTo(0, r); x.lineTo(Math.sin(i * .38) * r * 1.5, -Math.cos(i * .38) * r * 1.1); } x.moveTo(0, r); x.lineTo(0, r * 2.2); x.stroke(); } else { x.rotate(g.a); x.scale(1, .35 + .65 * Math.abs(Math.cos(g.a * 1.3))); const k = q === 'petale' ? .75 : .45; x.beginPath(); x.moveTo(-r * 1.4, 0); x.quadraticCurveTo(0, -r * k * 2, r * 1.4, 0); x.quadraticCurveTo(0, r * k * 2, -r * 1.4, 0); x.fill(); } x.restore(); }
  }

  /* ── Tourner, approcher, faire bouger ── */
  const cible = { a: TOUR, b: MONTE, z: 1, rx: 0, ry: 1.2, px: 0, py: 0 }, vu = { ...cible }, doigts = new Map(); let ecart = 0, parcouru = 0, touche = 0, geste = 0, fin = 0, temps = 0;
  const jouer = (k, duree = 2) => { const i = G.indexOf(k); if (i < 0) return; geste = i; fin = duree === Infinity ? Infinity : temps + duree; for (const b of $('.g-gestes').children) b.setAttribute('aria-pressed', b.dataset.k === k); };
  const loupe = v => { cible.z = borne(v, 1, 3); $('.g-loupe').setAttribute('aria-pressed', cible.z > 1.4); }, surBouton = e => e.target.closest('button, a, .g-gestes, .g-bande, .g-tiroir');
  scene.addEventListener('pointerdown', e => { if (surBouton(e)) return; scene.setPointerCapture(e.pointerId); doigts.set(e.pointerId, [e.clientX, e.clientY]); ecart = parcouru = 0; touche = temps; });
  scene.addEventListener('pointermove', e => { const r = scene.getBoundingClientRect(); cible.px = (e.clientX - r.left) / r.width * 2 - 1; cible.py = (e.clientY - r.top) / r.height * 2 - 1; const p = doigts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; doigts.set(e.pointerId, [e.clientX, e.clientY]); parcouru += Math.abs(dx) + Math.abs(dy); touche = temps; if (doigts.size === 1) { cible.a -= dx * .0095; if (e.pointerType === 'mouse') cible.b = borne(cible.b + dy * .004, 0, .55); } else { const [a, b] = [...doigts.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ecart) loupe(cible.z * l / ecart); ecart = l; } });
  const lacher = e => { const la = doigts.delete(e.pointerId); ecart = 0; if (la && e.type === 'pointerup' && parcouru < 8 && G.length) { const L = gestes(C).map(g => g[0]).filter(g => !['repos', 'depit', 'course', 'dort', 'assis'].includes(g) && G[geste] !== g); jouer(L[Math.random() * L.length | 0]); } }; for (const n of ['pointerup', 'pointercancel']) scene.addEventListener(n, lacher);
  scene.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); loupe(cible.z * Math.exp(-e.deltaY * .01)); }, { passive: false });
  scene.addEventListener('keydown', e => { if (e.target !== scene) return; const k = { ArrowLeft: () => { cible.a -= .25; }, ArrowRight: () => { cible.a += .25; }, '+': () => loupe(cible.z * 1.25), '-': () => loupe(cible.z / 1.25), ' ': () => jouer('joie'), Enter: () => jouer('smash') }[e.key]; if (k) { e.preventDefault(); touche = temps; k(); } }); $('.g-loupe').onclick = () => loupe(cible.z > 1.4 ? 1 : 2.5);

  /* ── Le moteur ── */
  let j = null, toile = null, finesse = 1, lentes = 0;
  const pixels = () => { const { l, h } = mes, r = Math.min(devicePixelRatio, 2, Math.sqrt((doigt ? 1.7e6 : 3.4e6) / (l * h))) * finesse; return [Math.max(1, l * r | 0), Math.max(1, h * r | 0)]; };
  const nouvelle = async f => { const c = E('canvas', 'cache'); [c.width, c.height] = pixels(); const m = await charger(c, f); m.transparente(); animal.append(c); return { j: m, toile: c }; }, prendre = m => { ({ j, toile } = m); toile.width = 0; exposer(); }, exposer = () => { j?.exposer(Math.max(0, C.especes.indexOf(S.espece)), Math.max(0, C.camps.indexOf(S.tenue.camp)), !!S.tenue.visiere); habiller(); }, habiller = () => j?.habiller?.(habit(S.tenue));
  const dessiner = dt => {
    const [w, h] = pixels(); if (toile.width !== w || toile.height !== h) { toile.width = w; toile.height = h; j.tailler(w, h); } const { m, pieds, h: H2 } = mes;
    // de près, on glisse vers le visage, au milieu de l'image
    const k = m * vu.z, u = borne((vu.z - 1) / 1.2, 0, 1), y = (pieds - H2 / 2) / m * (1 - u) + (G[geste] === 'depit' ? .8 : 1.2) * u; vu.sol = H2 / 2 + y * k; j.montrer(dt, geste, vu.a, vu.b, H2 / 2 / (PENTE * k), y, vu.rx, vu.ry, monde(S.espece).lumiere);
  };

  /* ── À chaque image ── */
  let der = 0, visible = true; new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(scene);
  function image(dt) {
    temps += dt; if (fin !== Infinity && temps > fin && geste) jouer('repos', Infinity); const libre = !calme && temps - touche > 5 && !doigts.size; if (libre) cible.a += (TOUR + Math.sin(temps * .45) * .3 - Math.atan2(Math.sin(cible.a - TOUR), Math.cos(cible.a - TOUR)) * 0 - cible.a) * Math.min(1, dt * .8);
    const face = Math.atan2(Math.sin(vu.a), Math.cos(vu.a)); cible.rx = borne(Math.sin(face) * 2.4 + cible.px * 2.2, -3.4, 3.4); cible.ry = 1.25 - cible.py * .9; const k = 1 - Math.exp(-dt * 9); for (const c in cible) vu[c] += (cible[c] - vu[c]) * k;
    const { l, m } = mes, dx = borne(Math.sin(face - TOUR) * -.9 - vu.px * .35, -1.3, 1.3); mondes.forEach((e, i) => { const f = [.006, .013, .024, .036, .05, .09][i]; e.style.transform = `translate3d(${(dx * f * l * .55).toFixed(1)}px,${(-vu.py * f * 120).toFixed(1)}px,0) scale(${(1 + (vu.z - 1) * f * 2.6).toFixed(4)})`; }); const n = $('.g-nom'); n.style.transform = `translate3d(${(dx * l * .012).toFixed(1)}px,${(+n.dataset.y - vu.py * 3).toFixed(1)}px,0)`;
    if (j) { dessiner(dt); const s = j.saut(), o = 1.25 * m * vu.z * (1 - Math.min(.45, s * 1.6)); $('.g-ombre').style.cssText = `transform:translate(${l / 2}px,${vu.sol + 3}px) scale(${o / 200},${o * (.17 + Math.sin(vu.b) * .8) / 200});opacity:${1 - Math.min(.6, s * 2)}`; } else $('.g-ombre').style.cssText = `transform:translate(${l / 2}px,${mes.pieds + 3}px) scale(${1.25 * m / 200},${1.25 * m * .22 / 200})`;
    voler(dt, temps);
  }
  function boucle(t) { requestAnimationFrame(boucle); const brut = (t - der) / 1000 || 0; der = t; if (!visible || window.galerie?.off) return; if (j?.perdue) { const m = j.perdue; console.warn('Galerie : carte graphique perdue', m); toile.remove(); j = null; photo.classList.remove('cache'); } image(Math.min(.05, brut)); if (j && brut < .2 && temps > 3) { lentes = Math.max(0, lentes + (brut > .024 ? 1 : -1)); if (lentes > 80 && finesse > .5) { finesse *= .82; lentes = 0; } } }

  /* ── Boutons ── */
  const presser = (q, f) => { for (const b of $(q).children) if (b.dataset.k) b.setAttribute('aria-pressed', f(b.dataset.k)); };
  const couleur = () => { S.tenue.camp ||= C.camps[monde(S.espece).camp]; };
  function choisir(e) { S.espece = e; S.tenue = tenueDe(e); couleur(); try { localStorage.setItem('recre:galerie', e); } catch { /* stockage indisponible */ } history.replaceState(history.state, '', '#' + e); presser('.g-bande', k => k === e); presser('.g-camps', k => k === S.tenue.camp); if (!$('.g-tiroir').hidden) tiroir(); const b = $(`.g-bande [data-k="${e}"]`), B = $('.g-bande'); B.scrollTo({ left: b.offsetLeft - B.clientWidth / 2 + 27, behavior: 'smooth' }); photo.src = ici(`img/${e}-debout.webp`); loupe(1); cible.a = TOUR; touche = 0; vu.a = TOUR - 1.5; peindre(); exposer(); if (j) jouer('joie', 1.5); animal.classList.remove('entre'); void animal.offsetWidth; animal.classList.add('entre'); }
  const bande = () => { $('.g-bande').replaceChildren(...C.especes.map(e => { const b = E('button', '', `<img src="${ici(`img/${e}-tete.webp`)}" alt="" width="132" height="132">`); b.type = 'button'; b.dataset.k = e; b.style.setProperty('--c', monde(e).ciel[0]); b.setAttribute('aria-label', nom(e)); b.title = nom(e); b.setAttribute('aria-pressed', e === S.espece); b.onclick = () => choisir(e); return b; })); };
  function reglages() {
    G = C.gestes.map(g => g[0]); couleur(); $('.g-gestes').replaceChildren(...gestes(C).filter(g => g[0] !== 'repos').map(([k, t]) => { const b = E('button', '', t); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', false); b.onclick = () => { touche = temps; b.ariaPressed === 'true' ? jouer('repos', Infinity) : jouer(k, { course: 6, depit: 4, service: 5, joie: 3 }[k] || 4); }; return b; }));
    $('.g-camps').replaceChildren(...C.camps.map((c, i) => { const b = E('button'); b.type = 'button'; b.dataset.k = c; b.style.cssText = `background:${c};--c:${c}`; b.setAttribute('aria-label', 'Couleur ' + (i + 1)); b.setAttribute('aria-pressed', c === S.tenue.camp); b.onclick = () => { S.tenue.camp = c; change('base'); }; return b; })); $('.g-habiller').hidden = false;
  }
  /* ── La garde-robe ── */
  const change = quoi => { garderTenue(S.espece, S.tenue); presser('.g-camps', k => k === S.tenue.camp); touche = temps; if (quoi === 'base') exposer(); else habiller(); };
  const tiroir = () => { const t = $('.g-tiroir'), y = t.scrollTop; t.replaceChildren(garderobe(C, S.tenue, change)); t.scrollTop = y; };
  $('.g-habiller').onclick = e => { const t = $('.g-tiroir'); t.hidden = !t.hidden; e.currentTarget.setAttribute('aria-expanded', !t.hidden); scene.classList.toggle('ouvre', !t.hidden); if (!t.hidden) tiroir(); };
  $('.g-image').onclick = () => versImage?.(S.espece, S.tenue); $('.g-retour').onclick = () => versAccueil?.();

  bande(); photo.src = ici(`img/${S.espece}-debout.webp`); peindre(true); tailler(); new ResizeObserver(tailler).observe(scene); document.fonts?.ready.then(tailler); requestAnimationFrame(boucle);
  if (/[?&]test/.test(location.search)) window.galerie = { off: false, S, cible, vu, choisir, jouer, get C() { return C; }, get j() { return j; }, async figer(n = 1) { this.off = true; for (let i = 0; i < n; i++) { image(1 / 60); if (j && i % 2) await j.attendre(); } if (j) await j.attendre(); } };
  await photo.decode().catch(() => { });
  try {
    const seul = await nouvelle('animaux.bin'), m = seul.j; C = JSON.parse(m.catalogue()); nouveau(m, C); if (!C.especes.includes(S.espece)) S.espece = C.especes[0]; if (C.especes.some(e => !NOMS[e])) { bande(); tailler(); } reglages(); prendre(seul); dessiner(0); await m.attendre(); if (m.perdue) throw new Error(m.perdue); photo.classList.add('cache'); toile.classList.remove('cache'); jouer('repos', Infinity); (racine.closest('#galerie') || racine).dataset.moteur = 'rust';
  } catch (e) { console.warn('Galerie : moteur Rust indisponible, photos seules.', e); j = null; (racine.closest('#galerie') || racine).dataset.moteur = 'photos'; $('.g-loupe').remove(); $('.g-habiller').remove(); const a = E('button', '', 'Faire tourner'); a.type = 'button'; a.onclick = () => { location.href = ici('atelier.html'); }; $('.g-gestes').replaceChildren(a); }
  return { choisir, tailler };
}
