// Draws the static header and footer banners (assets/header.svg, assets/footer.svg).
// Run once: node scripts/header.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FONT = readFileSync(join(ROOT, "scripts/fonts/vt323.woff")).toString("base64");
const FG = "#e8f4ff";

// 5x7 bitmap glyphs
const G = {
  L: ["1....", "1....", "1....", "1....", "1....", "1....", "11111"],
  V: ["1...1", "1...1", "1...1", "1...1", ".1.1.", ".1.1.", "..1.."],
  E: ["11111", "1....", "1....", "1111.", "1....", "1....", "11111"],
  Y: ["1...1", "1...1", ".1.1.", "..1..", "..1..", "..1..", "..1.."],
  U: ["1...1", "1...1", "1...1", "1...1", "1...1", "1...1", ".111."],
  Z: ["11111", "....1", "...1.", "..1..", ".1...", "1....", "11111"],
};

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

function header() {
  const w = 1200, h = 300, px = 12, word = "LVEYUZU";
  const gw = 5 * px, gap = 2 * px;
  const total = word.length * gw + (word.length - 1) * gap;
  const x0 = Math.round((w - total) / 2), y0 = 78;
  // two-layer glyphs: a dithered drop shadow, then solid pixels with a 1px dark seam
  let shadow = "", pixels = "";

  [...word].forEach((ch, i) => {
    G[ch].forEach((row, ry) => [...row].forEach((c, rx) => {
      if (c !== "1") return;
      const x = x0 + i * (gw + gap) + rx * px, y = y0 + ry * px;
      shadow += `<rect x="${x + 6}" y="${y + 6}" width="${px}" height="${px}"/>`;
      // pixels appear in a quick sweep, left to right
      const delay = (0.6 + (i * 5 + rx) * 0.025).toFixed(3);
      pixels += `<rect class="px" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${px - 1}" height="${px - 1}"/>`;

    }));
  });
  const boot = [
    ["[  0.000] kernel: tty0 online", 0.05],
    ["[  0.112] mount: /home/lveyuzu", 0.25],
    ["[  0.240] loading profile ...", 0.45],
  ];
  const bootTxt = boot.map(([t, d], i) => `<text class="on" style="animation-delay:${d}s" x="36" y="${36 + i * 22}" font-size="18">${t}</text>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="lveyuzu">
<defs>${style(h)}
<pattern id="dith" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="2" height="2" fill="#3a3a3a"/><rect x="2" y="2" width="2" height="2" fill="#3a3a3a"/></pattern>
<pattern id="lines" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#fff" opacity=".04"/></pattern>
<radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient>
<clipPath id="c"><rect width="${w}" height="${h}" rx="12"/></clipPath>
</defs>
<g clip-path="url(#c)">
<rect width="${w}" height="${h}" fill="#050505"/>
<g class="flick">
${bootTxt}
<text x="${w - 36}" y="36" text-anchor="end" font-size="18">tty0 · ${new Date().getUTCFullYear()}</text>
<g fill="url(#dith)">${shadow}</g>
<g fill="${FG}">${pixels}</g>
<text x="${w / 2}" y="${y0 + 7 * px + 50}" text-anchor="middle" class="on" style="animation-delay:1.1s">computer engineering student <tspan fill="#5c5c5c">·</tspan> systems <tspan fill="#5c5c5c">·</tspan> low-level <tspan fill="#5c5c5c">·</tspan> ai</text>
<text x="36" y="${h - 26}" class="on" style="animation-delay:1.3s"><tspan class="f">lveyuzu@tty0</tspan>:~$ <tspan class="f blink">█</tspan></text>
<text x="${w - 36}" y="${h - 26}" text-anchor="end" font-size="18" class="on" style="animation-delay:1.3s">status: locked in</text>
</g>
<rect width="${w}" height="${h}" fill="url(#lines)"/>
<rect class="scan" width="${w}" height="60" fill="#fff" opacity=".025"/>
<rect width="${w}" height="${h}" fill="url(#vig)"/>
</g>
<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="12" fill="none" stroke="#2a2a2a"/>
</svg>`;
}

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

writeFileSync(join(ROOT, "assets/header.svg"), header());
writeFileSync(join(ROOT, "assets/footer.svg"), footer());
console.log("wrote assets/header.svg, assets/footer.svg");
