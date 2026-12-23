// Redraws assets/*.png. Needs Playwright: node discord/render-assets.cjs
const { chromium } = require("playwright");
const path = require("node:path");

const glow = (id, c, s) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${s}" result="b"/><feFlood flood-color="${c}" flood-opacity=".9"/><feComposite in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const sky = `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0a1e"/><stop offset=".55" stop-color="#2b1645"/><stop offset=".85" stop-color="#8a2f5c"/><stop offset="1" stop-color="#ff7a59"/></linearGradient>`;

const rand = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(404);

function windows(x, y, cols, rows, w, h, gx, gy, special) {
  let out = "";
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const n = rand(), odd = special && r === special[0] && c === special[1];
    const fill = odd ? "#4be08a" : n > 0.52 ? (n > 0.9 ? "#ff9ccb" : "#ffcf7d") : "#1d1533";
    out += `<rect x="${x + c * gx}" y="${y + r * gy}" width="${w}" height="${h}" rx="${w / 9}" fill="${fill}" ${odd ? 'filter="url(#gg)"' : ""}/>`;
  }
  return out;
}

const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>${sky}${glow("ga", "#ffb454", 14)}${glow("gg", "#4be08a", 9)}</defs>
<rect width="512" height="512" fill="url(#sky)"/>
<circle cx="256" cy="212" r="122" fill="#ffd9a0" filter="url(#ga)"/>
<path d="M150 512V262h52v-52h108v52h52v250z" fill="#0c0918"/>
${windows(174, 288, 4, 3, 28, 38, 45, 58, [1, 2])}
<path d="M232 512v-34a24 24 0 0 1 48 0v34z" fill="#ffcf7d"/></svg>`;

const block = (x, w, h, f) => `<rect x="${x}" y="${500 - h}" width="${w}" height="${h}" fill="${f}"/>`;
let stars = "";
for (let i = 0; i < 130; i++) stars += `<circle cx="${rand() * 1500}" cy="${rand() * 260}" r="${0.5 + rand() * 1.3}" fill="#fff" opacity="${0.2 + rand() * 0.7}"/>`;
let skyline = "";
for (let x = -10; x < 1500; ) { const w = 45 + rand() * 70; skyline += block(x, w, 40 + rand() * 95, "#241338"); x += w; }
const banner = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 500"><defs>${sky}${glow("ga", "#ffb454", 20)}${glow("gp", "#ff4fa3", 9)}${glow("gg", "#4be08a", 7)}</defs>
<rect width="1500" height="500" fill="url(#sky)"/>${stars}
<circle cx="1110" cy="190" r="105" fill="#ffd9a0" filter="url(#ga)"/>${skyline}
<path d="M930 500V235h70v-60h220v60h70v265z" fill="#0c0918"/>
${windows(956, 262, 8, 4, 22, 32, 40.5, 52, [2, 5])}
<path d="M1085 500v-26a25 25 0 0 1 50 0v26z" fill="#ffcf7d"/>
<g font-family="Georgia,'DejaVu Serif','Liberation Serif',serif" fill="#fff">
<text x="92" y="172" font-family="'Liberation Sans','DejaVu Sans',sans-serif" font-size="24" letter-spacing="13" fill="#ffcf7d">HOTEL</text>
<text x="84" y="282" font-size="118" font-style="italic" fill="#ffe3f0" filter="url(#gp)">Afterglow</text>
<text x="92" y="346" font-family="'Liberation Sans','DejaVu Sans',sans-serif" font-size="22" letter-spacing="2" fill="#f4e3c1">Open from dusk. Everywhere.</text></g></svg>`;

const line = (c, inner, w = 9) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><defs>${glow("g", c, 4)}</defs><g fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" filter="url(#g)">${inner}</g></svg>`;
const emoji = {
  ag_key: line("#ffb454", '<circle cx="42" cy="64" r="22"/><path d="M64 64h46M94 64v18M110 64v14"/>'),
  ag_moon: line("#a07bff", '<path d="M80 20a46 46 0 1 0 28 66A38 38 0 0 1 80 20z"/>'),
  ag_bell: line("#ffcf7d", '<path d="M22 86a42 42 0 0 1 84 0zM16 104h96M64 44V30M52 28h24"/>'),
  ag_martini: line("#3fd8e8", '<path d="M20 26h88L64 72zM64 72v34M42 108h44M70 46l20-32"/>'),
  ag_404: line("#4be08a", '<path d="M36 112V18h56v94M20 112h88"/><path d="M78 66v2"/>'),
  ag_dnd: line("#ff5252", '<circle cx="64" cy="64" r="44"/><path d="M42 64h44"/>'),
};

(async () => {
  const browser = await chromium.launch();
  const shoot = async (name, svg, width, height) => {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.setContent(`<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`);
    await page.screenshot({ path: path.join(__dirname, "assets", `${name}.png`), omitBackground: true });
    await page.close();
  };
  await shoot("icon", icon, 512, 512);
  await shoot("banner", banner, 1500, 500);
  for (const [name, svg] of Object.entries(emoji)) await shoot(name, svg, 128, 128);
  await browser.close();
})();
