// « Dodo » : coucher un bébé animal, du bain à la berceuse.
// Soirée, bébés, gestes et image viennent de rust/ (source : outils/scene-test/dodo). Ici : fiches, bulles, étagère, album, touches et sons.
import { E, bouton } from './cadre.js';
import { lire, ecrire } from './son.js';
import { creerMusique } from './musique.js';
import { bruits } from './bruits.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';

const svg = (d, b = '0 0 48 48') => `<svg viewBox="${b}" aria-hidden="true">${d}</svg>`;
const DESSINS = {
  bisou: svg('<path d="M24 41C8 29 5 21 7 14c3-8 13-8 17 0 4-8 14-8 17 0 2 7-1 15-17 27z" fill="#ff6f8f"/><path d="M13 15c1-3 4-4 6-3" stroke="#ffd0da" stroke-width="3" stroke-linecap="round" fill="none"/>'),
  boutons: svg('<circle cx="24" cy="24" r="17" fill="#ffcf6a"/><circle cx="24" cy="24" r="12.500" fill="#ffe3a0"/><g fill="#b8743a"><circle cx="19.500" cy="19.500" r="2.500"/><circle cx="28.500" cy="19.500" r="2.500"/><circle cx="19.500" cy="28.500" r="2.500"/><circle cx="28.500" cy="28.500" r="2.500"/></g>'),
  couette: svg('<path d="M5 25c5-6 33-6 38 0l2 16H3z" fill="#7a8cf0"/><path d="M5 25c5-6 33-6 38 0l.6 5c-9-5-30-5-39.200 0z" fill="#fff2dc"/><g fill="#ffd86a"><circle cx="15" cy="35" r="2.300"/><circle cx="25" cy="33" r="2.300"/><circle cx="35" cy="36" r="2.300"/></g><path d="M24 17V5m-6 5 6-6 6 6" stroke="#ff8f5a" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'),
  lampes: svg('<path d="M24 4c8 0 14 6 14 13 0 6-5 9-6 14H16c-1-5-6-8-6-14C10 10 16 4 24 4z" fill="#ffd45a"/><path d="M17 34h14v4c0 3-3 6-7 6s-7-3-7-6z" fill="#8a7fb8"/><path d="M7 7l34 34" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M7 7l34 34" stroke="#ff6a5a" stroke-width="4.500" stroke-linecap="round"/>'),
  berce: svg('<path d="M6 17h36l-4 16H10z" fill="#ffb45a"/><path d="M4 36c8 8 32 8 40 0" stroke="#b8703a" stroke-width="4.500" stroke-linecap="round" fill="none"/><circle cx="16" cy="14" r="7" fill="#ffe0c0"/><path d="M29 8h8m-4-4 4 4-4 4M19 3h-8" stroke="#7a6af0" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'),
  caresse: svg('<path d="M13 27V14a3.300 3.300 0 0 1 6.600 0v9-14a3.300 3.300 0 0 1 6.600 0v13-11a3.300 3.300 0 0 1 6.600 0v13-7a3.200 3.200 0 0 1 6.400 0v13c0 9-5 14-13 14-7 0-10-3-14-10l-5-9c-1.500-3 2.500-6 5-3z" fill="#ffd9b8" stroke="#c8804f" stroke-width="2.200" stroke-linejoin="round"/>'),
  lune: svg('<path d="M31 6a19 19 0 1 0 11 28A16 16 0 0 1 31 6z" fill="currentColor"/>'),
};
const MAIN = DESSINS.caresse, NUITS = ['Nuit de lune', 'Nuit de pluie', 'Nuit de neige', 'Nuit de lucioles'], DENSITE = [2, 1.6];
const NOMS = { eponge: 'Éponge', douche: 'Douche', seche: 'Séchoir', serviette: 'Serviette', biberon: 'Biberon', puree: 'Purée', brosse: 'Brosse', dents: 'Brosse à dents', pansement: 'Pansement', verre: "Verre d'eau", torche: 'Lampe de poche', pyjama: 'Pyjama', ombre: 'Marionnette', trompette: 'Trompette', cactus: 'Cactus', casserole: 'Casserole' };
const rnd = (a, b) => a + (b - a) * Math.random(), borne = (v, a, b) => Math.max(a, Math.min(b, v));
// dans l'ordre du moteur : nom et couleur dans l'album
const BEBES = { ours: ['Boubou', '#c07a42'], elephant: ['Trombine', '#8fa6d6'], herisson: ['Pique', '#e8c39a'], poulpe: ['Glouglou', '#ff7d8e'], girafe: ['Grandcou', '#ffc85e'], chauve: ['Zigzag', '#7a55a8'], dragon: ['Flammèche', '#4cbf96'], lapin: ['Zébulon', '#d9c3b8'], agneau: ['Frisette', '#fff3e2'], tigre: ['Grognon', '#ff9838'] }, ORDRE = Object.keys(BEBES), nomDe = k => BEBES[k][0];
const OBJETS = ['eponge', 'douche', 'seche', 'serviette', 'biberon', 'puree', 'brosse', 'dents', 'pansement', 'verre', 'torche', 'trompette', 'cactus', 'casserole'], im = id => new URL(`img/${id.replace(':', '-')}.webp`, import.meta.url).href;
export const preparer = async (root, tactile) => { const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: DENSITE[+tactile] }); return (r, o) => start(r, o, s); };

function start(root, { garder, tactile, done }, { moteur, toile }) {
  const ui = E('jeu dodo', `<div class="d-bulles"></div><div class="d-taches"></div><div class="d-haut capsule"><span class="d-lune">${DESSINS.lune}<i>${DESSINS.lune}</i></span><b></b></div><div class="d-plateau"></div><div class="d-viseur"></div><div class="d-main">${MAIN}</div><div class="d-titre"></div><div class="panneau"></div><div class="iris d-iris"></div>`); root.append(ui); if (tactile) ui.classList.add('au-doigt');
  const $ = s => ui.querySelector(s), panel = $('.panneau'), plateau = $('.d-plateau'), iris = $('.d-iris'), Qs = new URLSearchParams(location.search), vis = {}, mus = creerMusique();
  let st = 'intro', T = [], bebes = [], bulles = [], endormis = 0, album = {}, soir = Math.max(1, +lire('dodo:soir') || 1), derniers = [], vues = {}, finale = false, avantAlbum = null, pid = null, over = false, enMain = '';
  try { album = JSON.parse(lire('dodo:album') || '{}') || {}; derniers = JSON.parse(lire('dodo:derniers') || '[]') || []; } catch { album = {}; } const nbDort = () => Object.values(album).reduce((a, x) => a + (x.n || 0), 0), setSt = s => { st = s; ui.dataset.st = s; };
  const rappeler = () => moteur.souvenirs(soir, Uint32Array.from(ORDRE, k => album[k]?.n || 0), Uint32Array.from(derniers.map(k => ORDRE.indexOf(k)).filter(i => i >= 0))); rappeler(); if (Qs.has('test') && Qs.get('bebe')) moteur.imposer(Uint32Array.from(Qs.get('bebe').split(','), k => ORDRE.indexOf(k)));
  for (const o of OBJETS) new Image().src = im(o); // les bulles les montrent sans attendre

  /* ── Bulles, étagère, main qui montre ── */
  function bulle(img, i) { const o = bulles[i]; if (!o) return; if (img) { o.querySelector('span').innerHTML = DESSINS[img] || `<img src="${im(img)}" alt="">`; o.classList.remove('ok', 'vu'); void o.offsetWidth; } else o.classList.remove('rappel'); o.classList.toggle('vu', !!img); }
  const vers = (e, x, y) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
  function etagere(...L) { const vieux = new Set([...plateau.children].map(b => b.dataset.o)); plateau.innerHTML = L.map(o => `<button type="button" data-o="${o}" class="${vieux.has(o) ? '' : 'neuf'}" aria-label="${NOMS[o.split(':')[0]] || o}"><img src="${im(o)}" alt="" draggable="false"></button>`).join(''); plateau.classList.toggle('vu', L.length > 0); mesurer(); }
  // où sont les boutons, sans l'animation qui les fait entrer
  function mesurer() { const r = root.getBoundingClientRect(), p = plateau, q = p.getBoundingClientRect(), y = Math.min(q.top, r.bottom - q.height) - r.top; moteur.etagere(Float64Array.from([q.left - r.left, y, q.width, r.height - y, ...[...p.children].flatMap(b => [q.left - r.left + b.offsetLeft + b.offsetWidth / 2, y + b.offsetTop + b.offsetHeight * .6])])); }
  function pris(o, vise) { enMain = o; [...plateau.children].forEach((b, i) => { b.classList.toggle('pris', b.dataset.o === o); b.classList.toggle('vise', i === vise); }); }
  function effacer(x, y) { for (const t of $('.d-taches').children) { const r = t.getBoundingClientRect(); if (x > r.left - 10 && x < r.right + 10 && y > r.top - 10 && y < r.bottom + 10 && !t.classList.contains('part')) { t.classList.add('part'); setTimeout(() => t.remove(), 300); bruits.serviette(); } } }
  function tache(type, n) { const z = $('.d-taches'); while (z.children.length > 10) z.firstChild.remove(); for (let i = 0; i < n; i++) { const s = type === 'eau' ? rnd(2.5, 6) : rnd(6, 13), P = []; const k = 11; for (let j = 0; j < k; j++) { const a = j / k * 6.283, r = 34 + rnd(-7, 12); P.push([50 + Math.cos(a) * r, 46 + Math.sin(a) * r]); } let d = ''; for (let j = 0; j < k; j++) { const a = P[j], b = P[(j + 1) % k]; d += `${j ? 'Q' + a[0].toFixed(0) + ' ' + a[1].toFixed(0) : 'M' + ((P[k - 1][0] + a[0]) / 2).toFixed(0) + ' ' + ((P[k - 1][1] + a[1]) / 2).toFixed(0) + 'Q' + a[0].toFixed(0) + ' ' + a[1].toFixed(0)} ${((a[0] + b[0]) / 2).toFixed(0)} ${((a[1] + b[1]) / 2).toFixed(0)}`; } const l = rnd(14, 44) | 0, t = E('d-tache ' + type, type === 'eau' ? `<svg viewBox="0 0 100 150"><path d="M50 ${18 + l * .3}C62 50 84 62 84 ${92}A34 34 0 0 1 16 ${92}C16 62 38 50 50 ${18 + l * .3}Z"/><path class="r" d="M30 96a20 20 0 0 0 16 20"/></svg>` : `<svg viewBox="0 0 100 150"><path d="${d}Z"/><path d="M40 66h20c-4 8-5 ${l} -5 ${l}a5 6 0 0 1-10 0s-1 ${-l + 8}-5 ${-l}z"/><ellipse cx="38" cy="34" rx="9" ry="6"/></svg>`); t.style.cssText = `left:${rnd(4, 88)}%;top:${rnd(12, 62)}%;width:${s * (innerWidth < innerHeight ? 2 : 1)}vw;--d:${rnd(0, .18).toFixed(2)}s;--v:${rnd(3.5, 6).toFixed(1)}s`; t.addEventListener('animationend', ev => { if (ev.animationName === 'd-coule') t.remove(); }); z.append(t); } }
  function titre(a, b = '', d = 2.4) { const t = $('.d-titre'); t.innerHTML = `${a}${b ? `<small>${b}</small>` : ''}`; t.style.setProperty('--d', d + 's'); t.classList.remove('vu', 'bas'); void t.offsetWidth; t.classList.add('vu'); }
  function dessine() {
    const [avance, n, viseur, vx, vy, main, mx, my, bas] = T; $('.d-lune').style.setProperty('--p', avance.toFixed(3)); const b = $('.d-haut b'), t = String(n); if (b.textContent !== t) b.textContent = t; $('.d-viseur').classList.toggle('vu', !!viseur); if (viseur) vers($('.d-viseur'), vx, vy); const m = $('.d-main'); m.classList.toggle('vu', !!main); m.classList.toggle('bas', !!bas); if (main) vers(m, mx, my);
    bulles.forEach((o, i) => { const [x, y, g, p] = T.slice(9 + i * 4, 13 + i * 4); if (x === undefined) return; o.classList.toggle('g', !!g); if (o.classList.contains('vu')) o.style.setProperty('--p', p.toFixed(3)); vers(o, x, y); });
  }

  /* ── L'album ── */
  function photo() { const [k0, ...L] = moteur.tetes(), k = toile.width / (root.clientWidth || innerWidth), w = 360, h = 270, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); vues = {}; bebes.forEach((nom, i) => { const l = 2.9 / k0 * k, H = l * .75, x = borne(L[i * 2] * k - l / 2, 0, Math.max(0, toile.width - l)), y = borne(L[i * 2 + 1] * k - H * .5, 0, Math.max(0, toile.height - H)); g.drawImage(toile, x, y, Math.min(l, toile.width), Math.min(H, toile.height), 0, 0, w, h); vues[nom] = c.toDataURL('image/jpeg', .8); }); }
  function noter(n, ambiance) { for (const k of bebes) { const a = album[k] ||= { n: 0 }; a.n++; a.nuits = [...new Set([...(a.nuits || []), ambiance])]; if (vues[k]) a.img = vues[k]; endormis++; } derniers = [...bebes, ...derniers].slice(0, 4); soir = n + 1; ecrire('dodo:album', JSON.stringify(album)); ecrire('dodo:derniers', JSON.stringify(derniers)); ecrire('dodo:soir', String(soir)); garder(nbDort()); rappeler(); }
  function ouvrirAlbum() { if (avantAlbum) return fermerAlbum(); avantAlbum = st; ui.append(E('d-album', `<div class="d-page"><h2>Album</h2><div class="d-grille">${ORDRE.map(k => { const x = album[k]; return `<figure class="${x ? '' : 'vide'}" style="--c:${BEBES[k][1]}">${x?.img ? `<img src="${x.img}" alt="${nomDe(k)} dort">` : `<div>${DESSINS.lune}</div>`}<figcaption>${x ? nomDe(k) : '?'}${x ? `<small>${NUITS.map((t, i) => `<i class="n${i}${x.nuits?.includes(i) ? ' on' : ''}" title="${t}"></i>`).join('')}</small>` : ''}</figcaption></figure>`; }).join('')}</div><div class="go">${bouton('KeyA', 'Fermer', 'A', true)}</div></div>`)); bruits.tissu(); }
  function fermerAlbum() { $('.d-album')?.remove(); avantAlbum = null; }

  /* ── Fiches ── */
  const compte = () => { const n = nbDort(); return n ? `<p class="record">${n} bébé${n > 1 ? 's' : ''} endormi${n > 1 ? 's' : ''}</p>` : ''; }, fiche = h => { panel.innerHTML = `<div class="carte">${h}</div>`; }, go = (t, ...l) => `<div class="go">${bouton('Space', t, 'Espace', true)}${l.join('')}</div>`, ALBUM = bouton('KeyA', 'Album', 'A'), QUITTER = bouton('Escape', 'La Récré', 'Échap');
  function intro() { setSt('intro'); fiche(`<h2>Dodo</h2><p>Un bébé arrive, tout sale et pas du tout fatigué. Regarde sa bulle : il te dit ce qu'il veut.</p>${compte()}${go('Jouer', ALBUM, QUITTER)}`); }
  function fin(n, ambiance) { noter(n, ambiance); finale = false; setSt('end'); ui.classList.remove('nuit'); fiche(`<h2 class="phrase">Chut… ${bebes.length > 1 ? 'ils dorment' : 'dodo'}</h2><div class="d-photos">${bebes.map((k, i) => `<figure style="--r:${[-4, 3, -2][i]}deg;--d:${i * .15}s"><img src="${vues[k] || ''}" alt="${nomDe(k)} dort"><figcaption>${nomDe(k)}</figcaption></figure>`).join('')}</div>${compte()}${go('Rejouer', ALBUM, QUITTER)}`); }
  function begin(meme = false) { vues = {}; moteur.commencer(vis.graine ?? -1, meme); }
  function pause() { if (st !== 'play' || finale) return; pid = null; setSt('pause'); moteur.pause(true); mus.vivre(st); fiche(`<h2>Pause</h2>${compte()}${go('Reprendre', bouton('KeyR', 'Recommencer', 'R'), QUITTER)}`); }
  function reprendre() { if (st !== 'pause') return; panel.innerHTML = ''; setSt('play'); moteur.pause(false); vue.reprendre(); }

  /* ── Ce que le moteur raconte ── */
  const FAITS = {
    son: (nom, ...x) => bruits[nom]?.(...x), air: (i, ...suite) => mus.air(i, suite), image: bulle, plateau: etagere, pris, tache, photo: () => queueMicrotask(photo), fin, // la photo se prend une fois l'image dessinée
    bebes(...L) { bebes = L; bulles.forEach(b => b.remove()); bulles = L.map(() => { const b = E('d-bulle', '<i class="an"></i><span></span>'); $('.d-bulles').append(b); return b; }); }, bien: i => bulles[i]?.classList.add('ok'), rappel(i) { const b = bulles[i]; if (!b) return; b.classList.remove('rappel'); void b.offsetWidth; b.classList.add('rappel'); },
    iris(c) { iris.className = 'iris d-iris ' + c; }, propre: () => $('.d-taches').replaceChildren(), debut() { panel.innerHTML = ''; finale = false; ui.classList.remove('nuit'); setSt('play'); }, titre: (n, i) => titre(`Soir ${n}`, NUITS[i]),
    nuit() { finale = true; titre(bebes.length > 1 ? 'Bonne nuit, les bébés' : `Bonne nuit, ${nomDe(bebes[0])}`, '', 5); $('.d-titre').classList.add('bas'); }, sombre: () => ui.classList.add('nuit'), saute(i) { const b = plateau.children[i]; if (b) { b.classList.add('saute'); setTimeout(() => b.classList.remove('saute'), 700); } },
  };
  const raconter = () => { for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x); T = moteur.tableau(); dessine(); };
  let taille = ''; function image(dt) { const t = `${root.clientWidth}x${root.clientHeight}`; if (t !== taille) { taille = t; moteur.fenetre(root.clientWidth || innerWidth, root.clientHeight || innerHeight, matchMedia('(max-height:500px),(max-width:500px)').matches ? 80 : 112); } moteur.avancer(dt, 0); raconter(); mus.vivre(st, finale ? .9 : T[0] > .7 ? .95 : 1); }

  /* ── Commandes ── */
  const CLEFS = { ArrowLeft: 0, ArrowRight: 1, Tab: 1, ArrowUp: 2, ArrowDown: 3, Space: 4, Enter: 4, Backspace: 5 }, partir = () => { if (over) return; over = true; done({ score: nbDort() }); };
  const surTouche = e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const c = e.code; if (c === 'Space' || c.startsWith('Arrow') || (c === 'Tab' && st === 'play')) e.preventDefault(); if (avantAlbum) { if (['KeyA', 'Escape', 'Space', 'Enter'].includes(c) && !e.repeat) fermerAlbum(); return; }
    if (st === 'play') { if (c === 'Escape' || c === 'KeyP') { if (!e.repeat) pause(); } else if (c in CLEFS) moteur.clef(enMain && (c === 'Enter' || c === 'Tab') ? 5 : CLEFS[c], true, e.repeat); return; } if (e.repeat) return; if (c === 'Escape') return partir(); if (c === 'KeyA' && st !== 'pause') return ouvrirAlbum();
    if (st === 'intro' && c === 'Space') begin(true); else if (st === 'pause') { if (c === 'Space' || c === 'KeyP') reprendre(); else if (c === 'KeyR') { reprendre(); begin(true); } } else if (st === 'end' && c === 'Space') begin();
  }, surLeve = e => { if (st === 'play' && e.code in CLEFS) moteur.clef(CLEFS[e.code], false, false); };
  const lieu = e => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e.pointerType === 'mouse']; };
  const surBas = e => { if (e.button > 0) return; if (pid !== null) { if (!e.isPrimary) return; moteur.relever(false); } e.target.releasePointerCapture?.(e.pointerId); /* l'étagère se redessine sous le doigt : sans cela, la fin du geste se perdrait */ if (e.target.closest?.('.carte,.d-album,.rond,.maison')) return; const b = e.target.closest?.('[data-o]'); if (st === 'play') { e.preventDefault(); if (!b) effacer(e.clientX, e.clientY); } else if (st === 'pause') return; pid = e.pointerId; moteur.appuyer(...lieu(e), b ? [...plateau.children].indexOf(b) : -1); };
  const surVa = e => { if (pid !== null ? e.pointerId !== pid : e.pointerType !== 'mouse') return; moteur.glisser(...lieu(e)); if (st === 'play') effacer(e.clientX, e.clientY); }, surHaut = e => { if (e.pointerId !== pid) return; pid = null; moteur.relever(e.pointerType === 'mouse'); }, surMenu = e => e.preventDefault();
  const ECOUTES = [[window, 'keydown', surTouche], [window, 'keyup', surLeve], [root, 'pointerdown', surBas], [window, 'pointermove', surVa], [window, 'pointerup', surHaut], [window, 'pointercancel', surHaut], [root, 'contextmenu', surMenu]]; for (const [o, n, f] of ECOUTES) o.addEventListener(n, f);

  intro(); const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', densite: DENSITE[+tactile], tactile }); vue.partir();
  const i = k => ORDRE.indexOf(k);
  return {
    etat: () => st, bilan: () => ({ score: endormis, gagne: st === 'end' }), pause, reprendre, sonNeuf() { },
    destroy() { mus.arreter(); vue.detruire(); for (const [o, n, f] of ECOUTES) o.removeEventListener(n, f); ui.remove(); },
    dbg: { vis, moteur, toile, image, mus, son: bruits, photo, noter, ouvrirAlbum, tache, begin, get st() { return st; }, get bebes() { return bebes; }, get finale() { return finale; }, stop: vue.arreter, go: vue.partir, robot: (oui = true) => moteur.robot(oui), rendre() { image(0); moteur.dessiner(); },
      soir(n = soir, graine = 7, L = []) { const r = moteur.soir(n, graine, Uint32Array.from(L, i)); raconter(); return r; }, etape(t) { const r = moteur.etape(t); raconter(); return r < 0 ? 'absente' : r; }, finir() { moteur.finir(); raconter(); }, sim(s, robot = false, h = 1 / 30) { const t = moteur.sim(s, robot, h); raconter(); return { st, t }; },
      prendre(o) { moteur.prendre(o); raconter(); }, lacher() { moteur.lacher(); raconter(); }, faux(b, o) { moteur.faux(b, o); raconter(); }, betise() { moteur.betise(); raconter(); }, evader(b = 0) { moteur.evader(b); } },
  };
}
