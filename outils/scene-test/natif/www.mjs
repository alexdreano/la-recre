// Réunit dans un dossier la page de Paf et ce qu'elle demande, pour les applications d'essai :  node www.mjs dossier
import { readFileSync, cpSync, existsSync, rmSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '../../..'), S = process.argv[2]; if (!S) throw new Error('dossier ?'); rmSync(S, { recursive: true, force: true }); const H = JSON.parse(readFileSync(join(R, 'hors-ligne.json'), 'utf8'));
for (const [f] of [...H.jeux.paf, ...H.commun]) { const d = f.endsWith('/') ? f + 'index.html' : f; if (/^(games\/paf\/|commun\/)/.test(f) && !/rapier/.test(f) && (!f.endsWith('.m4a') || /mer\b/.test(f)) && existsSync(join(R, d))) cpSync(join(R, d), join(S, d)); }
cpSync(join(dirname(fileURLToPath(import.meta.url)), 'robot.js'), join(S, 'robot.js'));
