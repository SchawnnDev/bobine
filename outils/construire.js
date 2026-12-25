// Construit, à partir de cartes.json : cartes.js (catalogue de l'appli), cartes-bobine.pdf (planches à plier)
// et cartes-bobine-recto-verso.pdf (planches pour impression recto verso).
// Usage : npm run cartes
const fs = require("fs");
const path = require("path");
const qrcode = require("qrcode-generator");
const racine = path.join(__dirname, "..");
const cartes = JSON.parse(fs.readFileSync(path.join(racine, "cartes.json"), "utf8"));

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// 1. Catalogue de l'appli
const catalogue = {};
for (const c of cartes) catalogue[c.id] = { t: c.t, y: c.y, q: c.q, ...(c.yt ? { yt: c.yt } : {}) };
fs.writeFileSync(path.join(racine, "cartes.js"), "window.CARTES=" + JSON.stringify(catalogue).replace(/</g, "\\u003c") + ";\n");

// 2. Planches
function svgQR(texte) {
  const q = qrcode(1, "H");            // version 1, correction maximale : gros modules, faciles à scanner
  q.addData(texte, "Alphanumeric");
  q.make();
  const n = q.getModuleCount(), m = 4;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg class="qr" viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" shape-rendering="crispEdges"><path d="${d}"/></svg>`;
}
const PAR_PAGE = 12;
const pages = [];
for (let i = 0; i < cartes.length; i += PAR_PAGE) pages.push(cartes.slice(i, i + PAR_PAGE));
const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Bobine, planches de cartes</title>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=Limelight&display=swap" rel="stylesheet">
<style>
@page{size:A4;margin:0}
*{box-sizing:border-box}
html,body{margin:0;background:#fff;color:#000;font-family:"Bricolage Grotesque",Arial,sans-serif}
.page{width:210mm;height:297mm;padding:10.5mm 9mm 0;position:relative;page-break-after:always;overflow:hidden}
.page:last-child{page-break-after:auto}
.grille{display:grid;grid-template-columns:repeat(4,48mm);grid-auto-rows:92mm;border-left:.2mm solid #555;border-top:.2mm solid #555;width:192.2mm}
.carte{border-right:.2mm solid #555;border-bottom:.2mm solid #555;display:flex;flex-direction:column}
.face{height:46mm;padding:2.5mm 3mm;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;overflow:hidden}
.recto{border-bottom:.2mm dashed #999;gap:.6mm}
.qr{width:33mm;height:33mm;display:block}
.marque{font-family:"Limelight",serif;font-size:8pt;letter-spacing:.04em;line-height:1}
.verso{transform:rotate(180deg);gap:1mm}
.annee{font-family:"Limelight",serif;font-size:27pt;line-height:1}
.titre{font-weight:800;font-size:8.6pt;line-height:1.15;text-wrap:balance}
.replique{font-size:6.6pt;line-height:1.2;color:#333;text-wrap:balance;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.num{font-size:5.5pt;color:#666;letter-spacing:.1em}
.pied{position:absolute;left:9mm;right:9mm;bottom:3.2mm;font-size:6.5pt;color:#444;display:flex;justify-content:space-between}
</style></head><body>
${pages.map((p, k) => `<section class="page"><div class="grille">${p.map(c => `
<div class="carte">
  <div class="face recto">${svgQR("BOBINE:" + c.id)}<span class="marque">BOBINE · ${c.id}</span></div>
  <div class="face verso"><span class="annee">${c.y}</span><span class="titre">${esc(c.t)}</span><span class="replique">« ${esc(c.q)} »</span><span class="num">${c.yt ? "EXTRAIT VIDÉO" : "RÉPLIQUE"} · ${c.id}</span></div>
</div>`).join("")}</div>
<div class="pied"><span>Bobine · planche ${k + 1}/${pages.length}</span><span>Découpez sur les traits pleins, pliez sur les pointillés, collez dos à dos. Le QR est le recto, l'année le verso.</span></div></section>`).join("")}
</body></html>`;
fs.writeFileSync(path.join(racine, "outils", "planches.html"), html);

// 3. Planches recto verso (imprimante avec recto verso automatique, retournement sur le bord long)
// Une feuille = une page de QR codes puis une page de réponses, colonnes inversées pour tomber au dos de la bonne carte.
const COLS = 4, LIGNES = 6, PAR_FEUILLE = COLS * LIGNES;
const feuilles = [];
for (let i = 0; i < cartes.length; i += PAR_FEUILLE) feuilles.push(cartes.slice(i, i + PAR_FEUILLE));
const miroir = f => {
  const dos = [];
  for (let l = 0; l < LIGNES; l++) for (let c = COLS - 1; c >= 0; c--) dos.push(f[l * COLS + c] || null);
  return dos;
};
const htmlRV = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Bobine, planches recto verso</title>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=Limelight&display=swap" rel="stylesheet">
<style>
@page{size:A4;margin:0}
*{box-sizing:border-box}
html,body{margin:0;background:#fff;color:#000;font-family:"Bricolage Grotesque",Arial,sans-serif}
.page{width:210mm;height:297mm;padding:10.5mm 9mm 0;position:relative;page-break-after:always;overflow:hidden}
.page:last-child{page-break-after:auto}
.grille{display:grid;grid-template-columns:repeat(4,48mm);grid-auto-rows:46mm;width:192mm}
.face{padding:4mm;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;overflow:hidden}
.recto .face{outline:.2mm solid #555;gap:.6mm;padding:2.5mm 3mm}
.qr{width:33mm;height:33mm;display:block}
.marque{font-family:"Limelight",serif;font-size:8pt;letter-spacing:.04em;line-height:1}
.verso .face{gap:1mm}
.annee{font-family:"Limelight",serif;font-size:26pt;line-height:1}
.titre{font-weight:800;font-size:8.4pt;line-height:1.15;text-wrap:balance}
.replique{font-size:6.4pt;line-height:1.2;color:#333;text-wrap:balance;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.num{font-size:5.5pt;color:#666;letter-spacing:.1em}
.tete,.pied{position:absolute;left:9mm;right:9mm;font-size:7pt;color:#222;display:flex;justify-content:space-between;align-items:center}
.tete{top:3.6mm;font-weight:800;letter-spacing:.06em}
.pied{bottom:3.6mm;font-weight:400;color:#444;font-size:6.5pt}
.repere{position:absolute;top:4.2mm;width:3mm;height:3mm;border:.3mm solid #000;border-radius:50%}
.repere::before,.repere::after{content:"";position:absolute;background:#000}
.repere::before{left:50%;top:-1.2mm;bottom:-1.2mm;width:.2mm;margin-left:-.1mm}
.repere::after{top:50%;left:-1.2mm;right:-1.2mm;height:.2mm;margin-top:-.1mm}
</style></head><body>
${feuilles.map((f, k) => `
<section class="page recto">
  <div class="tete"><span>▲ HAUT DE LA FEUILLE · RECTO ${k + 1}/${feuilles.length} (QR codes)</span><span>BOBINE</span></div>
  <span class="repere" style="left:103.5mm"></span>
  <div class="grille">${f.map(c => `<div class="face">${svgQR("BOBINE:" + c.id)}<span class="marque">BOBINE · ${c.id}</span></div>`).join("")}</div>
  <div class="pied"><span>Recto verso · retourner sur le BORD LONG · taille réelle 100 %</span><span>Découpez en suivant les traits de ce côté.</span></div>
</section>
<section class="page verso">
  <div class="tete"><span>▲ HAUT DE LA FEUILLE · VERSO ${k + 1}/${feuilles.length} (réponses)</span><span>BOBINE</span></div>
  <span class="repere" style="left:103.5mm"></span>
  <div class="grille">${miroir(f).map(c => c ? `<div class="face"><span class="annee">${c.y}</span><span class="titre">${esc(c.t)}</span><span class="replique">« ${esc(c.q)} »</span><span class="num">${c.yt ? "EXTRAIT VIDÉO" : "RÉPLIQUE"} · ${c.id}</span></div>` : `<div class="face"></div>`).join("")}</div>
  <div class="pied"><span>Par transparence, le repère rond du haut doit tomber sur celui du recto.</span><span>Ne découpez pas de ce côté.</span></div>
</section>`).join("")}
</body></html>`;
fs.writeFileSync(path.join(racine, "outils", "planches-rv.html"), htmlRV);


(async () => {
  const { chromium } = require("playwright");
  const nav = await chromium.launch();
  const page = await nav.newPage();
  await page.goto("file://" + path.join(racine, "outils", "planches.html"));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.pdf({ path: path.join(racine, "cartes-bobine.pdf"), format: "A4", printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  await page.goto("file://" + path.join(racine, "outils", "planches-rv.html"));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.pdf({ path: path.join(racine, "cartes-bobine-recto-verso.pdf"), format: "A4", printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  await nav.close();
  console.log(`${cartes.length} cartes, ${pages.length} planches à plier, ${feuilles.length} feuilles recto verso, ${cartes.filter(c => c.yt).length} extraits vidéo`);
})();
