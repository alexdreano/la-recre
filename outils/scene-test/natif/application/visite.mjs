// Pose visite.js dans natif/www (jamais dans le dépôt ni dans une application envoyée) :  node visite.mjs
import { readFileSync, writeFileSync, readdirSync, cpSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const ICI = dirname(fileURLToPath(import.meta.url)), W = join(ICI, '../../../../natif/www'); cpSync(join(ICI, 'visite.js'), join(W, 'visite.js')); let n = 0;
for (const f of readdirSync(W, { recursive: true })) if (f.endsWith('.html') && f !== 'index.html') { const t = readFileSync(join(W, f), 'utf8'), a = '../'.repeat(f.split(/[\\/]/).length - 1); writeFileSync(join(W, f), t.replace(/<head>/, `<head>\n<script src="${a}visite.js"></script>`)); n++; } console.log(`visite posée dans ${n} pages`);
