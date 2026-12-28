// Finesse de l'image selon l'appareil : ne la baisse que si cela rend vraiment le jeu plus fluide, et la remonte dès que possible.
//   const finesse = creerFinesse(k => { … });   k va de 1 (toute la finesse prévue par le jeu) à `bas` (la moitié, moins si l'écran est déjà peu dense) ; à appliquer à la définition du rendu
//   finesse.image(t, joue)                      à chaque image, avec l'heure donnée par requestAnimationFrame ; `joue` faux pendant un chargement ou une pause
// Un écran bridé à 30 images par seconde (économie d'énergie) ne gagne rien à une image moins fine : on essaie, on le voit, on revient.
// Essais : ?finesse=1 fige la finesse, ?finesse=0.6 la force.
const LENT = 1 / 47, VITE = 1 / 56, GAIN = .92, N = 28; // au-delà de LENT on baisse ; en dessous de VITE on peut remonter ; un essai doit gagner 8 %

export function creerFinesse(regler, { bas = Math.max(.5, Math.min(1, .65 / (globalThis.devicePixelRatio || 1))), pas = .84, crans, aBout } = {}) {
  const force = +(/[?&]finesse=([\d.]+)/.exec(globalThis.location?.search || '')?.[1] || 0);
  const K = crans || [1]; if (!crans) while (K.at(-1) * pas > bas * 1.02) K.push(K.at(-1) * pas); if (!crans && bas < 1) K.push(bas);
  let i = 0, F = [], avant = 0, repos = 40, essai = null, bloque = 0, calme = 0, attente = 5, fini = false, ms = 16, attend = false;
  const va = n => { i = n; F.length = 0; repos = 6; if (!attend) { attend = true; setTimeout(() => { attend = false; regler(K[i], i); }); } }; // entre deux images : changer la taille efface la toile, donc jamais juste après l'avoir dessinée. Les premières images qui suivent ne comptent pas
  const o = {
    get k() { return force || K[i]; }, get cran() { return i; }, get ms() { return ms; },
    image(t, joue = true) {
      const d = (t - avant) / 1000; avant = t; if (force) { if (d > 0 && d < .25) ms += (d * 1000 - ms) * .05; if (repos) { repos = 0; regler(force, 0); } return; } if (!joue || d <= 0 || d > .25) { F.length = 0; repos = Math.max(repos, joue ? 6 : 20); calme = 0; return; }
      if (repos > 0) { repos--; return; } F.push(d); if (F.length < (essai ? N / 2 : N)) return;
      const m = F.sort((a, b) => a - b)[F.length >> 1], duree = m * F.length; ms = m * 1000; F.length = 0; // la médiane : un à-coup isolé n'est pas de la lenteur
      if (essai?.monte) { const e = essai; essai = null; calme = 0; if (m > LENT || m > e.m * 1.12) { attente = Math.min(240, attente * 3); va(i + 1); } return; } // trop tôt : on attendra plus longtemps
      if (essai) {
        if (m < essai.m * GAIN) { essai = null; bloque = 0; if (m > LENT && i < K.length - 1) { essai = { m, de: i }; va(i + 1); } return; }
        if (i < K.length - 1) return va(i + 1); // pas encore de gain : une image de retard peut le cacher, on va voir plus bas
        bloque = m; const de = essai.de; essai = null; return va(de); // rien n'y fait : la lenteur vient d'ailleurs, on garde la belle image
      }
      if (m > LENT) { calme = 0; if (bloque && m > bloque * .85 && m < bloque * 1.2) return; /* même lenteur qu'à l'essai : rien à y gagner */ if (i < K.length - 1) { essai = { m, de: i }; va(i + 1); } else if (!fini) { fini = true; aBout?.(); } return; }
      if (m < VITE) bloque = 0; // l'écran n'est plus bridé : un prochain ralentissement aura droit à son essai
      if (m < VITE && i > 0) { calme += duree; if (calme > attente) { calme = 0; essai = { m, monte: true }; va(i - 1); } } else calme = 0;
    },
  };
  return o;
}
