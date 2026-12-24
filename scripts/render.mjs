// Renders the profile SVG cards in assets/ from live GitHub data.
// Run: GITHUB_TOKEN=... node scripts/render.mjs [login]
// No dependencies. Font: VT323 (SIL OFL 1.1), embedded into each card.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LOGIN = process.argv[2] || process.env.LOGIN || "lveyuzu";
const TOKEN = process.env.GITHUB_TOKEN;
// Repos left out of the language chart (templates, experiments).
const SKIP_LANG = new Set((process.env.SKIP_LANG_REPOS || "t,no2").split(",").filter(Boolean));

const FONT = readFileSync(join(ROOT, "scripts/fonts/vt323.woff")).toString("base64");

// palette: black, greys, the pale blue from the typing header
const C = {
  bg: "#050505",
  panel: "#0b0b0b",
  line: "#2a2a2a",
  dim: "#5c5c5c",
  mid: "#9a9a9a",
  fg: "#e8f4ff",
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

async function gql(query, variables) {
  if (!TOKEN) throw new Error("GITHUB_TOKEN is not set");
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${TOKEN}`, "Content-Type": "application/json", "User-Agent": "profile-cards" },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data;
}

async function fetchData() {
  const d = await gql(
    `query($login:String!){
      user(login:$login){
        createdAt
        followers{totalCount}
        pullRequests{totalCount}
        issues{totalCount}
        repositories(ownerAffiliations:OWNER, isFork:false, privacy:PUBLIC, first:100){
          totalCount
          nodes{ name stargazerCount
            languages(first:10, orderBy:{field:SIZE, direction:DESC}){ edges{ size node{ name } } } }
        }
        contributionsCollection{
          totalCommitContributions
          restrictedContributionsCount
          contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount weekday } } }
        }
      }
    }`,
    { login: LOGIN }
  );
  return d.user;
}

// ---------- shared frame ----------

// Ordered-dither fill: a 4x4 Bayer pattern per grey level, so tones read as
// pixel dither instead of smooth grey (matches the dithered GIFs).
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function ditherPatterns(levels, px = 2) {
  let out = "";
  for (let l = 1; l <= levels; l++) {
    const t = (l / levels) * 16;
    let rects = "";
    for (let i = 0; i < 16; i++) if (BAYER[i] < t) rects += `<rect x="${(i % 4) * px}" y="${((i / 4) | 0) * px}" width="${px}" height="${px}"/>`;
    out += `<pattern id="d${l}" width="${4 * px}" height="${4 * px}" patternUnits="userSpaceOnUse"><g fill="${C.fg}">${rects}</g></pattern>`;
  }
  return out;
}

function frame({ w, h, title, body, extraDefs = "" }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<defs>
<style>
@font-face{font-family:"VT";src:url(data:font/woff;base64,${FONT}) format("woff");}
text{font-family:"VT",ui-monospace,monospace;}
.t{fill:${C.fg};font-size:22px}
.m{fill:${C.mid};font-size:20px}
.d{fill:${C.dim};font-size:18px}
.big{fill:${C.fg};font-size:44px}
.blink{animation:b 1.1s steps(1) infinite}
@keyframes b{50%{opacity:0}}
.scan{animation:s 6s linear infinite}
@keyframes s{from{transform:translateY(-40px)}to{transform:translateY(${h}px)}}
@media (prefers-reduced-motion:reduce){.blink,.scan{animation:none}}
</style>
<pattern id="lines" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#fff" opacity=".035"/></pattern>
<clipPath id="clip"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="10"/></clipPath>
${extraDefs}
</defs>
<g clip-path="url(#clip)">
<rect width="${w}" height="${h}" fill="${C.bg}"/>
<rect x="0" y="0" width="${w}" height="34" fill="${C.panel}"/>
<line x1="0" y1="34.5" x2="${w}" y2="34.5" stroke="${C.line}"/>
<g fill="none" stroke="${C.dim}"><rect x="14.5" y="12.5" width="9" height="9"/><rect x="30.5" y="12.5" width="9" height="9"/><rect x="46.5" y="12.5" width="9" height="9" fill="${C.dim}"/></g>
<text x="${w / 2}" y="24" text-anchor="middle" class="d">${esc(title)}</text>
${body}
<rect width="${w}" height="${h}" fill="url(#lines)"/>
<rect class="scan" x="0" y="0" width="${w}" height="40" fill="#fff" opacity=".025"/>
</g>
<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="10" fill="none" stroke="${C.line}"/>
</svg>`;
}

// ---------- stats ----------

function streaks(days) {
  // days: chronological. Today may still be 0 without breaking the streak.
  let longest = 0, run = 0;
  for (const d of days) { run = d.contributionCount > 0 ? run + 1 : 0; longest = Math.max(longest, run); }
  let current = 0;
  let i = days.length - 1;
  if (i >= 0 && days[i].contributionCount === 0) i--;
  for (; i >= 0 && days[i].contributionCount > 0; i--) current++;
  return { current, longest };
}

function statsCard(u, days) {
  const cc = u.contributionsCollection;
  const stars = u.repositories.nodes.reduce((a, r) => a + r.stargazerCount, 0);
  const { current, longest } = streaks(days);
  const w = 495, h = 240;
  const rows = [
    ["contributions", cc.contributionCalendar.totalContributions, "last 12 months"],
    ["commits", cc.totalCommitContributions + cc.restrictedContributionsCount, "public + private"],
    ["streak", `${current}d`, `best ${longest}d`],
    ["repos", u.repositories.totalCount, `${stars} stars`],
  ];
  let body = `<text x="24" y="66" class="m">$ <tspan class="t">whoami --stats</tspan></text>`;
  rows.forEach(([k, v, note], i) => {
    const y = 100 + i * 30;
    body += `<text x="24" y="${y}" class="m">${esc(k)}</text>`;
    body += `<text x="176" y="${y}" class="d">${".".repeat(4)}</text>`;
    body += `<text x="220" y="${y}" class="t">${esc(v)}</text>`;
    body += `<text x="${w - 24}" y="${y}" text-anchor="end" class="d">${esc(note)}</text>`;
  });
  body += `<text x="24" y="${h - 14}" class="m">$ <tspan class="t blink">█</tspan></text>`;
  return frame({ w, h, title: "stats.sh", body });
}

// ---------- languages ----------

function langCard(u) {
  const tot = new Map();
  for (const r of u.repositories.nodes) {
    if (SKIP_LANG.has(r.name)) continue;
    for (const e of r.languages.edges) tot.set(e.node.name, (tot.get(e.node.name) || 0) + e.size);
  }
  const sum = [...tot.values()].reduce((a, b) => a + b, 0) || 1;
  const top = [...tot.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const w = 495, h = 240;
  const barX = 168, barW = 230, cells = 23;
  let body = `<text x="24" y="66" class="m">$ <tspan class="t">du -h --by-lang</tspan></text>`;
  top.forEach(([name, size], i) => {
    const y = 100 + i * 26;
    const pct = (size / sum) * 100;
    const full = Math.max(1, Math.round((pct / 100) * cells));
    body += `<text x="24" y="${y}" class="m">${esc(name.toLowerCase())}</text>`;
    for (let c = 0; c < cells; c++) {
      const x = barX + c * (barW / cells);
      const fill = c < full ? `fill="url(#d${c === full - 1 ? 3 : 4})"` : `fill="${C.line}"`;
      body += c < full
        ? `<rect x="${x}" y="${y - 13}" width="${barW / cells - 2}" height="14" ${fill}/>`
        : `<rect x="${x}" y="${y - 13}" width="${barW / cells - 2}" height="14" fill="none" stroke="${C.line}"/>`;
    }
    body += `<text x="${w - 24}" y="${y}" text-anchor="end" class="t">${pct.toFixed(1)}%</text>`;
  });
  return frame({ w, h, title: "langs.sh", body, extraDefs: ditherPatterns(4) });
}

// ---------- activity ----------

function activityCard(u, days) {
  const weeks = u.contributionsCollection.contributionCalendar.weeks;
  const w = 1000, h = 250;
  const cell = 14, gap = 3, x0 = 52, y0 = 74;
  const max = Math.max(1, ...days.map((d) => d.contributionCount));
  const level = (n) => (n === 0 ? 0 : Math.min(4, 1 + Math.floor((Math.sqrt(n) / Math.sqrt(max)) * 3.999)));
  let body = `<text x="24" y="60" class="m">$ <tspan class="t">git log --graph --since="1 year"</tspan></text>`;
  body += `<text x="${w - 24}" y="60" text-anchor="end" class="d">${days.reduce((a, d) => a + d.contributionCount, 0)} contributions</text>`;
  let lastMonth = -1;
  const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  weeks.forEach((wk, wi) => {
    const x = x0 + wi * (cell + gap);
    const first = wk.contributionDays[0];
    const m = new Date(first.date + "T00:00:00Z").getUTCMonth();
    if (m !== lastMonth && wi < weeks.length - 2) {
      body += `<text x="${x}" y="${y0 + 7 * (cell + gap) + 18}" class="d">${months[m]}</text>`;
      lastMonth = m;
    }
    for (const d of wk.contributionDays) {
      const y = y0 + d.weekday * (cell + gap);
      const l = level(d.contributionCount);
      body += l === 0
        ? `<rect x="${x + 0.5}" y="${y + 0.5}" width="${cell - 1}" height="${cell - 1}" fill="none" stroke="#1d1d1d"/>`
        : `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="url(#d${l})"><title>${d.date}: ${d.contributionCount}</title></rect>`;
    }
  });
  ["mon", "wed", "fri"].forEach((n, i) => {
    body += `<text x="22" y="${y0 + (1 + i * 2) * (cell + gap) + 11}" class="d">${n}</text>`;
  });
  // legend
  const lx = w - 24 - 5 * (cell + gap) - 70;
  body += `<text x="${lx}" y="${h - 16}" class="d">less</text>`;
  for (let l = 0; l <= 4; l++) {
    const x = lx + 40 + l * (cell + gap);
    body += l === 0
      ? `<rect x="${x + 0.5}" y="${h - 29.5}" width="${cell - 1}" height="${cell - 1}" fill="none" stroke="#2a2a2a"/>`
      : `<rect x="${x}" y="${h - 30}" width="${cell}" height="${cell}" fill="url(#d${l})"/>`;
  }
  body += `<text x="${lx + 40 + 5 * (cell + gap) + 4}" y="${h - 16}" class="d">more</text>`;
  return frame({ w, h, title: "activity.log", body, extraDefs: ditherPatterns(4) });
}

// ---------- main ----------

const u = await fetchData();
const days = u.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays);
mkdirSync(join(ROOT, "assets"), { recursive: true });
writeFileSync(join(ROOT, "assets/stats.svg"), statsCard(u, days));
writeFileSync(join(ROOT, "assets/langs.svg"), langCard(u));
writeFileSync(join(ROOT, "assets/activity.svg"), activityCard(u, days));
console.log("wrote assets/stats.svg, assets/langs.svg, assets/activity.svg");
