// Mesure anonyme des parties : ouverture, début, fin ou abandon, durée, score, fluidité. Ni cookie, ni identifiant, ni rien de ce que le joueur écrit.
const SERVEUR = 'https://recre-mesure.la-recre.workers.dev/', Q = new URLSearchParams(location.search), PUBLIC = location.hostname === 'alexdreano.github.io' && !Q.has('test');
const JEU = (location.pathname.match(/([a-z0-9-]+)\/[^/]*$/)?.[1] || 'la-recre').replace(/^la-recre$/, 'accueil');

// ?moi=1 : cet appareil n'est plus compté ; ?moi=0 : il l'est à nouveau. Le même réglage se trouve en bas de la page des chiffres.
let exclu = false; try { if (Q.has('moi')) { if (Q.get('moi') === '0') localStorage.removeItem('recre:moi'); else localStorage.setItem('recre:moi', '1'); } exclu = !!localStorage.getItem('recre:moi'); } catch { /* stockage indisponible */ }

export function envoyer(type, plus = {}) {
  const e = { jeu: JEU, type, tactile: matchMedia('(hover: none) and (pointer: coarse)').matches, debout: innerHeight > innerWidth, ...plus };
  dispatchEvent(new CustomEvent('mesure', { detail: e })); // pour vérifier en local, où rien n'est envoyé
  if (PUBLIC && !exclu) try { navigator.sendBeacon(SERVEUR + 'partie', JSON.stringify(e)); } catch { /* tant pis : le jeu passe avant */ }
}
// entree : on arrive sur le site, ni depuis une autre de ses pages, ni en rechargeant ; source : le site d'où l'on vient, dont seule la famille est gardée
const ouvrir = () => { let d = null; try { d = new URL(document.referrer); } catch { /* lien direct */ } const entree = d?.origin !== location.origin && !/reload|back/.test(performance.getEntriesByType('navigation')[0]?.type); envoyer('ouvert', entree ? { entree, source: d?.hostname } : {}); };
if (document.prerendering) document.addEventListener('prerenderingchange', ouvrir, { once: true }); else ouvrir();

// cible : l'élément dont un attribut change avec l'état ; etat() : 'load', 'play', 'pause', 'end'… ; bilan() : { score, choix, gagne, libre }
export function suivre(cible, etat, bilan = () => ({})) {
  let avant = '', ouverte = false, joue = 0, depuis = 0, neuf = false, rang = 0, pret = false, cache = document.hidden, boucle = 0, image = 0, images = 0, temps = 0;
  const lire = () => { try { const { score, choix, gagne, libre } = bilan() || {}; return { score: Number.isFinite(score) ? Math.round(score * 100) / 100 : undefined, choix, gagne, libre }; } catch { return {}; } };
  // images par seconde pendant le jeu ; un arrêt de plus d'une seconde n'est pas une image lente mais une page mise de côté
  const voir = t => { if (image && t - image < 1000) { images++; temps += t - image; } image = t; boucle = requestAnimationFrame(voir); };
  const compter = () => { if (depuis) joue += performance.now() - depuis; depuis = 0; cancelAnimationFrame(boucle); image = 0; };
  const jouer = () => { compter(); depuis = performance.now(); boucle = requestAnimationFrame(voir); };
  const clore = type => { if (!ouverte) return; compter(); ouverte = false; const { libre, ...b } = lire(); envoyer(libre ? 'fin' : type, { ...b, duree: Math.round(joue / 1000), rang, ips: temps > 3000 ? Math.round(images / temps * 1000) : undefined }); }; // libre : un jeu sans fin, le quitter le termine
  const suite = () => {
    const st = etat(); if (st === avant) return; const reprise = avant === 'pause' && !neuf; avant = st; neuf = false; compter();
    if (!pret && st && st !== 'load') { pret = true; envoyer('pret', { attente: cache ? undefined : Math.round(performance.now() / 100) / 10 }); }
    if (st === 'play') { if (!ouverte || !reprise) { clore('quitte'); ouverte = true; joue = images = temps = 0; envoyer('debut', { choix: lire().choix, rang: ++rang }); } jouer(); }
    else if (st === 'end') clore('fin'); else if (st !== 'pause' && st !== 'dying') clore('quitte');
  };
  addEventListener('keydown', e => { if (e.code === 'KeyR' && avant === 'pause') neuf = true; }, true); // « Recommencer » : une nouvelle partie, pas une reprise ; « avant », car le jeu a pu déjà traiter la touche
  document.addEventListener('visibilitychange', () => { cache = true; compter(); if (!document.hidden && avant === 'play') jouer(); });
  addEventListener('pagehide', () => clore('quitte')); new MutationObserver(suite).observe(cible, { attributeFilter: ['data-st', 'data-screen'] }); suite();
}
