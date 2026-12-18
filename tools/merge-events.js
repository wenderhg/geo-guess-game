// Merges the fact-checked event files into data/events.js and runs automatic checks.
// usage: node merge-events.js <dir with *.verified.json> <repo root>
const fs = require('fs');
const path = require('path');
const [dir, root] = process.argv.slice(2);
global.window = {};
require(path.resolve(root, 'data/countries.js'));
const C = window.COUNTRIES;
const BY = Object.fromEntries(C.map(c => [c.id, c]));
const pool = C.filter(c => c.un || ['PSE', 'VAT', 'UNK', 'TWN', 'ESH'].includes(c.id));

const all = {};
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.verified.json'))) Object.assign(all, JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));

const problems = [];
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const seenText = {};
for (const c of pool) {
  const evs = all[c.id];
  if (!evs || evs.length < 2) { problems.push(`${c.id}: fewer than 2 events`); continue; }
  for (const e of evs) {
    if (typeof e.year !== 'number' || typeof e.text !== 'string') problems.push(`${c.id}: bad event ${JSON.stringify(e)}`);
    const t = norm(e.text);
    // the answer must not be in the text
    const giveaways = [c.name, ...c.capital].filter(Boolean).map(norm);
    for (const g of giveaways) if (t.includes(g)) problems.push(`${c.id}: text names "${g}": ${e.text}`);
    const k = t.replace(/[^a-z]/g, '');
    if (seenText[k]) problems.push(`${c.id}: same text as ${seenText[k]}: ${e.text}`);
    seenText[k] = c.id;
  }
}
for (const id in all) if (!BY[id]) problems.push(`${id}: unknown country code`);
if (problems.length) { console.log(problems.join('\n')); process.exitCode = 1; }

const ids = Object.keys(all).sort();
const out = '// Historical events per country (ISO3). Written and then fact-checked by separate reviewers.\n' +
  'window.EVENTS = {\n' + ids.map(id => `  ${id}: ${JSON.stringify(all[id])},`).join('\n') + '\n};\n';
fs.writeFileSync(path.resolve(root, 'data/events.js'), out);
console.log(`countries ${ids.length}, events ${ids.reduce((n, id) => n + all[id].length, 0)}`);
