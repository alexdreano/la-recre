// La file des travaux de fond : n'importe quelle session y ajoute, l'agent du cloud y prend. Mode d'emploi : LISEZMOI.md, à côté.
//   node outils/fond/file.mjs                                     ce qui attend, ce qui tourne, les questions
//   node outils/fond/file.mjs lire 040                            un travail en entier, avec ses notes
//   node outils/fond/file.mjs ajouter "Titre" [--urgent] < texte  dépose un travail (le texte sur l'entrée standard)
//   node outils/fond/file.mjs question "Titre" < texte            ce que seul l'utilisateur peut décider
//   node outils/fond/file.mjs reponse "Titre"                     retire une question réglée
// Pour l'agent : prendre (code 3 : un autre passage travaille), battre "étape", noter < texte, finir < bilan, liberer
// Tout vit sur la branche claude/file, jamais dans la copie de travail : on peut s'en servir au milieu de n'importe quoi.
import { execFileSync } from 'node:child_process'; import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { dirname, join } from 'node:path';

const BRANCHE = 'claude/file', PERIME = 60, [cmd = 'liste', ...reste] = process.argv.slice(2), drapeaux = reste.filter(a => a.startsWith('--')), [mot = ''] = reste.filter(a => !a.startsWith('--'));
const git = (a, d = process.cwd()) => execFileSync('git', a, { cwd: d, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
class Fin extends Error { constructor(texte, code) { super(texte); this.code = code; } }
const fin = (texte, code = 1) => { throw new Fin(texte, code); }, // une erreur et non une sortie : la copie temporaire est toujours retirée
  heure = () => new Date().toISOString().slice(0, 16) + 'Z', minutes = t => (Date.now() - Date.parse(t)) / 6e4;
const entree = () => { if (process.stdin.isTTY) return ''; try { return readFileSync(0, 'utf8').trim(); } catch { return ''; } };
const MOI = join(git(['rev-parse', '--path-format=absolute', '--git-common-dir']), 'fond-passage'), moi = () => existsSync(MOI) ? readFileSync(MOI, 'utf8') : '';

// ouvre la branche à part, laisse `f` la lire ou la changer, puis envoie. Refusé parce qu'un autre a envoyé avant : tout est refait sur la version à jour
function avec(f, message) {
  for (let essai = 0; essai < 6; essai++) {
    git(['fetch', '-q', 'origin', `+refs/heads/${BRANCHE}:refs/remotes/origin/${BRANCHE}`]); const d = mkdtempSync(join(tmpdir(), 'file-')); git(['worktree', 'add', '-q', '--detach', d, `origin/${BRANCHE}`]);
    try {
      const r = f(d); if (!message) return r; git(['add', '-A'], d); if (!git(['status', '--porcelain'], d)) return r;
      git(['commit', '-q', '-m', `${typeof message === 'function' ? message(r) : message} [skip ci]\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`], d);
      try { git(['push', '-q', 'origin', `HEAD:refs/heads/${BRANCHE}`], d); return r; } catch (e) { const t = String(e.stderr); if (!/rejected|fetch first|non-fast-forward|cannot lock ref/.test(t) || /403|denied|protected/i.test(t)) fin('✗ envoi refusé : ' + t.trim(), 2); }
    } finally { git(['worktree', 'remove', '--force', d]); rmSync(d, { recursive: true, force: true }); }
  }
  fin('✗ la file change sans arrêt : réessayer', 2);
}
const liste = (d, q) => existsSync(join(d, q)) ? readdirSync(join(d, q)).filter(f => f.endsWith('.md')).sort() : [], json = (d, f) => existsSync(join(d, f)) ? JSON.parse(readFileSync(join(d, f), 'utf8')) : null;
const ecrire = (d, f, o) => { mkdirSync(dirname(join(d, f)), { recursive: true }); writeFileSync(join(d, f), typeof o === 'string' ? o : JSON.stringify(o, null, 1) + '\n'); }, titre = (d, f) => readFileSync(join(d, f), 'utf8').split('\n')[0].replace(/^#\s*/, '');
const ajoute = (d, f, t) => ecrire(d, f, readFileSync(join(d, f), 'utf8').trimEnd() + '\n\n' + t + '\n'), numero = f => parseInt(f, 10);
const nom = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).replace(/-$/, '');

// l'ordre : les urgents (moins de 10), puis une révision par jour, puis la file ; file vide, les révisions à la suite
function suivant(d) {
  const f = liste(d, 'a-faire'), b = liste(d, 'en-boucle'), faites = json(d, 'revisions.json') || {}, ancienne = b.sort((x, y) => (faites[x] || '').localeCompare(faites[y] || ''))[0], derniere = Object.values(faites).sort().pop();
  if (f[0] && numero(f[0]) < 10) return 'a-faire/' + f[0];
  if (ancienne && (!f.length || !derniere || minutes(derniere) > 1440)) return 'en-boucle/' + ancienne;
  return f[0] ? 'a-faire/' + f[0] : null;
}
// le passage en cours est-il bien le mien ? sinon il a été repris par un autre
function verrou(d) { const v = json(d, 'EN-COURS.json'); if (!v || v.passage !== moi()) fin('✗ ce passage n\'a plus le verrou : s\'arrêter là, sans rien pousser d\'autre', 3); return v; }

const CMD = {
  liste: () => avec(d => {
    const v = json(d, 'EN-COURS.json'), q = readFileSync(join(d, 'QUESTIONS.md'), 'utf8').split('\n').filter(l => l.startsWith('## ')); console.log(v ? `En cours : ${v.travail}, ${v.etape} (signe de vie il y a ${Math.round(minutes(v.vu))} min)` : 'Aucun passage en cours'); const s = suivant(d); if (!v && s) console.log('Prochain : ' + s);
    for (const [k, t] of [['a-faire', 'À faire'], ['en-boucle', 'Révisions, une par jour']]) { console.log(`\n${t}`); for (const f of liste(d, k)) console.log(`  ${f.slice(0, -3)} · ${titre(d, k + '/' + f)}`); }
    console.log('\nQuestions pour l\'utilisateur' + (q.length ? '' : ' : aucune')); for (const l of q) console.log('  ' + l.slice(3));
    const p = liste(d, 'fait'); console.log(`\nFinis : ${p.length}`); for (const f of p.slice(-5)) console.log('  ' + f.slice(0, -3));
  }),
  lire: () => avec(d => { if (mot.toLowerCase() === 'questions') return console.log(readFileSync(join(d, 'QUESTIONS.md'), 'utf8')); for (const k of ['a-faire', 'en-boucle', 'fait']) { const f = liste(d, k).find(f => f.startsWith(mot)); if (mot && f) return console.log(`(${k}/${f})\n` + readFileSync(join(d, k, f), 'utf8')); } fin(`✗ rien ne commence par « ${mot} »`); }),
  ajouter: () => {
    const t = entree(); if (!mot || t.length < 80) fin('✗ il faut un titre, et sur l\'entrée standard un texte qui tient seul : le but, les dossiers permis, ce qui ne doit pas bouger, comment savoir que c\'est fini'); if (!nom(mot)) fin('✗ titre sans lettre ni chiffre');
    const f = avec(d => { const pris = [...liste(d, 'a-faire'), ...liste(d, 'fait')].map(numero), n = drapeaux.includes('--urgent') ? [1, 2, 3, 4, 5, 6, 7, 8, 9].find(i => !liste(d, 'a-faire').some(f => numero(f) === i)) : Math.floor(Math.max(0, ...pris) / 10) * 10 + 10; if (!n) fin('✗ déjà neuf urgences : en finir une d\'abord'); const f = `${String(n).padStart(3, '0')}-${nom(mot)}.md`; ecrire(d, 'a-faire/' + f, `# ${mot}\n\n${t}\n`); return f; }, f => 'File : ajout de ' + f); console.log('✓ déposé : ' + f);
  },
  question: () => { const t = entree(); if (!mot) fin('✗ il faut un titre'); avec(d => { if (!readFileSync(join(d, 'QUESTIONS.md'), 'utf8').split('\n').includes('## ' + mot)) ajoute(d, 'QUESTIONS.md', `## ${mot}\n\n${t}`); }, 'File : une question'); console.log('✓ question notée'); },
  reponse: () => { avec(d => { const p = readFileSync(join(d, 'QUESTIONS.md'), 'utf8').split(/\n(?=## )/), r = p.filter(b => b.split('\n')[0] !== '## ' + mot); if (r.length === p.length) fin('✗ aucune question de ce titre'); ecrire(d, 'QUESTIONS.md', r.join('\n').trimEnd() + '\n'); }, 'File : question réglée'); console.log('✓ question retirée'); },
  prendre: () => {
    const id = moi() || Math.random().toString(36).slice(2, 10), r = avec(d => { const v = json(d, 'EN-COURS.json'); if (v && v.passage !== id && minutes(v.vu) < PERIME) return { occupe: v }; const t = suivant(d); if (!t) return { vide: 1 }; ecrire(d, 'EN-COURS.json', { passage: id, travail: t, etape: 'début', depuis: heure(), vu: new Date().toISOString() }); return { t, texte: readFileSync(join(d, t), 'utf8') }; }, r => 'File : passage sur ' + r.t);
    if (r.occupe) fin(`Un autre passage travaille sur ${r.occupe.travail} : s'arrêter là.`, 3); if (r.vide) fin('File vide.', 4); writeFileSync(MOI, id); console.log(`✓ à toi : ${r.t}\n\n${r.texte}`);
  },
  battre: () => { avec(d => { const v = verrou(d); ecrire(d, 'EN-COURS.json', { ...v, etape: mot || v.etape, vu: new Date().toISOString() }); }, 'File : signe de vie'); console.log('✓'); },
  noter: () => { const t = entree(); if (!t) fin('✗ rien à noter'); avec(d => { const v = verrou(d); ajoute(d, v.travail, `**Note du ${heure()}.** ${t}`); ecrire(d, 'EN-COURS.json', { ...v, vu: new Date().toISOString() }); }, 'File : une note'); console.log('✓ noté'); },
  finir: () => {
    const t = entree(); if (t.length < 40) fin('✗ il faut un bilan : fait, vérifié, pas pu être vérifié, choix pris');
    const r = avec(d => { const { travail: w } = verrou(d), [k, f] = w.split('/'); if (k === 'en-boucle') { ecrire(d, 'revisions.json', { ...json(d, 'revisions.json'), [f]: new Date().toISOString() }); ajoute(d, 'JOURNAL.md', `## ${f.slice(0, -3)}, ${heure()}\n\n${t}`); } else { ajoute(d, w, `## Bilan, ${heure()}\n\n${t}`); mkdirSync(join(d, 'fait'), { recursive: true }); renameSync(join(d, w), join(d, 'fait', f)); } rmSync(join(d, 'EN-COURS.json')); return w; }, w => 'File : fini, ' + w); rmSync(MOI, { force: true }); console.log('✓ fini : ' + r);
  },
  liberer: () => { avec(d => { verrou(d); rmSync(join(d, 'EN-COURS.json')); }, 'File : passage terminé'); rmSync(MOI, { force: true }); console.log('✓ place libre'); },
};
try { if (!Object.hasOwn(CMD, cmd)) fin(`✗ « ${cmd} » inconnu : ${Object.keys(CMD).join(', ')}`); CMD[cmd](); } catch (e) { console.log(e instanceof Fin ? e.message : '✗ ' + String(e.stderr || e.message).trim()); process.exitCode = e instanceof Fin ? e.code : 2; }
