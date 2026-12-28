// La recherche de jeux : tout se passe dans le navigateur, sans serveur ni base. Un mot trouve un jeu par son titre, sa description, ses mots-clés
// (`mots` dans projets.json) ou une famille de mots proches (FAMILLES), même avec un accent en moins, une lettre en trop ou une faute d'oreille.

// Familles : dès qu'un jeu contient un mot en capitales de repère (avant « : »), il répond aussi à tous les autres de la ligne. Un nouveau jeu en profite sans rien faire.
const FAMILLES = `
raquette tennis padel ping-pong: sport sportif balle match raquette tennis padel squash badminton ping pong terrain filet service smash championnat tournoi
kart voiture course: course voiture auto bolide karting kart pilote conduire vitesse circuit piste moto formule rallye garage volant moteur
avion voler vol: avion voler vol planer pilote ciel air vent nuage aviation aeroport oiseau
chat: chat chaton minou matou felin animal minet
chien: chien toutou animal chiot
grenouille: grenouille crapaud rainette animal mare etang marais
chenille papillon: chenille papillon insecte animal serpent snake jardin
skate skateboard: skate skateboard planche roulettes glisse figure trick rampe skatepark sport roller trottinette
musique rythme piano marimba: musique rythme son note chanson melodie chanter danser instrument orchestre concert guitar hero karaoke
crepe pizza cuisine gateau: cuisine cuisiner cuisinier chef recette manger nourriture repas restaurant gourmand gouter patisserie resto dessert faim four
habiller robe tenue costume: mode habiller vetement robe tenue costume poupee deguisement coiffure maquillage styliste princesse fashion look defile
peinture dessin colorier: peinture peindre dessin dessiner colorier coloriage couleur art artiste pinceau crayon feutre creatif creer creation paintball splash
bulle: bulle bubble boule shooter puzzle eclater couleur
flipper: flipper pinball bille foraine manege arcade
tour empiler: tour empiler pile construire construction equilibre grue hauteur tetris cube bloc
etoile plateforme sauter: plateforme sauter saut rebond mario aventure courir niveau monde collecter
biscuit voler nuit: nuit silence discret infiltration cachette voleur biscuit cookie
couteau esquiver: esquiver eviter reflexe danger survie rapide
serveur plateau equilibre: equilibre serveur restaurant plateau verser porter adresse
enigme mystere: enigme mystere enquete detective indice secret casse-tete puzzle reflechir logique escape game reflexion cerveau devinette code
bille circuit rail: bille circuit gravite rouler toboggan rail physique construire logique reflechir
relax calme: calme doux zen relax tranquille repos detente
mer plage: mer plage ocean eau vacances ile bateau
espace: espace fusee planete cosmos galaxie astronaute etoile
hiver neige noel: hiver neige noel glace banquise froid
`.trim().split('\n').map(l => { const [a, b] = l.split(':'); return { cles: mots(a), tous: [...new Set(mots(a + ' ' + b))] }; });
const VIDES = new Set('a au aux avec ce ces cette dans de des du elle en est et il ils je jeu jeux jouer joue la le les leur ma mes mon ne nous on ou où par pas pour qu que qui sa se ses son sur ta te tes ton tu un une vers y jai veux voudrais cherche trouver sans plus tout tous toute faire fais fait comme tres trop'.split(' ').map(plat));

export function plat(t) { return String(t).toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
export function mots(t) { return plat(t).split(/[^a-z0-9]+/).filter(Boolean); }
const singulier = m => m.length > 3 ? m.replace(/(aux)$/, 'al').replace(/[sx]$/, '') : m;
// À l'oreille : « padelle » et « padel », « quart » et « kart », « foto » et « photo » deviennent pareils
const OUIE = new Map();
function oreille(m) {
  let r = OUIE.get(m); if (r !== undefined) return r;
  r = m.replace(/ph/g, 'f').replace(/(qu|q|ck|k)/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/ch/g, '$').replace(/c/g, 'k').replace(/h/g, '').replace(/y/g, 'i').replace(/(eau|au)/g, 'o').replace(/(ai|ei|ez$|er$|et$)/g, 'e').replace(/(an|am|en|em)(?=[^aeiou]|$)/g, 'an').replace(/(in|im|ain|ein)(?=[^aeiou]|$)/g, 'in').replace(/ss/g, 's').replace(/z/g, 's').replace(/ge(?=[ao])/g, 'j').replace(/g(?=[ei])/g, 'j').replace(/w/g, 'v').replace(/(.)\1+/g, '$1');
  if (r.length > 3) r = r.replace(/e$/, '').replace(/[dtsx]$/, ''); r = r.replace(/(.)\1+/g, '$1'); OUIE.set(m, r); return r;
}
// Nombre de fautes entre deux mots : lettre en trop, en moins, changée, ou deux lettres inversées ; s'arrête au-delà de max
export function fautes(a, b, max = 3) {
  if (Math.abs(a.length - b.length) > max) return max + 1; let av2, av = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const l = [i]; let min = i; for (let j = 1; j <= b.length; j++) { let v = Math.min(av[j] + 1, l[j - 1] + 1, av[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, av2[j - 2] + 1); l[j] = v; if (v < min) min = v; } if (min > max) return max + 1; av2 = av; av = l; }
  return av[b.length];
}
const permis = n => n < 4 ? 0 : n < 6 ? 1 : 2;

// Ressemblance entre le mot tapé et un mot du jeu, de 0 à 1
function proche(q, m, dernier) {
  if (q === m) return 1; const a = singulier(q), b = singulier(m); if (a === b) return .97;
  if (m.startsWith(q) && (q.length > 1 || dernier)) return q.length > 2 ? .9 : dernier ? .72 : 0; // mot en cours de frappe
  if (a.length > 4 && a.replace(/(.)\1+/g, '$1') === b.replace(/(.)\1+/g, '$1')) return .92; // lettre doublée ou oubliée : « planner », « balon »
  if (a.length > 3 && oreille(a).length > 1 && oreille(a) === oreille(b)) return .86;
  if (b.length > 3 && a.length > 4 && a.startsWith(b) && a.length - b.length < 4) return .78;
  if (a.length > 3 && b.length > 5 && b.includes(a)) return .66;
  const p = permis(Math.min(a.length, b.length + 1)); if (!p || b.length < 3) return 0;
  let f = fautes(a, b, p); if (f > p) { const oa = oreille(a), ob = oreille(b); if (oa.length > 3 && ob.length > 3 && fautes(oa, ob, 1) <= 1) f = 1.4; else return 0; }
  if (a[0] !== b[0]) f += .6; if (f > p + .1 && f > 1.6) return 0; return Math.max(0, .84 - f * .16);
}

const fiches = new WeakMap();
function fiche(p) { // les mots d'un jeu et leur poids, préparés une seule fois
  let f = fiches.get(p); if (f) return f; const poids = new Map(), mettre = (L, v) => { for (const m of L) if (!VIDES.has(m) && (poids.get(m) || 0) < v) poids.set(m, v); };
  mettre([...mots(p.titre), ...mots(p.lien.replace(/^games\//, '')), mots(p.titre).join('')], 1); mettre(mots(p.mots || ''), .8); mettre((p.mots || '').split(' ').filter(m => m.includes('-')).map(m => mots(m).join('')), .8); mettre(mots((p.tags || []).join(' ')), .8); mettre(mots(p.texte || ''), .62); mettre(mots(p.detail || ''), .4);
  const connus = new Set([...poids.keys()].map(singulier)); for (const g of FAMILLES) if (g.cles.some(c => connus.has(singulier(c)))) mettre(g.tous, .42);
  f = [...poids]; fiches.set(p, f); return f;
}
export const motsDe = p => fiche(p).map(x => x[0]);

// Rend les jeux trouvés, du plus au moins proche : [{ p, note }]. Tous les mots utiles comptent ; si rien ne les réunit tous, un seul suffit.
export function chercher(texte, projets) {
  const bruts = mots(texte), utiles = bruts.filter(m => !VIDES.has(m)), Q = utiles.length ? utiles : bruts; if (!Q.length) return projets.map(p => ({ p, note: 0 }));
  const colle = Q.length > 1 ? Q.join('') : null;
  const notes = projets.map(p => { const F = fiche(p), une = (q, d) => { let n = 0; for (const [m, v] of F) { const s = proche(q, m, d) * (.35 + .65 * v); if (s > n) n = s; } return n; }; const L = Q.map((q, i) => une(q, i === Q.length - 1)); let note = L.reduce((a, b) => a + b, 0) / Q.length; if (colle) note = Math.max(note, une(colle, true) * .95); return { p, note, tous: L.every(n => n > .3) || (colle && une(colle, false) > .6) }; });
  let R = notes.filter(r => r.tous); if (!R.length) R = notes.filter(r => r.note * Q.length > .45); if (!R.length) return [];
  R.sort((a, b) => b.note - a.note); const haut = R[0].note; return R.filter(r => r.note > haut * (haut > .8 ? .56 : .6)); // un mot bien écrit écarte les ressemblances lointaines
}
