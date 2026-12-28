// L'aventure de « Ouste », sans affichage : le scénario, les étapes, ce qu'on gagne, l'équipe et la sauvegarde. essai.mjs la joue de bout en bout.
import { HEROS, GESTES, POUVOIRS, PLACES, Combat } from './regles.js';
import { OBJETS, prix, LECON } from './equipement.js';

/* ── Le scénario : cinq pays, dix étapes chacun. genre : combat, coffre, choix, marchand, chef ;
   avant, apres : ce qu'on se dit ; arrive : un ami rejoint l'équipe avant le combat ; butin : un objet à choisir ── */
const c = (qui, plus = {}) => ({ genre: 'combat', qui, ...plus });
export const CHAPITRES = [
  { id: 'val', nom: 'Le Val aux Champignons', etapes: [
    c(['bougonnet'], { nom: 'Le hameau', avant: [['pirouette', 'Tiens… Le Soleil n’est pas venu, ce matin.'], ['pirouette', 'Et tout le monde râle. Même Bougonnet !'], ['bougonnet', 'Pff… Rien à faire. Rien de drôle. Rien de rien.']], apres: [['bougonnet', 'Hi hi hi ! Merci. Sans Soleil, on ne savait plus rire.'], ['pirouette', 'Alors je vais aller le chercher, ce Soleil.']] }),
    c(['piquou'], { nom: 'Le four éteint', arrive: 'biscotte', avant: [['piquou', 'J’ai FAIM ! Faim, faim, faim !'], ['pirouette', 'Je peux te chatouiller… mais te nourrir, non.'], ['biscotte', 'Quelqu’un a faim ? Je sors mes tartes du four !'], ['biscotte', 'Tu cherches le Soleil ? Je viens. Mes fraises ne poussent plus.']] }),
    c(['bougonnet', 'piquou'], { nom: 'Le petit pré', butin: 1 }),
    { genre: 'coffre', nom: 'Le coffre moussu', avant: [['biscotte', 'Oh ! Un coffre, sous un champignon.']] },
    c(['bouillotte'], { nom: 'La source', arrive: 'mousse', avant: [['bouillotte', 'Pfffuiii ! Trop CHAUD ! Je bous !'], ['mousse', 'De l’eau ? J’ai toujours un seau sur moi.'], ['mousse', 'Ma rivière est grise depuis ce matin. Je viens avec vous.']] }),
    c(['bougonnet', 'bouillotte', 'piquou'], { nom: 'Les grands chapeaux', butin: 1 }),
    { genre: 'marchand', nom: 'Chez Piquou', avant: [['piquou', 'C’est moi ! Grâce à ta tarte, j’ai ouvert boutique.'], ['piquou', 'Je prends les noisettes. Et je vous suivrai partout !']] },
    c(['piquou', 'bougonnet'], { nom: 'Le sentier des ronces', fort: 1, avant: [['mousse', 'Celui de devant est très, très remonté.']] }),
    c(['bouillotte', 'bougonnet', 'bouillotte'], { nom: 'Le vieux pilier', butin: 1 }),
    { genre: 'chef', qui: ['ronchon'], nom: 'La vieille arche', avant: [['ronchon', 'QUI OSE PASSER ?'], ['pirouette', 'Nous ! Bonjour ! Pourquoi tu grondes ?'], ['ronchon', 'Quelque chose me GRATTE le dos depuis ce matin !']], apres: [['ronchon', 'Oh ! C’était donc ça : un rayon de Soleil, coincé dans ma mousse.'], ['pirouette', 'Un rayon tout seul ? Le Soleil a dû perdre les autres.'], ['mousse', 'J’en vois un qui file là-bas, vers la mer !']] }] },
  { id: 'plage', nom: 'La Plage aux Coquillages', etapes: [
    c(['pincette', 'meduse'], { nom: 'Les premières dunes', avant: [['mousse', 'La mer ! Le plus grand seau du monde.'], ['pincette', 'Sans Soleil, pas de baigneurs. Sans baigneurs, personne à pincer. Je m’ennuie !']] }),
    c(['bulot', 'pincette'], { nom: 'La crique au tambour', arrive: 'tempo', avant: [['bulot', 'Impossible de DORMIR, avec ce tambour !'], ['tempo', 'Pardon, c’est le mien. J’appelle le Soleil : il adore la musique.'], ['tempo', 'Mais il ne répond pas. Je peux venir ? Je sais aussi jouer tout doux.']] }),
    c(['meduse', 'bulot'], { nom: 'La barque retournée', butin: 1 }),
    { genre: 'choix', nom: 'Une bouteille à la mer', avant: [['tempo', 'Une bouteille ! Il y a un mot dedans.'], ['pirouette', '« Je pars. De toute façon, personne ne regarde. » Et c’est signé… S.']], options: [['Garder la bouteille', 'Elle brille : un porte-bonheur', { objet: 'bonheur' }], ['Répondre et la relancer', 'Écrire « Reviens ! » : une leçon pour un ami', { lecon: 1 }]] },
    c(['pincette', 'meduse', 'pincette'], { nom: 'Les rochers ronds' }),
    c(['bulot', 'meduse'], { nom: 'Le phare', fort: 1, butin: 1 }),
    { genre: 'marchand', nom: 'La cabane de Piquou', avant: [['piquou', 'Crème solaire ! Euh… pour plus tard. Entrez !']] },
    c(['meduse', 'bulot', 'meduse'], { nom: 'La marée basse' }),
    c(['pincette', 'bulot', 'meduse'], { nom: 'La grande dune', butin: 1 }),
    { genre: 'chef', qui: ['capitaine'], nom: 'L’épave', avant: [['capitaine', 'Halte ! Mon bateau ! Mon sable ! Ma SIESTE !'], ['tempo', 'Encore quelqu’un qui dort mal…']], apres: [['capitaine', 'Ce rayon brillait dans ma coquille. Impossible de fermer l’œil !'], ['capitaine', 'Le Soleil ? Il est passé. Il cherchait un endroit où personne ne le verrait.'], ['tempo', 'Un endroit tout noir… La grotte !']] }] },
  { id: 'grotte', nom: 'La Grotte aux Cristaux', etapes: [
    c(['chandelle', 'chandelle'], { nom: 'L’entrée', avant: [['chandelle', 'Ma mèche s’est éteinte… J’ai PEUR du noir !'], ['biscotte', 'Une bougie qui a peur du noir. La pauvre.']] }),
    c(['cristou', 'chandelle'], { nom: 'L’observatoire', arrive: 'comete', avant: [['comete', 'Chut ! J’observe les étoiles.'], ['pirouette', 'Des étoiles ? Sous la terre ?'], ['comete', 'Des cristaux. C’est pareil, en plus près. Prenez ma lanterne : je vous suis.']] }),
    c(['bouillotte', 'chandelle', 'cristou'], { nom: 'Le pont de pierre', butin: 1 }),
    { genre: 'choix', nom: 'Le lac immobile', avant: [['mousse', 'Quel lac ! On voit nos têtes dedans.'], ['comete', 'On dit qu’il montre ce qu’on sait faire de mieux.']], options: [['Regarder longtemps', 'Une leçon pour un ami', { lecon: 1 }], ['Plonger la patte', 'Quelque chose brille au fond', { objet: 'tenue' }]] },
    c(['cristou', 'cristou'], { nom: 'La veine bleue' }),
    c(['chandelle', 'cristou', 'chandelle'], { nom: 'La salle des lampes', fort: 1, butin: 1 }),
    { genre: 'marchand', nom: 'Le wagonnet de Piquou', avant: [['piquou', 'Attention à la tête ! Mes prix sont bas, le plafond aussi.']] },
    c(['meduse', 'cristou', 'chandelle'], { nom: 'La rivière cachée' }),
    c(['cristou', 'chandelle', 'cristou'], { nom: 'Le grand escalier', butin: 1 }),
    { genre: 'chef', qui: ['stalac'], nom: 'La salle du trône', avant: [['stalac', 'Mille ans que je pousse. Une goutte à la fois.'], ['stalac', 'Et PERSONNE ne dit jamais bravo !']], apres: [['stalac', 'Le Soleil s’est caché ici trois jours. Il m’a laissé un rayon.'], ['stalac', 'Il disait : « Je me lève chaque matin, et personne ne me dit bonjour. »'], ['pirouette', '…C’est vrai. Je ne lui ai jamais dit bonjour.'], ['comete', 'Il est remonté. Tout en haut, là où il neige.']] }] },
  { id: 'cimes', nom: 'Les Cimes blanches', etapes: [
    c(['bonhomme', 'sapinot'], { nom: 'Les premiers flocons', avant: [['bonhomme', 'Trois écharpes ! On m’a mis TROIS écharpes ! J’ai trop chaud !'], ['mousse', 'Un bonhomme de neige qui a trop chaud. On aura tout vu.']] }),
    c(['sapinot', 'sapinot'], { nom: 'Le bois givré' }),
    c(['bonhomme', 'bulot', 'sapinot'], { nom: 'La cascade gelée', butin: 1 }),
    { genre: 'choix', nom: 'Le refuge', avant: [['biscotte', 'Un feu, enfin ! On souffle un peu ?'], ['tempo', 'Et si, demain, on lui préparait une surprise, au Soleil ?']], options: [['Répéter la surprise', 'Une leçon pour un ami', { lecon: 1 }], ['Tricoter au coin du feu', 'Une tenue bien chaude', { objet: 'tenue' }]] },
    c(['bonhomme', 'chandelle', 'bonhomme'], { nom: 'La crête' }),
    c(['sapinot', 'bonhomme'], { nom: 'Le lac gelé', fort: 1, butin: 1 }),
    { genre: 'marchand', nom: 'La luge de Piquou', avant: [['piquou', 'Brrr ! J’ai mis mes affaires sur une luge. Regardez vite !']] },
    c(['sapinot', 'cristou', 'bonhomme'], { nom: 'Le passage du vent' }),
    c(['bonhomme', 'sapinot', 'bonhomme'], { nom: 'La dernière pente', butin: 1 }),
    { genre: 'chef', qui: ['frisson'], nom: 'Le sommet', avant: [['frisson', 'QUI marche sur mon toit ? Je dormais jusqu’au printemps !'], ['comete', 'Pardon. On cherche quelqu’un de très lumineux.']], apres: [['frisson', 'Il est passé en courant. Il m’a fait tomber un rayon sur le nez.'], ['frisson', 'Il n’est pas fâché, vous savez. Il est vexé.'], ['pirouette', 'Alors on sait quoi lui dire. En route pour les nuages !']] }] },
  { id: 'nuages', nom: 'Le Palais des Nuages', etapes: [
    c(['soupir', 'soupir'], { nom: 'La première marche', avant: [['soupir', 'Haaa… Il fait tout gris, dans ma tête.'], ['comete', 'Des petits soupirs. Il doit y en avoir un gros, pas loin.']] }),
    c(['reveil', 'soupir'], { nom: 'La cour des réveils', avant: [['reveil', 'Je sonne chaque matin, et le Soleil ne se lève PLUS ! Je suis épuisé !']] }),
    c(['reveil', 'sapinot', 'soupir'], { nom: 'Le jardin suspendu', butin: 1 }),
    { genre: 'choix', nom: 'La chambre vide', avant: [['mousse', 'Son lit n’est même pas défait. Il ne dort plus.'], ['biscotte', 'Il y a des dessins de nous, au mur. De tout le monde, en bas.']], options: [['Ajouter un dessin', 'Une leçon pour un ami', { lecon: 1 }], ['Emprunter un oreiller', 'Un porte-bonheur tout doux', { objet: 'bonheur' }]] },
    c(['soupir', 'reveil', 'soupir'], { nom: 'Le pont d’arc-en-ciel' }),
    { genre: 'chef', qui: ['grossoupir'], nom: 'Le Gros Soupir', avant: [['grossoupir', 'HAAAAAA… N’allez pas plus loin.'], ['grossoupir', 'Il a dit : « À quoi bon ? » Et je suis sorti. Énorme.']], apres: [['grossoupir', 'Pfffuit… Je me sens tout léger.'], ['grossoupir', 'Tenez, son dernier rayon. Rendez-le-lui en main propre.']] },
    { genre: 'marchand', nom: 'La montgolfière de Piquou', avant: [['piquou', 'Dernière boutique avant le Soleil ! Dites-lui bonjour de ma part.']] },
    c(['reveil', 'soupir', 'reveil'], { nom: 'L’escalier d’or' }),
    c(['soupir', 'reveil', 'bonhomme'], { nom: 'L’antichambre', fort: 1, butin: 1 }),
    { genre: 'chef', qui: ['soleil'], nom: 'Le balcon du ciel', avant: [['soleil', 'Allez-vous-en. Je ne me lève plus.'], ['pirouette', 'Soleil ! On te cherche depuis le Val !'], ['soleil', 'À quoi bon ? Personne ne regarde. Personne ne dit bonjour.'], ['biscotte', 'Bon. On va lui changer les idées.']], apres: [['soleil', 'Vous avez fait tout ce chemin… pour moi ?'], ['pirouette', 'Bonjour, Soleil.'], ['biscotte', 'Et merci pour les fraises.'], ['mousse', 'Merci pour les arcs-en-ciel.'], ['tempo', 'Merci pour les siestes au chaud.'], ['comete', 'Et merci de laisser la place aux étoiles, le soir.'], ['soleil', 'Je… Je crois que j’ai un rayon dans l’œil.'], ['soleil', 'Oh ! Mais quelle heure est-il ? Je suis en RETARD !']] }] },
];
export const N = 10, PLAN = CHAPITRES.flatMap((q, c) => q.etapes.map((e, n) => ({ ...e, c, n, combat: e.genre === 'combat' || e.genre === 'chef' }))); { let b = 0; for (const e of PLAN) { e.b = b; if (e.combat) b++; } }
export const etape = (c, n) => PLAN[c * N + n], COMBATS = PLAN.filter(e => e.combat).length;

/* ── L'équipe ── */
export const DURETES = [['Tranquille', .68], ['Normal', 1], ['Corsé', 1.5]];
const neuf = id => ({ pouvoirs: [], pris: [], rangs: {}, outil: null, tenue: null, bonheur: null, ult: 0 });
export const partieNeuve = (durete = 1) => ({ v: 2, durete, niveau: 1, xp: 0, noix: 0, equipe: ['pirouette'], heros: { pirouette: neuf() }, sac: [], fait: 0, ici: 0, defis: {}, calmes: 0, suite: 0, vu: {}, fini: 0, temps: 0 }); // fait : nombre d'étapes franchies
export const cap = n => n < 3 ? 100 : n < 6 ? 160 : 200; // expérience pour passer au niveau suivant
const NIV = 30;
// les nombres d'un ami : son niveau, plus ce qu'il porte
export function membre(P, id) {
  const H = HEROS[id], q = P.heros[id], n = P.niveau - 1, effets = {}; let force = H.force * (1 + .095 * n), pv = H.pv * (1 + .105 * n), vit = H.vit; for (const k of ['outil', 'tenue', 'bonheur']) { const o = OBJETS[q[k]]; if (!o) continue; force += o.force || 0; pv += o.sourire || 0; vit += o.vit || 0; for (const e of ['etoile', 'bulle', 'elan', 'garde', 'regen', 'premier', 'juste', 'soin', 'ultime', 'esquive', 'dur', 'rejoue', 'large']) if (o[e]) effets[e] = (effets[e] || 0) + o[e]; }
  const max = Math.round(pv); return { id, ...H, heros: true, force, vit, max, pv: max, niveau: P.niveau, pouvoirs: q.pouvoirs, rangs: q.rangs, ult: q.ult, effets, bulle: 0, e: {} };
}
// les Ronchons grandissent avec l'aventure ; leur nombre et celui des amis comptent aussi
const interp = (L, x) => { const i = Math.max(0, Math.min(L.length - 2, Math.floor(x))), u = Math.max(0, x - i); return L[i] + (L[i + 1] - L[i]) * u; };
const PV = [1.2, 2.2, 3.7, 5.4, 7.1, 8.8], FO = [2.2, 4.4, 6.4, 8.0, 9.3, 10.6];
export const echelle = b => ({ pv: interp(PV, b / COMBATS * 5), force: interp(FO, b / COMBATS * 5) });
export function adversaires(P, e, defi = false) { const b = defi ? Math.max(e.b, Math.min(COMBATS + 6, (P.niveau - 1) * 2)) : e.b, k = echelle(b), n = defi ? 3 : P.equipe.length, a = [0, .62, .85, 1][n], doux = 1 - Math.min(.5, P.suite * .12); return e.qui.map((id, i) => ({ id, pv: k.pv * (1 + doux) / 2 * a * (defi ? 1.25 : 1) * (e.qui.length === 1 && e.genre === 'combat' ? 1.25 : 1), force: k.force * (n === 1 ? .8 : n === 2 ? .9 : 1) * (defi ? 1.15 : 1) * doux, fort: e.fort && !i ? 1.6 : 1 })); }
export const combattre = (P, e, defi, hasard) => new Combat(P.equipe.map(id => membre(P, id)), adversaires(P, e, defi), { dur: DURETES[P.durete][1], hasard });

/* ── Ce qu'on gagne ── */
export function rejoindre(P, id) { if (P.heros[id]) return false; P.heros[id] = neuf(); if (P.equipe.length < 3) P.equipe.push(id); else P.equipe[2] = id; const p = { biscotte: 'biscuit', mousse: 'cocon', tempo: 'marche', comete: 'filante' }[id]; if (p) apprendre(P, id, p); return true; }
export function apprendre(P, id, g) { const q = P.heros[id]; if (q.pris.includes(g)) q.rangs[g] = Math.min(3, (q.rangs[g] || 1) + 1); else { q.pris.push(g); q.rangs[g] = 1; } if (!q.pouvoirs.includes(g) && q.pouvoirs.length < PLACES) q.pouvoirs.push(g); return q.pouvoirs.includes(g); }
// trois propositions : des pouvoirs nouveaux, et parfois un pouvoir déjà connu qui grandit
export function proposer(P, id, hasard = Math.random) { const q = P.heros[id], mel = l => l.map(g => [hasard(), g]).sort((a, b) => a[0] - b[0]).map(a => a[1]), neufs = mel(POUVOIRS[id].filter(g => !q.pris.includes(g))), forts = mel(q.pris.filter(g => (q.rangs[g] || 1) < 3)); const k = forts.length && q.pris.length > 1 ? 1 : 0; return [...neufs.slice(0, 3 - k), ...forts].slice(0, 3); }
// trois objets ; rang : le pays où l'on est
export function butin(P, rang, genre, hasard = Math.random) { const a = new Set([...P.sac, ...Object.values(P.heros).flatMap(q => [q.outil, q.tenue, q.bonheur])]), L = Object.keys(OBJETS).filter(id => { const o = OBJETS[id]; return (!genre || o.genre === genre) && (o.genre !== 'outil' || P.heros[o.pour]) && o.rang <= rang && o.rang >= rang - 1 && !(o.genre === 'outil' && OBJETS[P.heros[o.pour].outil]?.rang >= o.rang) && !a.has(id); }).map(id => [hasard() + (OBJETS[id].rang === rang ? .5 : 0) + (OBJETS[id].genre === 'outil' ? .12 : 0), id]).sort((x, y) => y[0] - x[0]).map(x => x[1]); return L.slice(0, 3); }
export function rayon(P, rang) { const L = []; for (const id in P.heros) { const o = `${id}-${rang}`, q = P.heros[id]; if ((OBJETS[q.outil]?.rang ?? -1) < rang && !P.sac.includes(o)) L.push(o); } for (const g of ['tenue', 'bonheur']) for (const k in OBJETS) if (OBJETS[k].genre === g && OBJETS[k].rang === rang && !P.sac.includes(k) && !Object.values(P.heros).some(q => q[g] === k)) L.push(k); return [...L, 'lecon']; } // ce que vend Piquou
export const cout = id => id === 'lecon' ? null : prix(id), coutLecon = c => LECON[c];
export function porter(P, id, objet) { const o = OBJETS[objet], q = P.heros[id]; if (o.pour && o.pour !== id) return false; const i = P.sac.indexOf(objet); if (i < 0) return false; P.sac.splice(i, 1); if (q[o.genre]) P.sac.push(q[o.genre]); q[o.genre] = objet; return true; }
export function ranger(P, id, genre) { const q = P.heros[id]; if (q[genre]) { P.sac.push(q[genre]); q[genre] = null; } }
// une victoire : rend { xp, noix, niveaux, eleves } ; eleves : qui apprend un pouvoir
export function gagner(P, e, defi = false) {
  const xp = defi ? 60 : e.genre === 'chef' ? 200 : 100, noix = Math.round((14 + e.b * 2.6) * (e.genre === 'chef' ? 2.4 : 1) * (defi ? .6 : 1)); P.xp += xp; P.noix += noix; P.calmes += e.qui.length; P.suite = 0; let niveaux = 0; const eleves = [];
  while (P.niveau < NIV && P.xp >= cap(P.niveau)) { P.xp -= cap(P.niveau); P.niveau++; niveaux++; const L = Object.keys(P.heros).filter(id => !eleves.includes(id)); if (L.length) eleves.push(L.reduce((a, b) => points(P, b) < points(P, a) ? b : a)); } return { xp, noix, niveaux, eleves };
}
const points = (P, id) => Object.values(P.heros[id].rangs).reduce((s, r) => s + r, 0) + (P.equipe.includes(id) ? 0 : .5);
export function franchir(P, e) { const k = e.c * N + e.n; if (k === P.fait) { P.fait++; return true; } return false; }

/* ── Sauvegarde ── */
const CLE = 'ouste:partie';
export const sauver = (P, S = localStorage) => { try { S.setItem(CLE, JSON.stringify(P)); } catch { /* stockage indisponible */ } };
export const reprendre = (S = globalThis.localStorage) => { try { const P = JSON.parse(S.getItem(CLE)); return P?.v === 2 && P.equipe.length && P.equipe.every(id => HEROS[id] && P.heros[id]) ? { ...partieNeuve(), ...P } : null; } catch { return null; } };
export const poids = g => GESTES[g].k || 0;
