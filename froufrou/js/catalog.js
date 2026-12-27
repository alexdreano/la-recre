import { CLOTHES } from './clothes.js';
import { CLOTHES2 } from './clothes2.js';
import { ACCESSORIES } from './accessories.js';
import { ACCESSORIES2 } from './accessories2.js';
const parse = s => Object.fromEntries((s || '').split(' ').filter(Boolean).map(t => [t.slice(0, -1), +t.slice(-1)]));
export const ITEMS = [...CLOTHES, ...CLOTHES2, ...ACCESSORIES, ...ACCESSORIES2].map(i => ({ ...i, key: i.cat + ':' + i.id, th: parse(i.th), pat: i.pat || 'uni' }));
export const byKey = Object.fromEntries(ITEMS.map(i => [i.key, i]));
export const ofCat = c => ITEMS.filter(i => i.cat === c);
