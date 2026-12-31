// L'application : la liste des jeux et rien d'autre. Elle garde tout dans l'appareil (hors-ligne.js) et marche ensuite sans réseau.
import { $, $$, fine, lireJeux, cartes, monterListe, natif } from '../portail/liste.js';
import { creerFiche } from '../portail/fiche.js';
import { creerTirage } from '../portail/tirage.js';
import { idDe, joues, favoris } from '../portail/carnet.js';
import { chiffres, chiffresGardes } from '../portail/tris.js';
import { installee } from '../portail/installer.js';
import '../portail/theme.js';
import { creerReserve } from './hors-ligne.js';
const racine = document.documentElement.dataset.racine = new URL('../', location.href).pathname, P = await lireJeux(racine); let C = chiffresGardes();
const { carte, informer } = cartes(P, () => C, racine), fiche = creerFiche({ P, racine, chiffres: () => C }); 
import('../portail/avance.js').then(m => m.preparerJeux(P, { natif })); // les jeux se préparent pendant qu'on choisit
const suite = monterListe({ P, chiffres: () => C, racine, carte, informer }); if (!natif) chiffres().then(c => { if (c) { C = c; suite(); } });
addEventListener('pageshow', e => { if (e.persisted) informer(); });

const mot = $('.a-mot'); let tM; function dire(t, bouton, f) { clearTimeout(tM); mot.replaceChildren(fine(t)); if (bouton) { const b = document.createElement('button'); b.type = 'button'; b.textContent = bouton; b.onclick = f; mot.append(b); } else tM = setTimeout(() => mot.classList.remove('la'), 4200); mot.classList.add('la'); }
const etat = $('#etat'), texte = $('span', etat); let R = null, prets = new Set();
const jouables = () => natif || navigator.onLine || !R ? P : P.filter(p => prets.has(idDe(p)));
creerTirage({ get P() { return jouables(); }, racine, fiche });
// Sans réseau, un jeu pas encore téléchargé est grisé et le dit
function griser() { const h = !natif && !navigator.onLine; for (const p of P) document.querySelector(`.carte[data-id="${idDe(p)}"]`)?.classList.toggle('absent', h && !prets.has(idDe(p))); }
document.addEventListener('click', e => { const c = e.target.closest('.carte.absent'); if (!c || e.target.closest('.coeur')) return; e.preventDefault(); e.stopImmediatePropagation(); dire('Ce jeu n\'est pas encore téléchargé. Il lui faut du réseau.'); }, true);
new MutationObserver(griser).observe($('.grille'), { childList: true }); addEventListener('online', () => { griser(); if (R && !R.fini) telecharger(); }); addEventListener('offline', griser);

function peindre(e) { // e : { part, fini, va, erreur }
  etat.hidden = false; etat.style.setProperty('--p', Math.round(e.part * 100)); etat.classList.toggle('fini', !!e.fini); etat.classList.toggle('va', !!e.va); texte.textContent = e.fini ? 'Sans réseau' : e.va ? Math.round(e.part * 100) + ' %' : e.part > .01 ? 'Reprendre' : 'Télécharger'; etat.setAttribute('aria-label', e.fini ? 'Tous les jeux marchent sans réseau' : e.va ? 'Téléchargement des jeux' : 'Télécharger les jeux pour jouer sans réseau');
}
async function telecharger() {
  if (R.va) return; navigator.storage?.persist?.().catch(() => { });
  try { const neuf = await R.telecharger(e => { prets = e.prets; peindre(e); griser(); }); if (neuf === 'premier') dire('C\'est prêt ! Tous les jeux marchent sans réseau.'); else if (neuf === 'maj') dire('Il y a du nouveau !', 'Voir', () => location.reload()); }
  catch (e) { peindre({ part: R.part, va: false }); if (e.name === 'AbortError') return; dire(e.name === 'QuotaExceededError' ? 'Il n\'y a plus assez de place dans l\'appareil.' : navigator.onLine ? 'Le téléchargement s\'est arrêté. Il reprendra tout seul.' : 'Plus de réseau : la suite viendra au retour.'); }
}
etat.onclick = () => { if (R.fini) dire(`Les ${P.length} jeux sont dans ton appareil. Tu peux jouer partout !`); else if (R.va) dire('Les jeux arrivent. Tu peux déjà jouer !'); else telecharger(); };
if (!natif && 'serviceWorker' in navigator && 'caches' in window) try {
  await navigator.serviceWorker.register(racine + 'sw.js', { scope: racine }); R = await creerReserve(racine, () => [...favoris(), ...joues()]); prets = R.prets; peindre(R); griser();
  // Une fois l'application posée sur l'écran d'accueil, ou déjà commencée, tout se télécharge et se met à jour sans rien demander
  if (navigator.onLine && (installee() || R.commence) && !navigator.connection?.saveData) setTimeout(telecharger, 2500); // la liste d'abord
  addEventListener('fiche', e => R.dabord(e.detail)); addEventListener('pagehide', () => R.arreter()); addEventListener('pageshow', e => { if (e.persisted && R.commence && !R.fini) telecharger(); }); // un jeu s'ouvre : tout le réseau est pour lui
} catch (e) { console.warn('Sans réserve hors ligne :', e); }
if (new URLSearchParams(location.search).has('test')) window.app = { get R() { return R; }, telecharger, get prets() { return prets; } };
document.documentElement.dataset.pret = '1';
