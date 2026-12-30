// Finesse de l'image selon l'appareil : ne la baisse que si cela rend vraiment le jeu plus fluide, et la remonte dès que possible.
//   const finesse = creerFinesse(k => { … });   k va de 1 (toute la finesse prévue par le jeu) à `bas` (la moitié, moins si l'écran est déjà peu dense) ; à appliquer à la définition du rendu
//   finesse.image(t, joue)                      à chaque image, avec l'heure donnée par requestAnimationFrame ; `joue` faux pendant un chargement ou une pause
// Un écran bridé à 30 images par seconde (économie d'énergie) ne gagne rien à une image moins fine : on essaie, on le voit, on revient.
// Il juge sur la moyenne, et sur la part d'images en retard : un jeu à 50 images par seconde en moyenne, une image sur cinq deux fois trop longue, saccade sans que la médiane le voie. Un à-coup isolé ne compte pas.
// Le cran qui tenait est gardé dans le navigateur, par jeu (`hop:finesse`) : la visite suivante en part au lieu de saccader le temps de redescendre, puis essaie de remonter.
// Contrôle : node outils/essai-finesse.mjs, après tout changement ici. Le même calcul existe pour l'application, dans `Rythme` (outils/scene-test/moteur/src/telephone.rs).
// Essais : ?finesse=1 fige la finesse, ?finesse=0.6 la force.
const LENT = 1 / 47, VITE = 1 / 56, GAIN = .92, N = 28, TARD = .1, SEUIL = 1 / 58; // TARD : part d'images en retard à partir de laquelle on voit des saccades, sauf si la moyenne reste sous SEUIL (écran à 120). au-delà de LENT on baisse ; en dessous de VITE on peut remonter ; un essai doit gagner 8 %
// durée moyenne d'une image, la pire mise à part, et saccades ou non. Une image est en retard quand elle dure une fois et demie une image rapide de la même série : à 30 images par seconde bien régulières, aucune ne l'est
const juger = F => { F.sort((a, b) => a - b); const n = F.length, m = F.slice(0, -1).reduce((a, v) => a + v, 0) / (n - 1), base = F[n / 5 | 0], tard = F.filter(d => d > base * 1.5).length; return { m, saccade: tard >= Math.max(2, TARD * n) && m > SEUIL }; };

export function creerFinesse(regler, { bas = Math.max(.5, Math.min(1, .65 / (globalThis.devicePixelRatio || 1))), pas = .84, crans, aBout } = {}) {
  const force = +(/[?&]finesse=([\d.]+)/.exec(globalThis.location?.search || '')?.[1] || 0);
  const K = crans || [1]; if (!crans) while (K.at(-1) * pas > bas * 1.02) K.push(K.at(-1) * pas); if (!crans && bas < 1) K.push(bas);
  const cle = (/\/games\/([\w-]+)\//.exec(globalThis.location?.pathname || '')?.[1] || '') + ':finesse', garde = n => { if (cle[0] === ':' || force) return; try { n ? localStorage.setItem(cle, `${n}/${K.length}`) : localStorage.removeItem(cle); } catch { /* stockage refusé */ } };
  const lu = (() => { try { const [n, l] = (localStorage.getItem(cle) || '').split('/').map(Number); return l === K.length && n > 0 && n < l && !force ? n : 0; } catch { return 0; } })(); // d'autres crans, un autre écran : on repart de la pleine finesse
  let i = 0, F = [], avant = 0, repos = 40, essai = null, bloque = 0, bons = 0, calme = 0, attente = lu ? 20 : 5, fini = false, ms = 16, attend = false;
  const va = n => { i = n; F.length = 0; repos = 6; if (!attend) { attend = true; setTimeout(() => { attend = false; regler(K[i], i); }); } }; // entre deux images : changer la taille efface la toile, donc jamais juste après l'avoir dessinée. Les premières images qui suivent ne comptent pas
  let repris = !lu; // à la première image : avant, le rendu du jeu n'existe pas encore
  const o = {
    get k() { return force || K[i]; }, get cran() { return i; }, get ms() { return ms; },
    image(t, joue = true) {
      if (!repris) { repris = true; va(lu); repos = 40; }
      const d = (t - avant) / 1000; avant = t; if (force) { if (d > 0 && d < .25) ms += (d * 1000 - ms) * .05; if (repos) { repos = 0; regler(force, 0); } return; } if (!joue || d <= 0 || d > .25) { F.length = 0; repos = Math.max(repos, joue ? 6 : 20); calme = 0; return; }
      if (repos > 0) { repos--; return; } F.push(d); if (F.length < (essai?.saccade ? N * 2 : essai && !essai.monte ? N / 2 : N)) return; // des saccades ne se jugent pas sur dix images : le hasard en ferait disparaître
      const { m, saccade } = juger(F), duree = m * F.length, lent = m > LENT || saccade; ms = m * 1000; F.length = 0;
      if (essai?.monte) { const e = essai; essai = null; calme = 0; if (lent || m > e.m * 1.12) { attente = Math.min(240, attente * 3); va(i + 1); } else garde(i); return; } // trop tôt : on attendra plus longtemps
      if (essai) {
        if (m < essai.m * GAIN && !(essai.saccade && saccade)) { essai = null; bloque = 0; garde(i); if (lent && i < K.length - 1) { essai = { m, de: i, saccade }; va(i + 1); } return; }
        if (i < K.length - 1) return va(i + 1); // pas encore de gain : une image de retard peut le cacher, on va voir plus bas
        bloque = m; const de = essai.de; essai = null; return va(de); // rien n'y fait : la lenteur vient d'ailleurs, on garde la belle image
      }
      if (lent) { calme = bons = 0; if (bloque && m > bloque * .85 && m < bloque * 1.2) return; /* même lenteur qu'à l'essai : rien à y gagner */ if (i < K.length - 1) { essai = { m, de: i, saccade }; va(i + 1); } else if (!fini) { fini = true; aBout?.(); } return; }
      if (m < VITE && !saccade) { if (++bons >= 8) bloque = 0; } else bons = 0; // après quatre bonnes secondes de suite : l'écran n'est plus bridé : un prochain ralentissement aura droit à son essai
      if (m < VITE && !saccade && i > 0) { calme += duree; if (calme > attente) { calme = 0; essai = { m, monte: true }; va(i - 1); } } else calme = 0;
    },
  };
  return o;
}
