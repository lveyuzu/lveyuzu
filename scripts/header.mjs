// Draws the static section headings and footer (assets/h-*.svg, assets/footer.svg).
// Run once: node scripts/header.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FONT = readFileSync(join(ROOT, "scripts/fonts/vt323.woff")).toString("base64");
const FG = "#e8f4ff";


const style = (h) => `<style>
@font-face{font-family:"VT";src:url(data:font/woff;base64,${FONT}) format("woff");}
text{font-family:"VT",ui-monospace,monospace;fill:#9a9a9a;font-size:22px}
.f{fill:${FG}}
.blink{animation:b 1.1s steps(1) infinite}@keyframes b{50%{opacity:0}}
.scan{animation:s 7s linear infinite}@keyframes s{from{transform:translateY(-60px)}to{transform:translateY(${h}px)}}
.flick{animation:f 5s steps(1) infinite}@keyframes f{0%,100%{opacity:1}91%{opacity:.75}92%{opacity:1}96%{opacity:.85}97%{opacity:1}}
.on{opacity:0;animation:o .01s linear forwards}@keyframes o{to{opacity:1}}
.px{opacity:0;animation:o .01s linear forwards}
@media (prefers-reduced-motion:reduce){.blink,.scan,.flick{animation:none}.on,.px{animation:none;opacity:1}}
</style>`;


function footer() {
  const w = 600, h = 64;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="end of file">
<defs>${style(h)}</defs>
<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="10" fill="#050505" stroke="#2a2a2a"/>
<text x="${w / 2}" y="40" text-anchor="middle">[ process exited with code <tspan class="f">0</tspan> ] <tspan class="f blink">█</tspan></text>
</svg>`;
}

// section headings: fraktur word on a dark plaque, so it reads on light and dark themes
const FRAK = readFileSync(join(ROOT, "scripts/fonts/unifrakturcook.woff")).toString("base64");
function heading(word) {
  const w = 360, h = 64, cx = w / 2;
  const dia = (x) => `<rect x="${x - 3}" y="${h / 2 - 3}" width="6" height="6" transform="rotate(45 ${x} ${h / 2})" fill="#5c5c5c"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${word}">
<defs><style>@font-face{font-family:"FK";src:url(data:font/woff;base64,${FRAK}) format("woff");}
text{font-family:"FK",serif;font-size:38px;font-weight:700;fill:${FG};font-variant-ligatures:none;font-feature-settings:"liga" 0,"clig" 0,"dlig" 0,"calt" 0}</style></defs>
<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="10" fill="#050505" stroke="#2a2a2a"/>
<g stroke="#2a2a2a"><line x1="24" y1="${h / 2 + .5}" x2="${cx - 84}" y2="${h / 2 + .5}"/><line x1="${cx + 84}" y1="${h / 2 + .5}" x2="${w - 24}" y2="${h / 2 + .5}"/></g>
${dia(24)}${dia(w - 24)}
<text x="${cx}" y="${h / 2 + 13}" text-anchor="middle">${word}</text>
</svg>`;
}
for (const wd of ["about", "projects", "stack", "stats", "contact"]) writeFileSync(join(ROOT, `assets/h-${wd}.svg`), heading(wd));

writeFileSync(join(ROOT, "assets/footer.svg"), footer());
console.log("wrote assets/h-*.svg, assets/footer.svg");
