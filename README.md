# 🌍 Globe Guess

A colorful geography guessing game. Plain HTML + JavaScript, no build step — runs on GitHub Pages or straight from a folder.

## What you guess

| Mode | Question |
|---|---|
| 🏳️ Flag → Country | See a flag, name the country |
| 🎌 Country → Flag | Pick the right flag out of four |
| 🏛️ Capitals | Capital of a country, or the country of a capital |
| 👥 Population | How many people live there / who has the most people |
| 🎨 Flag colors | Which color is on the flag / which set of colors makes it |
| 🗺️ On the map | Which country is highlighted / where in the world is it |
| 🤝 Neighbors | Who shares a border (or who doesn't) |
| 🌎 Continent | Which continent it's in |

**How to answer**
- **Pick an option** — four choices (keys 1–4 work).
- **Type it** — type country, capital and neighbor names; small typos are accepted. Other questions still use options. +50 bonus.
- **Quiz master** — for playing out loud: one person reads, the other answers, tap *Reveal* and mark right/wrong.

**Players** — 1 to 8 on the same device. Turns rotate, each turn gets a new country and a different kind of question.
Points: 100 per right answer, +25 per streak step (up to +100), + speed bonus when the timer is on.

**Seen list** — countries you already played don't come back in the same browser session (until you've seen them all).
Open *📜 Seen* to review them with all their facts, map and flag.

## Run it

- Locally: open `index.html`, or `python3 -m http.server` in this folder.
- GitHub Pages: push this folder to a repo → *Settings → Pages → Deploy from branch → main / root*.

## Data

All data is bundled in `data/` and `flags/` — nothing loads from the internet.

- Countries, capitals, borders, regions: [mledoze/countries](https://github.com/mledoze/countries) (ODbL)
- Population: World Bank via [datasets/population](https://github.com/datasets/population) (latest year, mostly 2025)
- Flags (real SVG flags): [flag-icons](https://github.com/lipis/flag-icons) (MIT)
- Map: Natural Earth 1:50m via [world-atlas](https://github.com/topojson/world-atlas) (public domain)
- Flag colors: measured by rendering each flag (`tools/colors.js`)

To regenerate: `cd tools && npm install && npm run data`.
