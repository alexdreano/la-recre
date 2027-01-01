// « Couic » : un petit tofu glisse sur une planche pour éviter le couteau d'un panda roux.
// Règles, mouvements et image viennent de rust/ (source : outils/scene-test/tofu). Ici : fiches, touches, sons.
import { audio, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { creerMusique, bruit } from './musique.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';

// les coupes : à partir de quelle seconde, leur nom, et si le cuisinier prend ses deux couteaux
const COUPES = [[0, 'Émincé'], [5, 'Julienne'], [11, 'Biseau'], [18, 'Brunoise'], [28, 'Deux couteaux', 2], [40, 'Chiffonnade', 2], [58, 'Tourbillon', 2]], MOMENTS = ['matin', 'couchant', 'nuit'], densite = tactile => tactile ? 1.75 : 2;
const RANKS = [[0, 'Tofu soyeux', 'Tu as fondu au premier contact.'], [15, 'Tofu nature', 'Un peu fade, mais tu tiens debout.'], [30, 'Tofu ferme', 'Tu tiens bien ta forme.'], [50, 'Tofu fumé', 'Tu as du caractère. Et un arrière-goût.'], [75, 'Tofu acrobate', 'Le couteau te cherche encore.'], [110, 'Tofu légendaire', 'Insaisissable, du début à la fin.']];
const f1 = v => v.toFixed(1).replace('.', ','), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const preparer = async (root, tactile) => { const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: densite(tactile) }); return (r, o) => start(r, o, s); };

function start(root, { best = 0, garder, tactile, done }, { moteur, toile }) {
  const CHRONO = '<svg viewBox="0 0 32 32"><path d="M13 3h6v4h-6z" fill="#ffd98a"/><circle cx="16" cy="18" r="11.500" fill="#ffc24a"/><circle cx="16" cy="18" r="8.500" fill="#fff6e6"/><circle class="tf-tour" cx="16" cy="18" r="4.250" fill="none" stroke="#ff8a7c" stroke-width="8.500" stroke-dasharray="0 27" transform="rotate(-90 16 18)"/><path d="M16 12.500V18l3.500 2.500" fill="none" stroke="#5a2430" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const COUTEAU = '<svg viewBox="0 0 32 32"><path d="M3 20.500 19.500 4c4.500 1 7.500 4.500 7.500 9L14.500 25.500z" fill="#e6f0f8"/><path d="M3 20.500 19.500 4c1.300.3 2.500.8 3.500 1.500L7.500 22z" fill="#fff"/><path d="m18 22 4-4 6.500 6.500a2.800 2.800 0 0 1-4 4z" fill="#d9813f"/></svg>';
  const TOFU = '<span class="tf-ico"><i></i><i class="tf-cube"><u></u><u></u></i></span>';
  const ui = E('jeu tofu', `
    <div class="tf-tab"><span class="capsule tf-coupe"></span><span class="capsule tf-time">${CHRONO}<b>0,0</b></span><span class="capsule tf-weight">${TOFU}<b>400 g</b></span></div>
    <div class="tf-pop"></div><div class="tf-voile"></div><div class="panneau"></div>`);
  root.append(ui); const $ = s => ui.querySelector(s), tEl = $('.tf-time b'), tour = $('.tf-tour'), wEl = $('.tf-weight b'), wBar = $('.tf-cube'), poids = $('.tf-weight'), stageEl = $('.tf-coupe'), panel = $('.panneau'), popEl = $('.tf-pop'), Q = new URLSearchParams(location.search);
  // secondes, grammes, coupe, moment du jour, place et vitesse du tofu, coupes au poil, morceaux coupés, largeur
  let st = 'load', over = false, record = best, result = { score: 0 }, T = moteur.tableau(), ditT = '', ditW = -1; const held = new Set(), vis = {}, mus = creerMusique(), setSt = s => { st = s; ui.dataset.st = s; }, relire = () => { T = moteur.tableau(); };
  // le moment du jour : il avance avec la partie, et change à chaque nouvelle partie
  const fixe = Q.has('ambiance'), voulu = MOMENTS.indexOf(Q.get('ambiance')); let jour = voulu >= 0 ? voulu : (+lire('tofu:moment') || 0) % 3, parties = 0; moteur.figer(fixe); moteur.ciel(jour); mus.air(MOMENTS[jour]);
  function dessine() {
    const t = f1(T[0]), w = Math.max(0, T[1]); if (t !== ditT) { ditT = t; tEl.textContent = t; const a = COUPES[T[2]][0], z = COUPES[T[2] + 1]?.[0]; tour.setAttribute('stroke-dasharray', `${z ? clamp((T[0] - a) / (z - a), 0, 1) * 26.7 : 26.7} 27`); }
    if (w !== ditW) { ditW = w; wEl.textContent = w + ' g'; wBar.style.width = w / 4 + '%'; ui.classList.toggle('low', w < 180); }
  }
  const relancer = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
  function pop(t, c, x = 0, y = 0) { const e = E('p ' + c, t); if (c !== 'gros') { e.style.left = clamp(50 + x * 50, 16, 84) + '%'; e.style.top = clamp(50 - y * 50, 24, 90) + '%'; } popEl.append(e); setTimeout(() => e.remove(), c === 'gros' ? 1900 : 1000); }

  /* ── Fiches ── */
  const go = (...b) => `<p class="go">${b.join('')}</p>`, JOUER = t => bouton('Space', t, 'Espace', 1), QUITTER = bouton('Escape', 'La Récré', 'Échap');
  function intro() {
    setSt('intro'); panel.replaceChildren(E('carte', `<h2>Couic</h2><p>La <em>ligne rouge</em> montre où le couteau va tomber. Quand elle est pleine, il tombe&nbsp;!</p>
      <dl>${tactile ? '<dt>Glisse le doigt</dt><dd>se déplacer</dd>' : '<dt><kbd>←</kbd><kbd>→</kbd></dt><dd>glisser sur la planche</dd>'}</dl>
      ${record ? `<p class="record">Ton record : ${f1(record)} s</p>` : ''}${go(JOUER('Jouer'))}`));
  }
  function begin() { audio.unlock(); if (parties++ && !fixe) jour = (jour + 1) % 3; if (!fixe) ecrire('tofu:moment', String((jour + 1) % 3)); moteur.commencer(jour); mus.air(MOMENTS[jour]); relire(); popEl.replaceChildren(); dessine(); setSt('play'); panel.replaceChildren(); bruit.debut(); }
  function pause() { if (st !== 'play') return; setSt('pause'); moteur.pause(true); held.clear(); mus.vivre(st); panel.replaceChildren(E('carte', `<h2>Pause</h2>${go(JOUER('Reprendre'), bouton('KeyR', 'Recommencer', 'R'), QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); moteur.pause(false); panel.replaceChildren(); vue.reprendre(); }

  /* ── Ce que le moteur raconte ── */
  const FAITS = {
    palier(n) { const [, nom, deux = 1] = COUPES[n]; stageEl.innerHTML = `<span class="tf-in">${COUTEAU.repeat(deux)}<b>${nom}</b></span>`; if (n) bruit.palier(n); },
    moment: n => mus.air(MOMENTS[n]), leve: (duree, gros) => bruit.leve(duree, !!gros), toc(gros, duree) { bruit.toc(!!gros); bruit.file(duree); }, pouf: () => bruit.pouf(),
    coupe(g, x, y) { relancer($('.tf-voile'), 'on'); relancer(poids, 'aie'); bruit.coupe(); pop(`−${g} g`, 'bad', x, y); }, poil(n, x, y) { bruit.poil(n); pop('Au poil&nbsp;!', 'near', x, y); },
    deux() { setSt('dying'); bruit.deux(); pop('Coupé en deux !', 'gros'); },
    fin(t) {
      setSt('end'); const r = RANKS.findLast(r => t >= r[0]), neuf = t > record, rec = neuf && t > 3; record = Math.max(record, t); garder(record); result = { score: Math.max(result.score, t) }; rec ? bruit.record() : bruit.fin();
      panel.replaceChildren(E('carte', `<h2>${f1(t)} s</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${f1(record)} s`}</p><p><b>${r[1]}.</b> ${r[2]}</p>${go(JOUER('Rejouer'), QUITTER)}`));
    },
  };
  function image(dt) { moteur.avancer(dt, (held.has('L') ? 1 : 0) | (held.has('R') ? 2 : 0)); relire(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x); dessine(); mus.vivre(st); }
  const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', densite: densite(tactile), tactile });

  const MAP = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R' }, quitter = r => { if (over) return; over = true; mus.arreter(); st = 'over'; done(r); };
  const kd = e => {
    if (MAP[e.code]) { e.preventDefault(); if (st === 'play') held.add(MAP[e.code]); return; } if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (st === 'intro' || st === 'end') { audio.ok(); begin(); } else if (st === 'pause') { audio.unlock(); reprendre(); } }
    else if (e.code === 'KeyR' && (st === 'pause' || st === 'end')) { garder(T[0]); audio.ok(); begin(); }
    else if (e.code === 'KeyP') st === 'pause' ? reprendre() : pause();
    else if (e.code === 'Escape') { if (st === 'play') pause(); else if (st === 'intro') quitter({ quit: true }); else if (st === 'pause') { garder(T[0]); quitter({ score: Math.max(result.score, T[0]) }); } else if (st === 'end') quitter(result); }
  }, ku = e => MAP[e.code] && held.delete(MAP[e.code]);
  addEventListener('keydown', kd); addEventListener('keyup', ku); relire(); dessine(); intro(); vue.partir();
  // joue sans attendre : `adresse` de 0 à 1, rien pour laisser le tofu immobile ; les sons se taisent
  function sim(s, adresse = 0) { vue.arreter(); const cx = audio.ctx; audio.ctx = null; moteur.robot(+adresse); for (let i = 0; i < s * 60 && st === 'play'; i++) image(1 / 60); moteur.robot(-1); audio.ctx = cx; moteur.dessiner(); return { st, t: T[0], w: T[8], near: T[6], cuts: T[7] }; }
  return {
    bilan: () => ({ score: T[0] }), etat: () => st, pause, reprendre, sonNeuf() { },
    destroy() { mus.arreter(); vue.detruire(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); ui.remove(); },
    dbg: { vis, begin, sim, held, moteur, toile, image, get T() { return T; }, get G() { return { t: T[0], x: T[4], v: T[5], w: T[1], stage: T[2], near: T[6], cuts: T[7] }; }, get st() { return st; }, stop: vue.arreter, go: vue.partir, heure: n => { jour = n % 3; moteur.ciel(jour); mus.air(MOMENTS[jour]); } },
  };
}
