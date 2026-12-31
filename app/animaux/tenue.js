// L'allure d'un personnage : couleur, émotion, pelage, accessoires. Les mêmes réglages servent à son affiche (galerie.js) et aux images (images.js).
// Rien n'est écrit ici de ce qui existe : le moteur l'annonce dans son catalogue (`emotions`, `pelages`, `accessoires`, outils/scene-test/moteur/src/paf/vitrine.rs), et ce qu'il n'annonce pas n'est pas montré.
const E = (b, c, h = '') => { const e = document.createElement(b); if (c) e.className = c; e.innerHTML = h; return e; };
export const TEINTES = ['#e8604c', '#ff9f3f', '#ffd25e', '#6cc174', '#2fa8a0', '#4a8fe8', '#8a6ad8', '#f286ae', '#fff6e6', '#3a3550'];
// les gestes du moteur, sous des noms de tous les jours ; ceux qui n'ont de sens qu'avec une raquette ne sont pas montrés
const DITS = { repos: 'Coucou', smash: 'Saut', revers: 'Ta-da', depit: 'Boude', droit: '', lob: '', service: '' };
export const gestes = C => C.gestes.map(([k, t]) => [k, DITS[k] ?? t]).filter(g => g[1]);

/* ── Ce qui est gardé d'une visite à l'autre : une allure par personnage ── */
const CLE = 'recre:tenues', lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch { return {}; } };
export const tenueNeuve = () => ({ camp: null, visiere: false, emotion: null, pelage: null, accessoires: {}, teintes: {} });
export const copie = t => ({ ...tenueNeuve(), ...JSON.parse(JSON.stringify(t || {})) }), tenueDe = e => copie(lire()[e]);
export function garderTenue(e, t) { const T = lire(); T[e] = t; try { localStorage.setItem(CLE, JSON.stringify(T)); } catch { /* stockage indisponible */ } }
/** ce que reçoit `habiller` */
export const habit = ({ emotion, accessoires, teintes, pelage }) => JSON.stringify({ emotion, accessoires, teintes, pelage });
/** un moteur peut annoncer ces réglages sans savoir encore les appliquer : on ne les montre pas */
export const nouveau = (j, C) => { if (!j.habiller) for (const k of ['emotions', 'pelages', 'accessoires']) delete C[k]; return C; };
export function surprise(C, t) {
  const un = L => L[Math.random() * L.length | 0]; Object.assign(t, tenueNeuve(), { camp: un(C.camps) }); if (C.emotions) t.emotion = un(C.emotions)[0]; if (C.pelages && Math.random() < .4) t.pelage = un(C.pelages)[0];
  for (const a of C.accessoires || []) if (Math.random() < .4) { t.accessoires[a.cle] = un(a.choix)[0]; if (Math.random() < .6) t.teintes[a.cle] = un(TEINTES); } if (!C.accessoires) t.visiere = Math.random() < .35; return t;
}

/** une rangée de choix : L = [[clé, nom, couleur ?]], `v` la clé choisie */
export function rangee(titre, L, v, choisir, classe = '') {
  const g = E('fieldset', 'r-groupe ' + classe), d = E('div'); g.append(E('legend', '', titre), d);
  for (const [k, t, c] of L) { const b = E('button', c ? 'r-rond' : '', c ? '' : t); b.type = 'button'; if (c) { b.style.setProperty('--c', c); b.setAttribute('aria-label', t); b.title = t; } b.setAttribute('aria-pressed', k === v); b.onclick = () => { for (const x of d.children) x.setAttribute('aria-pressed', x === b); choisir(k); }; d.append(b); } return g;
}
/** tous les réglages d'une allure `t` ; `change('base')` : la tenue est à remettre, `change('habit')` : le reste seulement */
export function reglages(C, t, change) {
  const r = E('div', 'r-tenue'), refaire = () => r.replaceWith(reglages(C, t, change)), couleurs = C.camps.map((c, i) => [c, 'Couleur ' + (i + 1), c]);
  if (C.emotions) r.append(rangee('Émotion', C.emotions, t.emotion ?? C.emotions[0][0], k => { t.emotion = k; change('habit'); }));
  if (C.pelages) r.append(rangee('Pelage', C.pelages, t.pelage ?? C.pelages[0][0], k => { t.pelage = k; change('habit'); }));
  r.append(rangee('Couleur de la tenue', couleurs, t.camp, k => { t.camp = k; change('base'); }));
  for (const a of C.accessoires || []) {
    r.append(rangee(a.nom, [['', 'Rien'], ...a.choix], t.accessoires[a.cle] || '', k => { if (k) t.accessoires[a.cle] = k; else delete t.accessoires[a.cle]; change('habit'); refaire(); }));
    if (t.accessoires[a.cle]) r.append(rangee(a.nom + ', couleur', TEINTES.map((c, i) => [c, 'Teinte ' + (i + 1), c]), t.teintes[a.cle], k => { t.teintes[a.cle] = k; change('habit'); }, 'suite'));
  }
  if (!C.accessoires) r.append(rangee('Sur la tête', [[false, 'Bandeau'], [true, 'Visière']], !!t.visiere, k => { t.visiere = k; change('base'); }));
  const s = E('button', 'r-de', 'Surprise'); s.type = 'button'; s.onclick = () => { surprise(C, t); change('base'); refaire(); }; r.append(s); return r;
}
