// Vérifie que la recherche trouve ce qu'un joueur taperait, fautes comprises : node outils/essai-recherche.mjs [mot à essayer]
import { readFileSync } from 'node:fs';
import { chercher } from '../portail/recherche.js';
const P = JSON.parse(readFileSync(new URL('../projets.json', import.meta.url), 'utf8')), idDe = p => p.lien.replace(/^games\/|\/$/g, ''), noms = q => chercher(q, P).map(r => idDe(r.p));
if (process.argv[2]) { for (const r of chercher(process.argv.slice(2).join(' '), P)) console.log(r.note.toFixed(2), r.p.titre); process.exit(); }
// mot tapé : jeu attendu en premier (ou dans les trois premiers avec ~)
const T = `paf paf|tennis paf|tenis paf|tenniss paf|padel paf|padle paf|padelle paf|paddel paf|raquete paf|rakette paf|ping pong paf|pingpong paf|sport ~paf|balle ~paf|jeu de balle ~paf|badmington paf
chat chut|chats chut|chaton chut|biscuit chut|biscui chut|cookie chut|voleur chut|silance chut|chutt chut|squateur chut
pizza miam|piza miam|crepe miam|crèpes miam|cuisine ~miam|cuizine ~miam|resto ~miam|koala miam|patisserie ~miam
avion zou|avoin zou|avion en papier zou|voler ~zou|planner zou|origami zou
pompier ouf|pompiers ouf|ponpier ouf|camion ~ouf|incendie ouf|feu ~ouf|sauver ~ouf|dragon ouf
plateau oups|serveur oups|equilibre ~oups|melon oups
mario ~hop|plateforme hop|platforme hop|champignon hop|champinion hop|etoiles ~hop|lapin ~hop
voiture vroum|voitur vroum|kart vroum|quart vroum|karting vroum|course vroum|course de voiture vroum|formule 1 vroum|renar vroum|bolide vroum
snake gloups|serpent gloups|chenile gloups|papillon gloups|papiyon gloups|jardin ~gloups
tour badaboum|empiler badaboum|vache badaboum|jenga badaboum|tetris badaboum|badabom badaboum|empilé badaboum
flipper ding|fliper ding|pinball ding|fete foraine ding|manège ~ding
bulle pop|bulles de savon pop|buble pop|bubble shooter pop|canard ~pop
peinture ~splatch|colorier ~splatch|couleur ~splatch|splash splatch|dessin ~splatch|paintball ~splatch
grenouille plouf|grenouile plouf|grenouye plouf|nenufar plouf|nénuphar plouf|frogger plouf
habiller froufrou|abiller froufrou|robe froufrou|princesse froufrou|poupee froufrou|mode froufrou|deguisement froufrou|coiffure froufrou
tofu tofu|couic tofu|kouic tofu|couteau tofu|couto tofu|esquiver tofu|petit tofu tofu
skate patatras|sk8 ~|skateboard patatras|skatebord patatras|planche à roulettes patatras|trotinette patatras|patatra patatras
musique ~tralala|musik ~tralala|rythme ~tralala|ritme ~tralala|piano tralala|xylophone tralala|guitar hero tralala|chanson tralala
scritch scritch|dessiner scritch|dessain scritch|crayon scritch|creyon scritch|peinture scritch|gouache scritch|coloriage scritch|tableau noir scritch|cameleon ~scritch
cling cling|bille cling|billes cling|circuit de billes cling|rail cling|domino cling|construire ~cling|toboggan cling|ecureuil cling
psst psst|enigme psst|enigmes psst|énygme psst|mystere psst|mistere psst|escape game psst|devinette psst|cadenas psst|casse tete ~psst|coffre psst
fonce fonce|autruche fonce|otruche fonce|courir ~fonce|marche ~fonce|lama fonce|pasteque ~fonce|sans fin ~fonce
ouste ouste|rpg ouste|ronchon ouste|tour par tour ~ouste|dodo dodo|dormir ~dodo|berceuse dodo|bebe dodo|doudou dodo|pyjama ~dodo|bain dodo|nounou dodo
animaux ~|noel ~|zen ~|réfléchir ~`.split(/[\n|]/).map(l => { const i = l.lastIndexOf(' '); return [l.slice(0, i), l.slice(i + 1)]; });
const rien = ['zzzzzz', 'qsdfgh', 'ordinateur portable', 'xkcdwq'], ko = [];
for (const [q, a] of T) { const N = noms(q); if (a === '~') continue; const [large, id] = a[0] === '~' ? [true, a.slice(1)] : [false, a]; if (!(large ? N.slice(0, 4).includes(id) : N[0] === id)) ko.push(`« ${q} » : attendu ${a}, trouvé ${N.slice(0, 5).join(', ') || 'rien'}`); }
for (const q of rien) if (noms(q).length) ko.push(`« ${q} » ne devrait rien trouver : ${noms(q).join(', ')}`);
for (const p of P) { const id = idDe(p); if (noms(p.titre)[0] !== id) ko.push(`« ${p.titre} » ne trouve pas son jeu en premier`); }
console.log(ko.length ? ko.map(k => '✗ ' + k).join('\n') : `✓ ${T.length + rien.length + P.length} recherches justes`); process.exit(ko.length ? 1 : 0);
