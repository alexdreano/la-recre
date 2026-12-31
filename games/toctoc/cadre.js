// Cadre commun : lance le jeu en plein écran, garde le record, branche le son et le tactile.
import { audio, lire, ecrire } from './son.js';
import { envoyer, suivre } from './mesure.js';
import { tactile, auPremierDoigt } from '../../commun/rendu/doigt.js';
import { brancher } from '../../commun/rendu/manette.js';
import { etape, partir as lever, panne } from '../../commun/rendu/attente.js';
export { tactile };

// « La Récré » ramène d'où l'on vient : le site, la table de cubes ou l'application
const PORTAIL = (() => { try { const u = new URL(JSON.parse(sessionStorage.getItem('recre:retour')).url, location.href); if (u.origin === location.origin) return u.href; } catch { /* arrivée directe */ } return 'natif' in document.documentElement.dataset ? '../../app/index.html' : matchMedia('(display-mode: standalone)').matches || navigator.standalone ? '../../app/' : '../../'; })(), CLES = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'];
export const E = (c, h = '', t = 'div') => { const e = document.createElement(t); e.className = c; e.innerHTML = h; return e; };
export const touche = (code, type = 'keydown') => dispatchEvent(new KeyboardEvent(type, { code, key: '', cancelable: true }));
// bouton d'une fiche : b('Space', 'Jouer', 'Espace')
export const bouton = (code, texte, nom, principal) => `<button type="button" data-touche="${code}"${principal ? ' class="main"' : ''}>${texte}${tactile ? '' : ` <kbd>${nom}</kbd>`}</button>`;

export async function lancer(start, id, commandes) {
  const scene = document.querySelector('#scene'), cle = id + ':record', best = +lire(cle) || 0;
  const garder = v => { if (v > (+lire(cle) || 0)) ecrire(cle, String(v)); };
  // les boutons des fiches envoient la touche correspondante : souris, doigt et clavier font la même chose
  scene.addEventListener('click', e => { const b = e.target.closest('[data-touche]'); if (!b) return; b.blur(); audio.unlock(); touche(b.dataset.touche); touche(b.dataset.touche, 'keyup'); });
  addEventListener('keydown', e => { if (e.target.closest?.('button') && CLES.includes(e.code)) e.target.blur(); if (e.code === 'KeyM' && !e.repeat) muet(); }, true);
  // navigation commune : l'accueil à gauche ; la pause et le son à droite
  const maison = E('maison', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 11.500 12 4l8.500 7.500M6 10v9.500h12V10"/></svg><span>La Récré</span>', 'a'); maison.href = PORTAIL; maison.setAttribute('aria-label', 'Retour à La Récré');
  const halte = E('rond pause', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13M16 5.500v13" stroke-width="3.500"/></svg>', 'button'); halte.type = 'button'; halte.setAttribute('aria-label', 'Pause'); halte.onclick = () => { halte.blur(); jeu.pause(); }; document.body.append(maison, halte);
  const son = E('rond son', '', 'button'); son.type = 'button';
  // un seul bouton, trois réglages qui se suivent : la note, le haut-parleur, le haut-parleur barré ; son nom s'affiche un instant quand on le change
  const HP = '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>', SONS = [['Musique et sons', '<path d="M9 17.500V6l10-2v11.500"/><circle cx="6.500" cy="17.500" r="2.500" fill="currentColor"/><circle cx="16.500" cy="15.500" r="2.500" fill="currentColor"/>'], ['Sons du jeu', HP + '<path d="M17 8.500c2.300 2 2.300 5 0 7"/>'], ['Pas de son', HP + '<path d="M16 9l5 6M21 9l-5 6"/>']];
  const dessin = dit => { const [nom, trait] = SONS[audio.mode]; son.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${trait}</svg>${dit ? `<i>${nom}</i>` : ''}`; son.setAttribute('aria-label', `Son : ${nom}`); };
  const muet = () => { audio.unlock(); audio.regler((audio.mode + 1) % 3, true); }; son.onclick = () => { son.blur(); muet(); }; addEventListener('son-regle', e => dessin(e.detail)); dessin(); document.body.append(son);
  etape(.56); const pose = tactile ? (await import('./tactile.js')).preparer(scene) : null;
  const jeu = start(scene, { best, garder, tactile, done: r => { if (r.score) garder(r.score); if (r.error) envoyer('erreur'); location.href = PORTAIL; } });
  // l'état du jeu décide des boutons visibles ; quitter passe par le jeu, qui garde le record
  const ui = scene.querySelector('.jeu'), refleter = () => { document.body.dataset.st = ui.dataset.st || 'load'; if (document.body.dataset.st !== 'load') lever(document.body.dataset.st === 'play'); }; new MutationObserver(refleter).observe(ui, { attributes: true, attributeFilter: ['data-st'] }); refleter(); suivre(ui, () => ui.dataset.st, () => jeu.bilan?.());
  // l'écran de chargement part avec l'état « load » ; si le jeu y écrit qu'il ne peut pas s'ouvrir, on le dit à sa place
  const charge = ui.querySelector('.charge'); if (charge) { const avant = charge.textContent; new MutationObserver(() => { const t = charge.textContent; if (t !== avant && charge.isConnected && t && !t.endsWith('…')) panne(t); }).observe(charge, { childList: true, characterData: true, subtree: true }); }
  maison.onclick = e => { if (e.metaKey || e.ctrlKey || e.shiftKey || !['intro', 'choix', 'pause', 'end'].includes(ui.dataset.st)) return; e.preventDefault(); touche('Escape'); touche('Escape', 'keyup'); };
  if (pose) pose(jeu, commandes); else auPremierDoigt(async () => (await import('./tactile.js')).preparer(scene)(jeu, commandes)); // un doigt sur un écran qui se disait sans tactile
  brancher(id, jeu); if (new URLSearchParams(location.search).has('test')) window.jeu = jeu;
  // on quitte l'onglet ou la fenêtre : pause ; on revient : petit décompte, puis la partie reprend toute seule
  let seul = false, minut = 0; const chiffre = E('retour'); document.body.append(chiffre);
  const stop = () => { clearInterval(minut); minut = 0; chiffre.textContent = ''; }, ici = () => !document.hidden && document.hasFocus();
  const partir = () => { if (jeu.dbg.vis.off || ici()) return; stop(); if (jeu.etat() === 'play') { seul = true; jeu.pause(); } };
  const revenir = () => { if (!seul || minut || !ici()) return; let n = 3; const pas = () => { if (jeu.etat() !== 'pause') { seul = false; return stop(); } if (!n) { seul = false; stop(); audio.unlock(); return jeu.reprendre(); } chiffre.textContent = n--; }; pas(); minut = setInterval(pas, 550); };
  addEventListener('blur', partir); addEventListener('focus', revenir); document.addEventListener('visibilitychange', () => document.hidden ? partir() : revenir()); addEventListener('pointerdown', () => setTimeout(revenir, 60), true);
  addEventListener('son-neuf', () => jeu.sonNeuf()); // le moteur audio a été remplacé : on rebranche la musique
  // la carte graphique a oublié la scène (téléphone en veille, par exemple) : on recharge le jeu
  scene.addEventListener('webglcontextlost', () => { const f = () => document.hidden ? document.addEventListener('visibilitychange', f, { once: true }) : location.reload(); setTimeout(f, 300); }, true);
  // retour arrière du navigateur : la page gardée en mémoire est relancée proprement
  addEventListener('pageshow', e => e.persisted && location.reload());
}
