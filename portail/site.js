// Le site simple : recherche, tris, carnet, et le passage à la version en cubes. Les pages sont déjà complètes en HTML ; ceci les anime.
import { chercher } from './recherche.js';
import { idDe, joues, record, favoris, SECRETS, secrets, trouver, mode, garderMode, toutEffacer } from './carnet.js';
import { trier, vitrine, jeuDuJour, chiffres, chiffresGardes } from './tris.js';
import { $, $$, E, mini, fine, calme, lireJeux, cartes, monterListe } from './liste.js';
import { creerFiche } from './fiche.js';
import { creerTirage } from './tirage.js';
import { monterInstaller } from './installer.js';

const H = document.documentElement, racine = H.dataset.racine = new URL(H.dataset.racine || './', document.baseURI).pathname, page = H.dataset.page, P = await lireJeux(racine);
let C = chiffresGardes(); const { carte, informer } = cartes(P, () => C, racine), fiche = creerFiche({ P, racine, chiffres: () => C }); creerTirage({ P, racine, fiche }); monterInstaller(racine);
$$('link[href]').forEach(l => { l.href = l.href; }); // adresses entières : elles restent justes quand la table de cubes change de page

/* ── En-tête : menu, recherche, cubes ── */
const haut = $('.haut'), menu = $('.menu'), bMenu = $('.ouvre-menu'); addEventListener('scroll', () => haut.classList.toggle('pose', scrollY > 8), { passive: true });
const ouvrirMenu = o => { menu.classList.toggle('la', o); bMenu.setAttribute('aria-expanded', o); }; bMenu.onclick = () => ouvrirMenu(!menu.classList.contains('la')); document.addEventListener('click', e => { if (!haut.contains(e.target)) ouvrirMenu(false); });
async function versCubes() { garderMode('cubes'); $$('.vers-cubes').forEach(b => { b.disabled = true; }); try { const m = await import('./cubes.js'); await m.ouvrir({ page, racine, P, fiche, chiffres: () => C }); } catch (e) { console.warn('Cubes indisponibles :', e); H.dataset.mode = 'simple'; } $$('.vers-cubes').forEach(b => { b.disabled = false; }); }
$$('.vers-cubes').forEach(b => { b.onclick = e => { e.preventDefault(); versCubes(); }; });

const dial = $('#recherche'), champ = $('input', dial), liste = $('.trouves', dial); let choisi = 0, vus = [];
function chercherVite() {
  const q = champ.value.trim(); vus = (q ? chercher(q, P).map(r => r.p) : (C ? trier(P, 'joues', C) : P)).slice(0, 7); choisi = 0; surprise(q);
  liste.replaceChildren(...vus.map((p, i) => { const im = E('img'), a = E('a', '', im, E('div', '', E('b', '', p.titre), E('span', '', fine(p.texte)))); im.src = mini(p); im.alt = ''; a.href = racine + p.lien; a.id = 'r' + i; a.setAttribute('role', 'option'); a.onpointermove = () => viser(i); return a; }));
  if (!vus.length) liste.append(E('p', '', `Aucun jeu pour « ${q} ». Essaie « balle », « chat » ou « musique ».`)); $('.lu', dial).textContent = vus.length ? `${vus.length} jeu${vus.length > 1 ? 'x' : ''}` : 'Aucun jeu'; viser(0);
}
function viser(i) { choisi = i; $$('a', liste).forEach((a, j) => a.setAttribute('aria-selected', i === j)); champ.setAttribute('aria-activedescendant', vus.length ? 'r' + i : ''); }
export function ouvrirRecherche() { ouvrirMenu(false); if (dial.open) return; dial.showModal(); champ.select(); chercherVite(); }
champ.oninput = chercherVite; champ.onkeydown = e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d && vus.length) { e.preventDefault(); viser((choisi + d + vus.length) % vus.length); $('#r' + choisi).scrollIntoView({ block: 'nearest' }); } if (e.key === 'Enter') { e.preventDefault(); $('#r' + choisi)?.click(); } };
$('.fermer', dial).onclick = () => dial.close(); dial.onclick = e => { if (e.target === dial) dial.close(); }; $$('.ouvre-recherche').forEach(b => { b.onclick = ouvrirRecherche; });
addEventListener('keydown', e => { if (H.dataset.mode === 'cubes' || e.metaKey && e.key !== 'k' || e.ctrlKey && e.key !== 'k' || e.altKey) return; if (fiche.ouverte) return; if ((e.key === '/' && !/INPUT|TEXTAREA/.test(e.target.tagName)) || ((e.metaKey || e.ctrlKey) && e.key === 'k')) { e.preventDefault(); ouvrirRecherche(); } if (e.key === 'Escape') ouvrirMenu(false); });

/* ── Accueil ── */
function accueil() {
  const j = jeuDuJour(P); if (j) { const v = $('.vedette'); v.href = racine + j.lien; v.style.setProperty('--c', j.couleur); $('img', v).src = racine + j.image; $('b', v).textContent = j.titre; }
  const F = $('.une form'); F.onsubmit = e => { if (!$('input', F).value.trim()) e.preventDefault(); };
  const V = vitrine(P, C), pose = (g, L, r) => { if (L.map(idDe).join() !== $$('.carte', g).map(c => c.dataset.id).join() || r) g.replaceChildren(...L.map((p, i) => carte(p, r ? i + 1 : 0))); };
  const aimes = P.filter(p => favoris().has(idDe(p))), sec = $('#aimes'); sec.hidden = !aimes.length; pose($('.grille', sec), aimes.slice(0, 6)); $('.lien', sec).hidden = aimes.length < 7;
  if (V.sur) { $('#plus h2').textContent = 'Les plus joués'; $('#plus p').textContent = 'Les trois jeux du moment.'; } pose($('#plus .grille'), V.haut, V.sur); pose($('#neufs .grille'), V.nouveaux); informer();
}

/* ── Carnet ── */
async function carnet() {
  const J = joues(), { JEUX } = await import('../chiffres/noms.js').catch(() => ({ JEUX: {} })), S = secrets(), nS = Object.keys(S).filter(k => SECRETS[k]).length, dit = (id, v) => { const u = JEUX[id]?.unite || 'points'; return u === 'temps' ? (v >= 60 ? `${Math.floor(v / 60)} min ${String(Math.floor(v % 60)).padStart(2, '0')}` : `${v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} s`) : `${v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} ${v < 2 ? u.replace(/s$/, '') : u}`; };
  const n = P.filter(p => J.has(idDe(p))).length; $('.resume').replaceChildren(...[[n, `jeu${n > 1 ? 'x' : ''} exploré${n > 1 ? 's' : ''} sur ${P.length}`], [P.filter(p => record(idDe(p))).length, 'records'], [`${nS}`, `secret${nS > 1 ? 's' : ''} sur ${Object.keys(SECRETS).length}`]].map(([v, t]) => E('div', '', E('b', '', String(v)), t)));
  $('.album').replaceChildren(...P.map(p => { const id = idDe(p), r = record(id), im = E('img'), a = E('a', '', E('div', 'vue', im), E('b', '', p.titre), E('small', '', r ? 'Record : ' + dit(id, r) : J.has(id) ? 'Exploré' : 'À découvrir')); im.src = mini(p); im.alt = ''; im.loading = 'lazy'; a.href = racine + p.lien; const l = E('li', J.has(id) ? '' : 'cache', a); l.style.setProperty('--c', p.couleur); return l; }));
  $('.secrets').replaceChildren(...Object.entries(SECRETS).map(([k, s]) => E('li', S[k] ? 'eu' : '', E('span', 'rond', S[k] ? '★' : '?'), E('p', '', E('b', '', S[k] ? s.nom : s.ou === 'cubes' ? 'Sur la table en bois' : 'Sur le site'), s.piste))));
}

/* ── Surprises ── */
const COUL = ['#dd4b3a', '#2f7fb5', '#2f9468', '#d2487f', '#e08a26', '#7a57c4', '#23909c'], lire = k => { try { return localStorage.getItem(k); } catch { return null; } };
let audio; function dring() { if (lire('recre:muet') === '1') return; try { audio ||= new AudioContext(); const t = audio.currentTime, s = audio.createGain(); s.gain.value = .16; s.connect(audio.destination); for (let i = 0; i < 9; i++) for (const [f, v] of [[784, 1], [1568, .3], [1175, .4]]) { const o = audio.createOscillator(), g = audio.createGain(), d = t + i * .11; o.frequency.value = f; g.gain.setValueAtTime(0, d); g.gain.linearRampToValueAtTime(v, d + .004); g.gain.exponentialRampToValueAtTime(.001, d + (i === 8 ? 1.4 : .3)); o.connect(g).connect(s); o.start(d); o.stop(d + 1.5); } } catch { /* pas de son */ } }
function pluie(n = 60) { if (calme) return; for (let i = 0; i < n; i++) { const c = E('i', 'pluie'); c.style.cssText = `left:${Math.random() * 100}vw;background:${COUL[i % 7]};--d:${1.4 + Math.random() * 1.6}s;--a:${Math.random() * .9}s;--t:${(Math.random() - .5) * 900}deg`; document.body.append(c); c.onanimationend = () => c.remove(); } }
function cloche() { dring(); pluie(40); const s = $('#site'); s.classList.remove('sonne'); void s.offsetWidth; s.classList.add('sonne'); setTimeout(() => s.classList.remove('sonne'), 1600); trouver('cloche'); }
function promeneur() { if ($('.promeneur')) return; const d = E('div'); d.innerHTML = '<svg class="promeneur" viewBox="0 0 130 86" aria-hidden="true"><g><path d="M6 80q-4-9 8-10h72q14 0 16-17V30q0-9 9-9t10 10v28q0 21-23 21z" fill="#f0b574"/><path d="M106 24l-4-16M116 24l7-15" stroke="#f0b574" stroke-width="5" stroke-linecap="round"/><circle cx="102" cy="8" r="6" fill="#fff"/><circle cx="123" cy="9" r="6" fill="#fff"/><circle cx="104" cy="8" r="3" fill="#2a1420"/><circle cx="125" cy="9" r="3" fill="#2a1420"/><path d="M106 44q5 5 10 0" fill="none" stroke="#8a3f22" stroke-width="3" stroke-linecap="round"/></g><circle cx="52" cy="44" r="33" fill="#d8432f"/><path d="M52 44a6 6 0 0 1 12 0 13 13 0 0 1-26 0 21 21 0 0 1 42 0" fill="none" stroke="#ffd0b0" stroke-width="6" stroke-linecap="round"/></svg>'; const s = d.firstChild; s.onanimationend = e => { if (e.animationName === 'promene') s.remove(); }; document.body.append(s); trouver('escargot'); }
function surprise(q) { const m = q.trim().toLowerCase(); if (/^escargots?$/.test(m)) promeneur(); if (/^(dring|cloche|r[ée]cr[ée])$/.test(m)) cloche(); }
let coups = 0, dernier = 0; const logo = $('.logo'), LI = $$('i', logo); logo.addEventListener('click', e => { if (page !== 'accueil' || e.metaKey || e.ctrlKey) return; e.preventDefault(); if (Date.now() - dernier > 1500) coups = 0; dernier = Date.now(); const l = LI[coups % 7]; l.classList.remove('tape'); void l.offsetWidth; l.classList.add('tape'); if (++coups === 7) { coups = 0; cloche(); } else if (coups === 1) scrollTo({ top: 0, behavior: calme ? 'auto' : 'smooth' }); });
let toc = 0; const phrase = $('#phrase'); phrase.onclick = () => { if (++toc % 3 === 0) { pluie(90); trouver('averse'); } else pluie(5); };
if (page === 'perdu') trouver('perdu');

/* ── Au chargement ── */
let suite = null;
if (page === 'accueil') accueil(); else if (page === 'jeux') suite = monterListe({ P, chiffres: () => C, racine, surprise, carte, informer }); else if (page === 'carnet') { carnet(); addEventListener('secret', carnet); } else if (page === 'vie-privee') $('#effacer').onclick = e => { const b = e.target; if (!b.dataset.sur) { b.dataset.sur = 1; b.textContent = 'Toucher encore pour tout effacer'; return; } toutEffacer(); b.textContent = 'C\'est effacé'; b.disabled = true; };
else informer();
if (page === 'accueil' || page === 'jeux') chiffres().then(c => { if (!c) return; C = c; page === 'accueil' ? accueil() : suite?.(); });
addEventListener('pageshow', e => { if (e.persisted) page === 'carnet' ? carnet() : informer(); }); if (page === 'accueil') addEventListener('favoris', accueil);
if (mode() === 'cubes' && page !== 'perdu') versCubes(); else H.dataset.mode = 'simple';
H.dataset.pret = '1';
