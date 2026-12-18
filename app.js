/* Globe Guess — static geography guessing game. No build step, no dependencies. */
(() => {
'use strict';

const ALL = window.COUNTRIES;
const BY_ID = Object.fromEntries(ALL.map(c => [c.id, c]));
// Partially recognised states that most people count as countries.
const EXTRA_COUNTRIES = new Set(['PSE', 'VAT', 'UNK', 'TWN', 'ESH']);

const COLOR_HEX = { red: '#e53935', orange: '#fb8c00', yellow: '#fdd835', green: '#2e9e48', blue: '#1e6fe0', white: '#ffffff', black: '#222222', brown: '#7b4a2e', purple: '#8e24aa' };
const BASIC_COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'white', 'black'];
const PLAYER_COLORS = ['#ff5470', '#2ec4b6', '#ffb703', '#7b5cff', '#118ab2', '#06d6a0', '#ef476f', '#8338ec'];
const CONTINENTS = ['Africa', 'Asia', 'Europe', 'North America', 'Central America', 'South America', 'Oceania', 'Antarctica'];
const EVENTS = window.EVENTS || {};
const fmtYear = y => (y < 0 ? `${-y} BCE` : String(y));

// Shown as a bonus after a right answer. Flag facts in them are true.
const JOKES = [
  "Why did the flag win the race? It had pole position!",
  "What do you call a flag that tells jokes? A pun-nant.",
  "How do flags say hello? With a big wave, of course.",
  "What's a flag's favorite day of the week? Fly-day!",
  "I tried to tell a flag joke, but it didn't fly.",
  "Why are flagpoles bad at hide and seek? They always stand out.",
  "What's a flag's favorite exercise? Pole-ups.",
  "Why did the student bring a flag to the exam? To show their true colors.",
  "Old flags never die. They just fade away.",
  "What did one flag say to the other? Nothing. It just waved.",
  "Why do flags make great friends? They always wave back.",
  "What do you call a flag on a day with no wind? Totally hung up.",
  "Why did the flag get a promotion? It always rose to the top.",
  "What music do flags like best? Anything with a good wave.",
  "Why don't flags ever finish arguments? They just wave them off.",
  "I'd tell you a joke about vexillology (the study of flags), but only true flag fans would get it.",
  "Why was the flag never lonely? It always had a pole to lean on.",
  "What do flags eat for breakfast? Ban-ana pancakes.",
  "Why did the flag go to the doctor? It was feeling a little run-down.",
  "Why did the flag love the beach? Great breeze, zero wrinkles.",
  "What's a flag's favorite game? Capture the... oh wait.",
  "Why did the flag sit out the game? It was all flagged out.",
  "Nepal's flag isn't a rectangle. It just likes to stand out from the crowd.",
  "Switzerland's flag is square, with a white cross. A big plus!",
  "Paraguay's flag has a different emblem on each side. Every story has two sides!",
  "Cyprus put its own map on its flag. Never getting lost again!",
  "Brazil's flag shows the starry sky over Rio de Janeiro. Talk about starry-eyed!",
  "Japan's flag is a red circle on white. Minimalism level: expert.",
  "Canada's flag has a maple leaf. A really sweet design.",
  "Lebanon's flag has a cedar tree. Deeply rooted in tradition!",
  "Kiribati's flag has a frigatebird over a rising sun. The early bird gets the flag!",
  "Mexico's flag has an eagle on a cactus. Prickly seat, great view.",
  "Uganda's flag has a crested crane on it. Feathered and fabulous!",
  "Bhutan's flag has a dragon on it. Hot design!",
  "The Vatican's flag is square too. Small country, neat corners.",
  "Why did the flag never get lost at sea? It followed the stars.",
  "A flag walked into a room and everyone stood up. Best entrance ever.",
  "Why was the flag so good at its job? It never let anyone down... except at sunset.",
  "Why don't flags ever get bored? There's always something to wave about.",
  "A flag got a compliment and blushed. Now it's mostly red.",
];
let jokeBag = [];
const nextJoke = () => { if (!jokeBag.length) jokeBag = shuffle(JOKES); return jokeBag.pop(); };

const TYPES = {
  flag:       { emo: '🏳️', name: 'Flag → Country', desc: 'See a flag, name the country' },
  pickflag:   { emo: '🎌', name: 'Country → Flag', desc: 'Find the right flag' },
  capital:    { emo: '🏛️', name: 'Capitals', desc: 'Capital ↔ country' },
  population: { emo: '👥', name: 'Population', desc: 'How many people live there?' },
  colors:     { emo: '🎨', name: 'Flag colors', desc: 'Which colors are on the flag?' },
  map:        { emo: '🗺️', name: 'On the map', desc: 'Where is it in the world?' },
  neighbors:  { emo: '🤝', name: 'Neighbors', desc: 'Who shares a border?' },
  continent:  { emo: '🌎', name: 'Continent', desc: 'Which part of the world?' },
  history:    { emo: '🏺', name: 'History', desc: 'Events and where they belong' },
};

// ---------- small helpers ----------
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const flagUrl = c => `flags/${c.cc}.svg`;
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/^the\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();
function lev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
function matches(input, accepted) {
  const x = norm(input);
  if (!x) return false;
  return accepted.some(a => {
    const y = norm(a);
    if (!y) return false;
    if (x === y) return true;
    const tol = y.length <= 4 ? 0 : y.length <= 8 ? 1 : 2;
    return lev(x, y) <= tol;
  });
}
function fmtPop(n) {
  if (n >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, '') + ' billion';
  if (n >= 1e7) return Math.round(n / 1e6) + ' million';
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + ' million';
  if (n >= 1e4) return Math.round(n / 1e3) + ' thousand';
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + ' thousand';
  return String(n);
}
const fmtArea = a => a >= 10 ? Math.round(a).toLocaleString('en') + ' km²' : a + ' km²';
const swatch = (col, sm) => `<span class="sw${sm ? ' sm' : ''}" style="background:${COLOR_HEX[col]}" title="${col}"></span>`;
const cap = s => s[0].toUpperCase() + s.slice(1);

// ---------- storage ----------
const store = {
  get(k, d, s = localStorage) { try { const v = s.getItem('gg_' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v, s = localStorage) { try { s.setItem('gg_' + k, JSON.stringify(v)); } catch { } },
};
const settings = Object.assign({
  players: ['Player 1'],
  types: Object.keys(TYPES),
  mode: 'choice',   // choice | type | host
  pool: 'countries',
  rounds: 10,
  timer: 0,
}, store.get('settings', {}));
// session = what was seen in this browser tab
let session = store.get('session', { seen: [] }, sessionStorage);
const saveSession = () => { store.set('session', session, sessionStorage); updateSeenCount(); };

// ---------- game state ----------
let game = null;
let timerHandle = null;

function pool() {
  return ALL.filter(c => settings.pool === 'all' || c.un || EXTRA_COUNTRIES.has(c.id));
}

// ---------- maps ----------
let worldReady = false;
function ensureWorld() {
  if (worldReady) return;
  const g = $('#worldBase');
  let html = `<path d="${window.WORLD.extra}"/>`;
  for (const id in window.WORLD.shapes) html += `<path d="${window.WORLD.shapes[id]}"/>`;
  g.innerHTML = html;
  worldReady = true;
}
const bboxCache = {};
function bbox(c) {
  if (bboxCache[c.id]) return bboxCache[c.id];
  let b = { x: c.xy[0] - 2, y: c.xy[1] - 2, width: 4, height: 4 };
  if (c.shape) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('style', 'position:absolute;visibility:hidden;width:0;height:0');
    svg.innerHTML = `<path d="${window.WORLD.shapes[c.id]}"/>`;
    document.body.appendChild(svg);
    const r = svg.firstChild.getBBox();
    svg.remove();
    // shapes with far-away overseas parts: fall back to the main centroid
    if (r.width < 420) b = { x: r.x, y: r.y, width: r.width, height: r.height };
    else b = { x: c.xy[0] - 60, y: c.xy[1] - 40, width: 120, height: 80 };
  }
  return (bboxCache[c.id] = b);
}
/** opts.zoom: frame the country; opts.ring: always draw a circle around it */
function mapSvg(c, opts = {}) {
  ensureWorld();
  const W = window.WORLD.w, H = window.WORLD.h;
  let vb = [0, 0, W, H];
  if (opts.zoom && c) {
    const b = bbox(c);
    const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
    let w = Math.max(b.width * 2.6, b.height * 2.6 * W / H, 150);
    w = Math.min(w, W);
    const h = w * H / W;
    vb = [Math.max(0, Math.min(W - w, cx - w / 2)), Math.max(0, Math.min(H - h, cy - h / 2)), w, h];
  }
  const scale = vb[2] / W;
  let target = '';
  if (c) {
    if (c.shape) target += `<path class="target" d="${window.WORLD.shapes[c.id]}"/>`;
    const b = bbox(c);
    const small = Math.max(b.width, b.height) / scale < 28;
    if (opts.ring || small || !c.shape) {
      const r = Math.max(Math.max(b.width, b.height) / 2 + 6 * scale, (opts.zoom ? 12 : 24) * scale);
      const [x, y] = c.shape && b.width < 420 ? [b.x + b.width / 2, b.y + b.height / 2] : c.xy;
      target += `<circle class="ring" cx="${x}" cy="${y}" r="${r}" style="stroke-width:${(opts.zoom ? 2.5 : 5) * scale}"/>`;
      if (!c.shape) target += `<circle class="target" cx="${c.xy[0]}" cy="${c.xy[1]}" r="${3 * scale}"/>`;
    }
  }
  return `<svg class="map ${opts.cls || ''}" viewBox="${vb.join(' ')}" xmlns="http://www.w3.org/2000/svg">
    <path class="sphere" d="${window.WORLD.sphere}"/><use href="#worldBase"/>${target}</svg>`;
}

// ---------- question building ----------
function others(c, n, ok = () => true, sameContinentFirst = true) {
  const cand = shuffle(pool().filter(o => o.id !== c.id && ok(o)));
  const near = cand.filter(o => o.continent === c.continent);
  const far = cand.filter(o => o.continent !== c.continent);
  const res = [];
  // mix: mostly same continent (harder), one from elsewhere
  const nNear = sameContinentFirst ? Math.min(near.length, n - 1) : 0;
  res.push(...near.slice(0, nNear));
  for (const o of [...far, ...near.slice(nNear)]) { if (res.length >= n) break; res.push(o); }
  return res.slice(0, n);
}
const eligible = {
  flag: () => true,
  pickflag: () => true,
  capital: c => c.capital.length > 0,
  population: c => c.pop > 0,
  colors: c => c.colors.length > 0,
  map: () => true,
  neighbors: c => c.borders.filter(b => BY_ID[b]).length > 0,
  continent: () => true,
  history: c => (EVENTS[c.id] || []).length >= 2,
};
// Central America and North America overlap in everyday use: never offer one as a wrong answer for the other.
const continentWrong = c => CONTINENTS.filter(k => k !== c.continent && k !== 'Antarctica' &&
  !(c.continent.endsWith(' America') && k.endsWith(' America') && k !== 'South America' && c.continent !== 'South America'));

function build(type, c) {
  const q = { type, country: c, options: [], visual: '', typeable: false, accept: [] };
  const nameOf = o => esc(o.name);
  const opt = (label, correct, extra = {}) => ({ label, correct, ...extra });

  switch (type) {
    case 'flag': {
      q.prompt = 'Which country does this flag belong to?';
      q.visual = `<img class="flag-big" src="${flagUrl(c)}" alt="flag">`;
      q.options = [opt(nameOf(c), true), ...others(c, 3).map(o => opt(nameOf(o), false))];
      q.typeable = true; q.accept = [c.name, c.official, ...c.alt];
      q.answer = c.name;
      break;
    }
    case 'pickflag': {
      q.prompt = `Which one is the flag of <span class="hl">${nameOf(c)}</span>?`;
      q.kind = 'img';
      q.options = [opt(`<img src="${flagUrl(c)}" alt="">`, true), ...others(c, 3).map(o => opt(`<img src="${flagUrl(o)}" alt="">`, false))];
      q.answer = `the flag of ${c.name}`;
      break;
    }
    case 'capital': {
      const ok = o => o.capital.length > 0;
      if (Math.random() < 0.65) {
        q.prompt = `What is the capital of <span class="hl">${nameOf(c)}</span>?`;
        q.options = [opt(esc(c.capital[0]), true), ...others(c, 3, ok).map(o => opt(esc(o.capital[0]), false))];
        q.accept = [...c.capital, ...(c.capitalAlt || [])]; q.answer = c.capital.join(' / ');
      } else {
        q.prompt = `<span class="hl">${esc(c.capital[0])}</span> is the capital of which country?`;
        q.options = [opt(nameOf(c), true), ...others(c, 3, ok).map(o => opt(nameOf(o), false))];
        q.accept = [c.name, c.official, ...c.alt]; q.answer = c.name;
      }
      q.typeable = true;
      break;
    }
    case 'population': {
      if (Math.random() < 0.6) {
        q.prompt = `How many people live in <span class="hl">${nameOf(c)}</span>?`;
        q.visual = `<img class="flag-big" style="width:min(200px,50vw)" src="${flagUrl(c)}" alt="">`;
        // distractors: real populations of other places, clearly apart from each other
        const vals = [c.pop];
        for (const o of shuffle(ALL)) {
          if (vals.length >= 4) break;
          if (!o.pop || o.pop < 500) continue;
          if (vals.every(v => Math.max(v, o.pop) / Math.min(v, o.pop) >= 1.8) &&
              Math.max(c.pop, o.pop) / Math.min(c.pop, o.pop) <= 60) vals.push(o.pop);
        }
        while (vals.length < 4) vals.push(Math.round(c.pop * pick([0.1, 0.3, 3, 10]) * (vals.length + 1)));
        q.options = vals.map((v, i) => opt(esc(fmtPop(v)), i === 0));
        q.answer = fmtPop(c.pop);
      } else {
        q.prompt = 'Which of these has the <span class="hl">most people</span>?';
        const set = [c];
        for (const o of shuffle(pool())) {
          if (set.length >= 4) break;
          if (!o.pop || o.id === c.id) continue;
          if (set.every(s => Math.max(s.pop, o.pop) / Math.min(s.pop, o.pop) >= 1.3)) set.push(o);
        }
        const top = set.reduce((a, b) => (b.pop > a.pop ? b : a));
        q.country = top; // the question is about the winner
        q.options = set.map(o => opt(`${nameOf(o)}`, o === top));
        q.answer = `${top.name} (${fmtPop(top.pop)})`;
        q.extraFacts = set.filter(o => o !== top).map(o => `${o.name}: ${fmtPop(o.pop)}`).join(' · ');
      }
      break;
    }
    case 'colors': {
      q.visual = `<div class="flag-hidden">❓</div>`;
      q.kind = 'colors';
      const absent = BASIC_COLORS.filter(k => !c.colorsAny.includes(k));
      if (Math.random() < 0.5 && absent.length >= 3) {
        q.prompt = `Which color is on the flag of <span class="hl">${nameOf(c)}</span>?`;
        const right = pick(c.colors);
        q.options = [opt(`${swatch(right)} <span class="colorname">${cap(right)}</span>`, true),
          ...shuffle(absent).slice(0, 3).map(k => opt(`${swatch(k)} <span class="colorname">${cap(k)}</span>`, false))];
        q.answer = `${cap(right)} (the flag has ${c.colors.join(', ')})`;
      } else {
        q.prompt = `Which set of colors makes the flag of <span class="hl">${nameOf(c)}</span>?`;
        const key = cs => cs.slice().sort().join(',');
        const mine = key(c.colors);
        const seen = new Set([mine]);
        const wrong = [];
        for (const o of shuffle(ALL)) {
          if (wrong.length >= 3) break;
          const k = key(o.colors);
          if (seen.has(k) || !o.colors.length) continue;
          // avoid sets that are only a subset/superset of the right one
          const sub = o.colors.every(x => c.colorsAny.includes(x));
          if (sub) continue;
          seen.add(k); wrong.push(o.colors);
        }
        q.options = [opt(c.colors.map(k => swatch(k)).join(''), true), ...wrong.map(cs => opt(cs.map(k => swatch(k)).join(''), false))];
        q.answer = c.colors.join(', ');
      }
      break;
    }
    case 'map': {
      if (Math.random() < 0.5) {
        q.prompt = 'Which country is highlighted?';
        q.visual = mapSvg(c, { zoom: true, cls: 'map-big' });
        q.options = [opt(nameOf(c), true), ...others(c, 3).map(o => opt(nameOf(o), false))];
        q.typeable = true; q.accept = [c.name, c.official, ...c.alt];
        q.answer = c.name;
      } else {
        q.prompt = `Where is <span class="hl">${nameOf(c)}</span>?`;
        q.kind = 'map';
        const os = others(c, 3, o => o.continent !== c.continent || Math.random() < 0.4, false);
        q.options = [opt(mapSvg(c, { ring: true }), true), ...os.map(o => opt(mapSvg(o, { ring: true }), false))];
        q.answer = `${c.name} is in ${c.subregion || c.continent}`;
      }
      break;
    }
    case 'neighbors': {
      const nb = c.borders.map(b => BY_ID[b]).filter(Boolean);
      const notNb = o => !c.borders.includes(o.id);
      if (nb.length >= 3 && Math.random() < 0.35) {
        q.prompt = `Which of these does <span class="hl">NOT</span> share a border with <span class="hl">${nameOf(c)}</span>?`;
        const odd = others(c, 1, notNb)[0];
        q.options = [opt(nameOf(odd), true), ...shuffle(nb).slice(0, 3).map(o => opt(nameOf(o), false))];
        q.answer = `${odd.name} — it does not touch ${c.name}`;
      } else {
        q.prompt = `Which country shares a border with <span class="hl">${nameOf(c)}</span>?`;
        const right = pick(nb);
        q.options = [opt(nameOf(right), true), ...others(c, 3, notNb).map(o => opt(nameOf(o), false))];
        q.typeable = true;
        q.typePrompt = `Name any country that borders ${c.name}`;
        q.accept = nb.flatMap(o => [o.name, o.official, ...o.alt]);
        q.answer = nb.map(o => o.name).join(', ');
      }
      q.visual = `<img class="flag-big" style="width:min(200px,50vw)" src="${flagUrl(c)}" alt="">`;
      break;
    }
    case 'continent': {
      q.prompt = `Which continent is <span class="hl">${nameOf(c)}</span> in?`;
      q.visual = `<img class="flag-big" style="width:min(200px,50vw)" src="${flagUrl(c)}" alt="">`;
      const wrong = shuffle(continentWrong(c)).slice(0, 3);
      q.options = [opt(c.continent, true), ...wrong.map(k => opt(k, false))];
      q.typeable = true; q.accept = [c.continent];
      q.answer = c.continent;
      break;
    }
    case 'history': {
      const evs = EVENTS[c.id];
      const ev = pick(evs);
      const evLine = e => `<b>${fmtYear(e.year)}</b> · ${esc(e.text)}`;
      const r = Math.random();
      if (r < 0.5) {
        q.prompt = 'Which country is this part of the history of?';
        q.visual = `<div class="event">${evLine(ev)}</div>`;
        q.options = [opt(nameOf(c), true), ...others(c, 3, o => eligible.history(o)).map(o => opt(nameOf(o), false))];
        q.typeable = true; q.accept = [c.name, c.official, ...c.alt];
        q.answer = c.name;
      } else if (r < 0.8) {
        q.prompt = `Which of these happened in <span class="hl">${nameOf(c)}</span>?`;
        q.visual = `<img class="flag-big" style="width:min(160px,40vw)" src="${flagUrl(c)}" alt="">`;
        const wrong = others(c, 3, o => eligible.history(o)).map(o => pick(EVENTS[o.id]));
        q.options = [opt(evLine(ev), true), ...wrong.map(e => opt(evLine(e), false))];
        q.kind = 'events';
        q.answer = `${fmtYear(ev.year)}: ${ev.text}`;
      } else {
        q.prompt = 'Which part of the world is this history from?';
        q.visual = `<div class="event">${evLine(ev)}</div>`;
        const wrong = shuffle(continentWrong(c)).slice(0, 3);
        q.options = [opt(c.continent, true), ...wrong.map(k => opt(k, false))];
        q.typeable = true; q.accept = [c.continent];
        q.answer = `${c.continent} (${c.name})`;
      }
      break;
    }
  }
  q.options = shuffle(q.options);
  return q;
}

function nextCountry(type) {
  const p = pool().filter(c => eligible[type](c));
  let fresh = p.filter(c => !session.seen.some(s => s.id === c.id));
  if (!fresh.length) {
    toast('You have seen every country! Starting the list over.');
    session.seen = [];
    saveSession();
    fresh = p;
  }
  return pick(fresh);
}

// ---------- screens ----------
const app = $('#app');

function renderSetup() {
  stopTimer();
  game = null;
  renderScorebar();
  const players = settings.players;
  app.innerHTML = `
  <section class="hero pop">
    <h1>Globe Guess</h1>
    <p>Flags, capitals, maps and more — ${pool().length} countries to discover.</p>
    <div class="flags">🇧🇷 🇯🇵 🇰🇪 🇨🇦 🇮🇳 🇳🇴 🇲🇽 🇦🇺</div>
  </section>

  <section class="card pop">
    <h2>👫 Players</h2>
    <p class="sub">One player to play solo. Add more to take turns on the same device — each turn gets its own country and question.</p>
    <div class="players" id="players">
      ${players.map((p, i) => `<div class="player-row">
        <span class="swatch" style="background:${PLAYER_COLORS[i % PLAYER_COLORS.length]}"></span>
        <input value="${esc(p)}" data-i="${i}" maxlength="20" aria-label="Player name">
        ${players.length > 1 ? `<button class="icon" data-del="${i}" aria-label="Remove">✕</button>` : ''}
      </div>`).join('')}
    </div>
    ${players.length < 8 ? '<button class="pill" id="addPlayer" style="margin-top:10px">＋ Add player</button>' : ''}
  </section>

  <section class="card pop">
    <h2>🎯 What to guess</h2>
    <div class="grid-toggles" id="types">
      ${Object.entries(TYPES).map(([k, t]) => `<button class="toggle ${settings.types.includes(k) ? 'on' : ''}" data-t="${k}">
        <span class="emo">${t.emo}</span><span>${t.name}<small>${t.desc}</small></span></button>`).join('')}
    </div>
  </section>

  <section class="card pop">
    <div class="row">
      <div>
        <h3>How to answer</h3>
        <div class="seg" data-key="mode">
          <button data-v="choice">🔘 Pick an option</button>
          <button data-v="type">⌨️ Type it</button>
          <button data-v="host">🎤 Quiz master</button>
        </div>
        <p class="hint" id="modeHint"></p>
      </div>
      <div>
        <h3>Turns per player</h3>
        <div class="seg" data-key="rounds">
          <button data-v="5">5</button><button data-v="10">10</button><button data-v="20">20</button><button data-v="0">∞</button>
        </div>
        <h3>Timer</h3>
        <div class="seg" data-key="timer">
          <button data-v="0">Off</button><button data-v="10">10 s</button><button data-v="20">20 s</button><button data-v="30">30 s</button>
        </div>
      </div>
      <div>
        <h3>Which places</h3>
        <div class="seg" data-key="pool">
          <button data-v="countries">Countries (${ALL.filter(c => c.un || EXTRA_COUNTRIES.has(c.id)).length})</button>
          <button data-v="all">+ Territories (${ALL.length})</button>
        </div>
        <p class="hint">${session.seen.length} already seen this session — they won't come back until you've seen them all.</p>
      </div>
    </div>
    <button class="big-btn" id="start">▶ Play</button>
  </section>`;

  const hints = {
    choice: 'Tap one of four answers. Keys 1–4 work too.',
    type: 'Type country, capital and neighbor names (small typos are OK). Other questions still use options.',
    host: 'For playing out loud: one person reads the question, the other answers, then tap Reveal and mark right or wrong.',
  };
  const syncSeg = () => {
    app.querySelectorAll('.seg').forEach(seg => {
      const key = seg.dataset.key;
      seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', String(settings[key]) === b.dataset.v));
    });
    $('#modeHint').textContent = hints[settings.mode];
  };
  syncSeg();
  app.querySelectorAll('.seg button').forEach(b => b.onclick = () => {
    const key = b.parentElement.dataset.key;
    settings[key] = ['rounds', 'timer'].includes(key) ? +b.dataset.v : b.dataset.v;
    store.set('settings', settings);
    if (key === 'pool') renderSetup(); else syncSeg();
  });
  app.querySelectorAll('#players input').forEach(inp => inp.oninput = () => {
    settings.players[+inp.dataset.i] = inp.value; store.set('settings', settings);
  });
  app.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    settings.players.splice(+b.dataset.del, 1); store.set('settings', settings); renderSetup();
  });
  const add = $('#addPlayer');
  if (add) add.onclick = () => { settings.players.push(`Player ${settings.players.length + 1}`); store.set('settings', settings); renderSetup(); };
  app.querySelectorAll('#types .toggle').forEach(b => b.onclick = () => {
    const t = b.dataset.t;
    const on = settings.types.includes(t);
    if (on && settings.types.length === 1) return toast('Keep at least one kind of question.');
    settings.types = on ? settings.types.filter(x => x !== t) : [...settings.types, t];
    store.set('settings', settings);
    b.classList.toggle('on', !on);
  });
  $('#start').onclick = startGame;
}

function startGame() {
  const names = settings.players.map((n, i) => n.trim() || `Player ${i + 1}`);
  game = {
    players: names.map((name, i) => ({ name, color: PLAYER_COLORS[i % PLAYER_COLORS.length], score: 0, streak: 0, best: 0, right: 0, total: 0 })),
    turn: 0,      // index into players
    played: 0,    // total turns taken
    lastType: null,
    q: null,
  };
  if (game.players.length > 1) renderTurnScreen(); else nextQuestion();
}

const current = () => game.players[game.turn];
const totalTurns = () => settings.rounds ? settings.rounds * game.players.length : Infinity;

function renderScorebar() {
  const bar = $('#scorebar');
  if (!game) { bar.innerHTML = ''; return; }
  bar.innerHTML = game.players.map((p, i) => `<div class="chip ${i === game.turn ? 'active' : ''}">
    <span class="dot" style="background:${p.color}"></span>${esc(p.name)} · ${p.score}${p.streak >= 2 ? ` 🔥${p.streak}` : ''}</div>`).join('');
}

function renderTurnScreen() {
  renderScorebar();
  const p = current();
  const round = Math.floor(game.played / game.players.length) + 1;
  app.innerHTML = `<section class="card turn pop" style="border-top:10px solid ${p.color}">
    <div class="emo">${pick(['🧭', '🌍', '🗺️', '✈️', '🚀', '🧳'])}</div>
    <p class="sub">${settings.rounds ? `Round ${round} of ${settings.rounds}` : `Round ${round}`}</p>
    <div class="who" style="color:${p.color}">${esc(p.name)}'s turn</div>
    <p class="sub">Pass the device — no peeking, everyone else!</p>
    <button class="big-btn" id="go" style="max-width:360px;margin:20px auto 0">I'm ready</button>
  </section>`;
  $('#go').onclick = nextQuestion;
}

function nextQuestion() {
  // a different kind of question than the turn before, when possible
  let types = settings.types.slice();
  if (types.length > 1 && game.lastType) types = types.filter(t => t !== game.lastType);
  const type = pick(types);
  game.lastType = type;
  const c = nextCountry(type);
  game.q = build(type, c);
  game.q.answered = false;
  renderQuestion();
}

function renderQuestion() {
  renderScorebar();
  const q = game.q, p = current();
  const useType = settings.mode === 'type' && q.typeable;
  const host = settings.mode === 'host';
  const kindCls = q.kind ? q.kind : 'text';
  const turnNo = game.played + 1;
  app.innerHTML = `<section class="card pop" id="qcard" style="border-top:10px solid ${p.color}">
    <div class="qhead">
      <span class="tag">${TYPES[q.type].emo} ${TYPES[q.type].name}</span>
      <span class="tag">${game.players.length > 1 ? `${esc(p.name)} · ` : ''}${settings.rounds ? `${turnNo} / ${totalTurns()}` : `#${turnNo}`}</span>
    </div>
    ${settings.timer && !host ? '<div class="timer"><div id="tbar"></div></div>' : ''}
    <div class="prompt">${useType && q.typePrompt ? esc(q.typePrompt) + '?' : q.prompt}</div>
    ${q.visual ? `<div class="visual">${q.visual}</div>` : ''}
    ${useType ? `<form class="typebox" id="typeform"><input id="typed" placeholder="Type your answer…" autocomplete="off" autocapitalize="words" spellcheck="false"><button>Go</button></form>`
      : `<div class="options ${kindCls}">${q.options.map((o, i) => `<button class="opt ${q.kind || ''}" data-i="${i}" ${host ? 'disabled' : ''}><span class="key">${i + 1}</span>${o.label}</button>`).join('')}</div>`}
    ${host ? `<div class="actions"><button class="big-btn alt" id="reveal">👀 Reveal answer</button></div>` : ''}
    <div id="after"></div>
  </section>`;

  if (useType) {
    const inp = $('#typed');
    setTimeout(() => inp.focus(), 50);
    $('#typeform').onsubmit = e => {
      e.preventDefault();
      if (!inp.value.trim()) return;
      const ok = matches(inp.value, q.accept);
      inp.disabled = true;
      finish(ok, inp.value);
    };
  } else if (!host) {
    app.querySelectorAll('.opt').forEach(b => b.onclick = () => choose(+b.dataset.i));
  } else {
    $('#reveal').onclick = () => {
      showOptionsResult(null);
      $('#reveal').parentElement.remove();
      $('#after').innerHTML = `<div class="feedback good">✅ ${esc(q.answer)}</div>
        <p class="sub" style="margin-top:12px;text-align:center">Did ${esc(p.name)} get it right?</p>
        <div class="judge"><button class="yes" id="yes">✓ Right</button><button class="no" id="no">✕ Wrong</button></div>`;
      $('#yes').onclick = () => finish(true, null, true);
      $('#no').onclick = () => finish(false, null, true);
    };
  }
  startTimer();
}

function choose(i) {
  const q = game.q;
  if (q.answered) return;
  showOptionsResult(i);
  finish(q.options[i].correct);
}

function showOptionsResult(chosen) {
  const q = game.q;
  app.querySelectorAll('.opt').forEach((b, i) => {
    b.disabled = true;
    if (q.options[i].correct) b.classList.add('right');
    else if (i === chosen) b.classList.add('wrong');
    else b.classList.add('dim');
  });
}

function startTimer() {
  stopTimer();
  if (!settings.timer || settings.mode === 'host') return;
  const bar = $('#tbar');
  const total = settings.timer * 1000, t0 = performance.now();
  game.q.t0 = t0;
  const tick = () => {
    const left = Math.max(0, 1 - (performance.now() - t0) / total);
    if (bar) bar.style.transform = `scaleX(${left})`;
    if (left <= 0) {
      if (!game.q.answered) {
        showOptionsResult(null);
        const inp = $('#typed'); if (inp) inp.disabled = true;
        finish(false, null, false, true);
      }
      return;
    }
    timerHandle = requestAnimationFrame(tick);
  };
  timerHandle = requestAnimationFrame(tick);
}
function stopTimer() { if (timerHandle) cancelAnimationFrame(timerHandle); timerHandle = null; }

function finish(ok, typed, judged, timeout) {
  const q = game.q;
  if (q.answered) return;
  q.answered = true;
  stopTimer();
  const p = current();
  p.total++;
  let pts = 0;
  if (ok) {
    p.right++; p.streak++; p.best = Math.max(p.best, p.streak);
    pts = 100 + Math.min(100, 25 * (p.streak - 1));
    if (settings.mode === 'type' && q.typeable) pts += 50;              // typing is harder
    if (settings.timer && q.t0) pts += Math.round(50 * Math.max(0, 1 - (performance.now() - q.t0) / (settings.timer * 1000)));
    p.score += pts;
  } else {
    p.streak = 0;
  }
  // remember in the session list
  const c = q.country;
  session.seen = session.seen.filter(s => s.id !== c.id);
  session.seen.unshift({ id: c.id, type: q.type, ok, who: game.players.length > 1 ? p.name : null, t: Date.now() });
  saveSession();
  renderScorebar();

  if (ok) confetti(); else $('#qcard').classList.add('shake');
  if (q.kind === 'colors') { const v = app.querySelector('.flag-hidden'); if (v) v.outerHTML = `<img class="flag-big pop" src="${flagUrl(c)}" alt="">`; }

  const msg = ok ? pick(['Nailed it!', 'Correct!', 'Brilliant!', 'Yes!', 'Spot on!', 'Geography genius!'])
    : timeout ? "⏰ Time's up!" : pick(['Not quite.', 'Nope!', 'So close…', 'Next one!']);
  const showAnswer = !ok || typed;
  const last = game.played + 1 >= totalTurns();
  $('#after').innerHTML = `
    ${judged ? '' : `<div class="feedback ${ok ? 'good' : 'bad'} pop">${ok ? '✅' : '❌'} ${msg}
      ${showAnswer ? `<span>${ok ? '' : 'Answer: '}<b>${esc(q.answer)}</b></span>` : ''}
      ${ok ? `<span class="pts">+${pts}</span>` : ''}</div>`}
    ${judged && ok ? `<div class="feedback good pop">✅ ${msg} <span class="pts">+${pts}</span></div>` : ''}
    ${ok ? `<div class="joke pop">🏳️ <span>${esc(nextJoke())}</span></div>` : ''}
    ${q.extraFacts ? `<p class="sub" style="margin-top:10px">${esc(q.extraFacts)}</p>` : ''}
    <div class="fact-wrap">${factsHtml(c)}</div>
    <div class="actions">
      ${settings.rounds === 0 ? '<button class="pill" id="stop">🏁 Finish</button>' : ''}
      <button class="big-btn" id="next">${last ? '🏆 See results' : 'Next ➜'}</button>
    </div>`;
  bindFactLinks($('#after'));
  $('#next').onclick = advance;
  const stop = $('#stop'); if (stop) stop.onclick = renderResults;
  $('#next').focus({ preventScroll: true });
  $('#after').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function advance() {
  game.played++;
  if (game.played >= totalTurns()) return renderResults();
  game.turn = (game.turn + 1) % game.players.length;
  if (game.players.length > 1) renderTurnScreen(); else nextQuestion();
}

function renderResults() {
  stopTimer();
  const ranked = game.players.slice().sort((a, b) => b.score - a.score);
  const medals = ['🥇', '🥈', '🥉'];
  renderScorebar();
  app.innerHTML = `<section class="card pop" style="text-align:center">
    <div style="font-size:4rem">🏆</div>
    <h1>${game.players.length === 1 ? `${ranked[0].score} points!` : ranked[1].score === ranked[0].score ? `It's a tie!` : `${esc(ranked[0].name)} wins!`}</h1>
    <p class="sub">${game.played} questions played · ${session.seen.length} countries seen this session</p>
  </section>
  <section class="card pop"><div class="podium">
    ${ranked.map((p, i) => `<div class="rank" style="border-left:8px solid ${p.color}">
      <span class="medal">${medals[i] || '🎈'}</span>
      <span>${esc(p.name)}<small>${p.right}/${p.total} right · best streak ${p.best}</small></span>
      <span class="sc">${p.score}</span></div>`).join('')}
  </div>
  <div class="actions">
    <button class="big-btn alt" id="again">🔁 Play again</button>
    <button class="big-btn" id="setup">⚙️ Change setup</button>
  </div></section>`;
  confetti(80);
  $('#again').onclick = startGame;
  $('#setup').onclick = renderSetup;
  game.done = true;
}

// ---------- country facts ----------
function factsHtml(c) {
  const nb = c.borders.map(b => BY_ID[b]).filter(Boolean);
  return `<div class="facts">
    <div><img src="${flagUrl(c)}" alt="Flag of ${esc(c.name)}">
      <div style="margin-top:8px">${c.colors.map(k => swatch(k, true)).join(' ')}</div></div>
    <div>
      <h2 style="margin:0">${esc(c.name)}</h2>
      ${c.official !== c.name ? `<p class="sub">${esc(c.official)}</p>` : ''}
      <dl>
        <dt>Capital</dt><dd>${esc(c.capital.join(', ') || '—')}</dd>
        <dt>Continent</dt><dd>${esc(c.continent)}${c.subregion && c.subregion !== c.continent ? ` · ${esc(c.subregion)}` : ''}</dd>
        <dt>Population</dt><dd>${c.pop ? fmtPop(c.pop) + (c.popYear ? ` <span class="sub">(${c.popYear})</span>` : '') : 'uninhabited'}</dd>
        <dt>Area</dt><dd>${fmtArea(c.area)}</dd>
        <dt>Neighbors</dt><dd>${nb.length ? nb.map(o => `<button class="link" data-show="${o.id}">${esc(o.name)}</button>`).join(', ') : (c.landlocked ? '—' : 'None — surrounded by sea')}</dd>
        ${c.languages.length ? `<dt>Languages</dt><dd>${esc(c.languages.slice(0, 4).join(', '))}</dd>` : ''}
        ${c.currencies.length ? `<dt>Currency</dt><dd>${esc(c.currencies.join(', '))}</dd>` : ''}
        ${!c.un && !EXTRA_COUNTRIES.has(c.id) ? `<dt>Status</dt><dd>Territory</dd>` : ''}
      </dl>
    </div></div>
    ${(EVENTS[c.id] || []).length ? `<h3>History</h3><ul class="events">${EVENTS[c.id].slice().sort((a, b) => a.year - b.year)
      .map(e => `<li><b>${fmtYear(e.year)}</b> ${esc(e.text)}</li>`).join('')}</ul>` : ''}
    ${mapSvg(c, { zoom: true, cls: 'map-big' })}`;
}
function bindFactLinks(root) {
  root.querySelectorAll('[data-show]').forEach(b => b.onclick = () => showCountry(BY_ID[b.dataset.show]));
}
function showCountry(c) {
  $('#modalCard').innerHTML = `<button class="icon" id="modalClose" aria-label="Close">✕</button>${factsHtml(c)}`;
  $('#modal').classList.remove('hidden');
  $('#modalClose').onclick = closeModal;
  bindFactLinks($('#modalCard'));
  $('#modalCard').scrollTop = 0;
}
const closeModal = () => $('#modal').classList.add('hidden');
$('#modal').onclick = e => { if (e.target.id === 'modal') closeModal(); };

// ---------- seen drawer ----------
function updateSeenCount() { $('#seenCount').textContent = session.seen.length; }
function renderSeen() {
  const f = norm($('#seenFilter').value);
  const items = session.seen.map(s => ({ ...s, c: BY_ID[s.id] })).filter(s => s.c && (!f || norm(s.c.name).includes(f)));
  $('#seenList').innerHTML = items.length ? items.map(s => `<button class="seen-item" data-id="${s.id}">
      <img src="${flagUrl(s.c)}" alt=""><span class="nm">${esc(s.c.name)}<small>${TYPES[s.type]?.emo || ''} ${TYPES[s.type]?.name || ''}${s.who ? ' · ' + esc(s.who) : ''}</small></span>
      <span class="res">${s.ok ? '✅' : '❌'}</span></button>`).join('')
    : `<p class="sub">${session.seen.length ? 'Nothing matches.' : 'Countries you play will show up here. Tap one to see its facts.'}</p>`;
  $('#seenList').querySelectorAll('.seen-item').forEach(b => b.onclick = () => showCountry(BY_ID[b.dataset.id]));
}
$('#seenBtn').onclick = () => { $('#drawer').classList.remove('hidden'); renderSeen(); };
$('#drawerClose').onclick = () => $('#drawer').classList.add('hidden');
$('#seenFilter').oninput = renderSeen;
// two-tap confirm (dialogs like confirm() are blocked in some embeds)
function confirmTap(btn, label, action) {
  if (btn.dataset.armed) { clearTimeout(+btn.dataset.armed); delete btn.dataset.armed; btn.innerHTML = btn.dataset.orig; return action(); }
  btn.dataset.orig = btn.innerHTML;
  btn.textContent = label;
  btn.dataset.armed = setTimeout(() => { btn.innerHTML = btn.dataset.orig; delete btn.dataset.armed; }, 3000);
}
$('#resetSession').onclick = e => confirmTap(e.currentTarget, 'Tap again to clear the list', () => {
  session = { seen: [] }; saveSession(); renderSeen();
});
$('#homeBtn').onclick = e => {
  if (game && !game.done && (game.played > 0 || (game.q && game.q.answered))) return confirmTap(e.currentTarget, '↩ Tap again to quit', renderSetup);
  renderSetup();
};

// ---------- keyboard ----------
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeModal(); $('#drawer').classList.add('hidden'); return; }
  if (!game || !game.q || e.target.tagName === 'INPUT') return;
  if (!game.q.answered && settings.mode === 'choice' && /^[1-4]$/.test(e.key)) choose(+e.key - 1);
});

// ---------- fun ----------
function confetti(n = 30) {
  const cols = ['#ff5470', '#2ec4b6', '#ffb703', '#7b5cff', '#06d6a0', '#118ab2'];
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div');
    d.className = 'confetti';
    d.style.left = Math.random() * 100 + 'vw';
    d.style.background = pick(cols);
    d.style.animationDuration = 1.2 + Math.random() * 1.6 + 's';
    d.style.animationDelay = Math.random() * 0.3 + 's';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 3500);
  }
}
function toast(msg) {
  const t = document.createElement('div');
  t.textContent = msg;
  t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1d1b3a;color:#fff;padding:12px 18px;border-radius:12px;font-weight:800;z-index:60;box-shadow:0 6px 20px #0004';
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

updateSeenCount();
renderSetup();
})();
