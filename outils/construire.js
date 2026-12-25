// Construit, à partir de cartes.json : cartes.js (catalogue de l'appli) et, pour le jeu de base comme pour
// chaque paquet thématique, un PDF à plier (<nom>.pdf) et un PDF recto verso (<nom>-recto-verso.pdf),
// plus jetons-bobine.pdf. Les numéros déjà imprimés ne doivent jamais changer : on ajoute, on ne renumérote pas.
// Usage : npm run cartes
const fs = require("fs");
const path = require("path");
const qrcode = require("qrcode-generator");
const racine = path.join(__dirname, "..");
const cartes = JSON.parse(fs.readFileSync(path.join(racine, "cartes.json"), "utf8"));
// Une carte sans champ "p" appartient au jeu de base ; sinon "p" est le code de son paquet.
const PAQUETS = [
  { code: "", nom: "Jeu de base", fichier: "cartes-bobine" },
  { code: "c", nom: "Comédies françaises", fichier: "paquet-comedies" },
  { code: "a", nom: "Films d'animation", fichier: "paquet-animation" },
  { code: "r", nom: "Films récents", fichier: "paquet-recents" },
].map(p => ({ ...p, cartes: cartes.filter(c => (c.p || "") === p.code) })).filter(p => p.cartes.length);
const inconnues = cartes.filter(c => !PAQUETS.some(p => p.code === (c.p || "")));
if (inconnues.length) throw new Error("Paquet inconnu pour les cartes " + inconnues.map(c => c.id).join(", "));
if (new Set(cartes.map(c => c.id)).size !== cartes.length) throw new Error("Deux cartes portent le même numéro.");

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// 1. Catalogue de l'appli
const catalogue = {};
for (const c of cartes) catalogue[c.id] = { t: c.t, y: c.y, q: c.q, ...(c.p ? { p: c.p } : {}), ...(c.yt ? { yt: c.yt } : {}) };
const sommaire = PAQUETS.map(p => ({ code: p.code, nom: p.nom, pdf: p.fichier + "-recto-verso.pdf", n: p.cartes.length, de: p.cartes[0].id, a: p.cartes[p.cartes.length - 1].id }));
const js = v => JSON.stringify(v).replace(/</g, "\\u003c");
fs.writeFileSync(path.join(racine, "cartes.js"), "window.CARTES=" + js(catalogue) + ";\nwindow.PAQUETS=" + js(sommaire) + ";\n");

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
const mention = (c, paquet) => `${paquet.code ? esc(paquet.nom.toUpperCase()) : c.yt ? "EXTRAIT VIDÉO" : "RÉPLIQUE"} · ${c.id}`;
const PAR_PAGE = 12;
function planchesPliees(paquet) {
const cartes = paquet.cartes, pages = [];
for (let i = 0; i < cartes.length; i += PAR_PAGE) pages.push(cartes.slice(i, i + PAR_PAGE));
return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Bobine, planches de cartes</title>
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
  <div class="face verso"><span class="annee">${c.y}</span><span class="titre">${esc(c.t)}</span><span class="replique">« ${esc(c.q)} »</span><span class="num">${mention(c, paquet)}</span></div>
</div>`).join("")}</div>
<div class="pied"><span>Bobine · ${esc(paquet.nom)} · planche ${k + 1}/${pages.length}</span><span>Découpez sur les traits pleins, pliez sur les pointillés, collez dos à dos. Le QR est le recto, l'année le verso.</span></div></section>`).join("")}
</body></html>`;
}

// 3. Planches recto verso (imprimante avec recto verso automatique, retournement sur le bord long)
// Une feuille = une page de QR codes puis une page de réponses, colonnes inversées pour tomber au dos de la bonne carte.
const COLS = 4, LIGNES = 6, PAR_FEUILLE = COLS * LIGNES;
const miroir = f => {
  const dos = [];
  for (let l = 0; l < LIGNES; l++) for (let c = COLS - 1; c >= 0; c--) dos.push(f[l * COLS + c] || null);
  return dos;
};
function planchesRV(paquet) {
const cartes = paquet.cartes, feuilles = [], marque = paquet.code ? "BOBINE · " + esc(paquet.nom.toUpperCase()) : "BOBINE";
for (let i = 0; i < cartes.length; i += PAR_FEUILLE) feuilles.push(cartes.slice(i, i + PAR_FEUILLE));
return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Bobine, planches recto verso</title>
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
  <div class="tete"><span>▲ HAUT DE LA FEUILLE · RECTO ${k + 1}/${feuilles.length} (QR codes)</span><span>${marque}</span></div>
  <span class="repere" style="left:103.5mm"></span>
  <div class="grille">${f.map(c => `<div class="face">${svgQR("BOBINE:" + c.id)}<span class="marque">BOBINE · ${c.id}</span></div>`).join("")}</div>
  <div class="pied"><span>Recto verso · retourner sur le BORD LONG · taille réelle 100 %</span><span>Découpez en suivant les traits de ce côté.</span></div>
</section>
<section class="page verso">
  <div class="tete"><span>▲ HAUT DE LA FEUILLE · VERSO ${k + 1}/${feuilles.length} (réponses)</span><span>${marque}</span></div>
  <span class="repere" style="left:103.5mm"></span>
  <div class="grille">${miroir(f).map(c => c ? `<div class="face"><span class="annee">${c.y}</span><span class="titre">${esc(c.t)}</span><span class="replique">« ${esc(c.q)} »</span><span class="num">${mention(c, paquet)}</span></div>` : `<div class="face"></div>`).join("")}</div>
  <div class="pied"><span>Par transparence, le repère rond du haut doit tomber sur celui du recto.</span><span>Ne découpez pas de ce côté.</span></div>
</section>`).join("")}
</body></html>`;
}

// 4. Jetons : une feuille de 48 jetons à découper (impression sur une seule face)
const htmlJetons = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Bobine, jetons</title>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,800&family=Limelight&display=swap" rel="stylesheet">
<style>
@page{size:A4;margin:0}
*{box-sizing:border-box}
html,body{margin:0;background:#fff;color:#000;font-family:"Bricolage Grotesque",Arial,sans-serif}
.page{width:210mm;height:297mm;padding:12mm 12mm 0;position:relative}
.tete{font-weight:800;font-size:9pt;letter-spacing:.06em;display:flex;justify-content:space-between;margin-bottom:5mm}
.grille{display:grid;grid-template-columns:repeat(6,31mm);grid-auto-rows:31mm;justify-items:center;align-items:center}
.jeton{width:28mm;height:28mm;border-radius:50%;border:.35mm solid #000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.4mm;position:relative}
.jeton::before{content:"";position:absolute;inset:1.3mm;border-radius:50%;border:.25mm dashed #555}
.jeton b{font-family:"Limelight",serif;font-size:19pt;line-height:1;font-weight:400}
.jeton span{font-size:5.6pt;letter-spacing:.18em;font-weight:800}
.pied{position:absolute;left:12mm;right:12mm;bottom:6mm;font-size:7.5pt;color:#333;line-height:1.35}
</style></head><body><section class="page">
<div class="tete"><span>BOBINE · JETONS</span><span>À découper sur les cercles</span></div>
<div class="grille">${'<div class="jeton"><span>BOBINE</span><b>★</b><span>JETON</span></div>'.repeat(48)}</div>
<div class="pied">2 jetons par joueur au départ, 5 au maximum. On en gagne 1 en annonçant le bon titre. 1 jeton : l'indice de l'appli (la décennie) ou passer une carte. 3 jetons : poser d'office la carte suivante.</div>
</section></body></html>`;

// 5. Règles du jeu : une page A4
const ADRESSE = "https://schawnndev.github.io/bobine/";
function svgAdresse(texte) {
  const q = qrcode(0, "M");
  q.addData(texte);
  q.make();
  const n = q.getModuleCount(), m = 2;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg class="qr" viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" shape-rendering="crispEdges"><path d="${d}"/></svg>`;
}
const htmlRegles = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Bobine, règles du jeu</title>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=Limelight&display=swap" rel="stylesheet">
<style>
@page{size:A4;margin:0}
*{box-sizing:border-box}
html,body{margin:0;background:#fff;color:#000;font-family:"Bricolage Grotesque",Arial,sans-serif;font-size:9.3pt;line-height:1.33}
.page{width:210mm;height:297mm;padding:11mm 15mm 0;position:relative;overflow:hidden}
.tete{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:.6mm solid #000;padding-bottom:3mm}
h1{font-family:"Limelight",serif;font-weight:400;font-size:40pt;line-height:.9;margin:0}
.tete p{margin:0;text-align:right;font-size:9pt;font-weight:600;letter-spacing:.04em}
.chapo{font-size:11pt;margin:3.6mm 0 2.4mm;text-wrap:pretty}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:0 9mm}
h2{font-size:8.5pt;letter-spacing:.16em;text-transform:uppercase;font-weight:800;margin:3.6mm 0 1.5mm;padding-bottom:.9mm;border-bottom:.25mm solid #000}
p{margin:0 0 1.6mm}
ol,ul{margin:0;padding-left:5mm}
li{margin-bottom:1mm}
ol li::marker{font-weight:800}
b{font-weight:800}
.frise{display:flex;align-items:center;gap:1.6mm;margin:2.5mm 0 1mm}
.frise span{border:.3mm solid #000;border-radius:1.2mm;width:15mm;height:11mm;display:flex;align-items:center;justify-content:center;font-family:"Limelight",serif;font-size:11.5pt}
.frise .q{border-style:dashed;font-family:inherit;font-weight:800;font-size:13pt}
.frise i{font-style:normal;font-size:8pt;color:#333}
.legende{font-size:8.4pt;color:#333;margin:0 0 1mm}
table{border-collapse:collapse;width:100%;font-size:9pt;margin-top:.6mm}
td{padding:1.1mm 0;border-bottom:.2mm solid #999;vertical-align:top}
td:first-child{font-weight:800;white-space:nowrap;padding-right:3mm}
.appli{display:flex;gap:4mm;align-items:center;border:.3mm solid #000;border-radius:2mm;padding:3mm;margin-top:1mm}
.appli .qr{width:23mm;height:23mm;flex:none}
.appli p{margin:0;font-size:8.8pt}
.appli .adresse{font-weight:800;font-size:9.4pt;word-break:break-all}
.pied{position:absolute;left:15mm;right:15mm;bottom:7mm;font-size:7.5pt;color:#444;display:flex;justify-content:space-between;border-top:.2mm solid #999;padding-top:1.6mm}
</style></head><body><section class="page">
<div class="tete"><h1>Bobine</h1><p>LE JEU DES RÉPLIQUES DE FILMS<br>2 à 8 joueurs ou équipes · environ 30 minutes</p></div>
<p class="chapo">Une réplique, une scène : de quel film s'agit-il, et surtout de quand date-t-il ? Chacun construit sa frise de films, du plus ancien au plus récent. Le premier à aligner <b>8 cartes</b> gagne.</p>
<div class="cols">
<div>
<h2>Matériel</h2>
<ul>
<li>Les cartes : un QR code d'un côté, l'année, le titre et la réplique de l'autre.</li>
<li>Les jetons.</li>
<li>Un téléphone avec l'appli, qui passe de main en main.</li>
</ul>
<div class="appli">${svgAdresse(ADRESSE)}<div><p>L'appli s'ouvre dans le navigateur du téléphone, sans rien installer :</p><p class="adresse">${ADRESSE.replace("https://", "")}</p><p>Autorisez la caméra, et montez le son.</p></div></div>
<h2>Mise en place</h2>
<ol>
<li>Mélangez les cartes et formez une pioche, <b>QR codes visibles</b>. On ne regarde jamais le dos d'une carte de la pioche.</li>
<li>Chaque joueur prend une carte et la pose devant lui, <b>année visible</b> : c'est le début de sa frise.</li>
<li>Chaque joueur reçoit <b>2 jetons</b>.</li>
<li>Le dernier à être allé au cinéma commence.</li>
</ol>
<h2>À votre tour</h2>
<ol>
<li><b>Piochez</b> une carte sans la retourner et <b>scannez</b> son QR code. L'appli affiche la réplique ou joue l'extrait derrière un rideau.</li>
<li><b>Placez</b> la carte dans votre frise, QR code visible, là où vous pensez que le film se situe : avant, après ou entre deux cartes.</li>
<li>Si vous le voulez, <b>annoncez le titre</b> du film.</li>
<li><b>Retournez</b> la carte.<br>Bien placée : elle reste dans votre frise, année visible.<br>Mal placée : elle part à la défausse.</li>
<li>Bon titre annoncé : vous gagnez <b>1 jeton</b>, que la carte soit bien placée ou non.</li>
</ol>
<div class="frise"><span>1966</span><i>◀</i><span class="q">?</span><i>▶</i><span>1985</span><span>2001</span></div>
<p class="legende">Ici, la carte est bien placée si le film date de 1966 à 1985. Deux films de la même année se placent dans l'ordre que l'on veut.</p>
</div>
<div>
<h2>Les jetons</h2>
<p>On en gagne 1 à chaque bon titre annoncé. On n'en garde jamais plus de 5.</p>
<table>
<tr><td>1 jeton</td><td><b>Indice.</b> Touchez « Indice » dans l'appli : elle donne la décennie du film.</td></tr>
<tr><td>1 jeton</td><td><b>Passer.</b> Défaussez la carte sans la retourner et piochez-en une autre.</td></tr>
<tr><td>3 jetons</td><td><b>Carte d'office.</b> Piochez une carte, retournez-la et placez-la au bon endroit dans votre frise, sans rien deviner. Cela remplace votre tour.</td></tr>
</table>
<h2>Fin de la partie</h2>
<p>Le premier joueur dont la frise compte <b>8 cartes</b> gagne. Les autres terminent le tour de table : en cas d'égalité, celui qui a le plus de jetons l'emporte.</p>
<h2>Dans l'appli</h2>
<ul>
<li><b>Voir l'image</b> lève le rideau : à réserver aux cas difficiles, l'image aide beaucoup.</li>
<li><b>Rejouer</b> relance l'extrait, <b>Lire la réplique</b> l'affiche en texte.</li>
<li><b>Révéler la réponse</b> montre le film et l'année, comme le dos de la carte.</li>
<li><b>Signaler la carte</b> note un extrait qui ne convient pas.</li>
<li>Sans caméra, tapez le numéro imprimé sous le QR code.</li>
</ul>
<h2>Variantes</h2>
<ul>
<li><b>Partie courte :</b> on joue en 6 cartes.</li>
<li><b>En équipes :</b> une frise par équipe, on se concerte à voix haute.</li>
<li><b>Avec de jeunes enfants :</b> ils commencent avec 4 jetons et l'indice est gratuit pour eux.</li>
<li><b>Cinéphiles :</b> pour garder la carte, il faut aussi donner le titre.</li>
<li><b>Paquets thématiques :</b> comédies françaises, animation, films récents. Jouez-les seuls ou mélangés au jeu de base.</li>
</ul>
<h2>Cas particuliers</h2>
<ul>
<li>Pioche vide : mélangez la défausse pour en refaire une.</li>
<li>L'extrait ne se lance pas : touchez « Lire la réplique ».</li>
<li>Pour le titre, on accepte le nom courant du film, sans chipoter sur les sous-titres.</li>
</ul>
</div>
</div>
<div class="pied"><span>Bobine · règles du jeu</span><span>Les extraits sont lus sur YouTube : il faut une connexion à Internet.</span></div>
</section></body></html>`;

(async () => {
  const { chromium } = require("playwright");
  const nav = await chromium.launch();
  const page = await nav.newPage();
  const brouillon = path.join(racine, "outils", "planches.html");
  async function pdf(html, fichier) {
    fs.writeFileSync(brouillon, html);
    await page.goto("file://" + brouillon);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    await page.pdf({ path: path.join(racine, fichier), format: "A4", printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  }
  for (const p of PAQUETS) {
    await pdf(planchesPliees(p), p.fichier + ".pdf");
    await pdf(planchesRV(p), p.fichier + "-recto-verso.pdf");
    console.log(`${p.nom} : ${p.cartes.length} cartes (${p.cartes[0].id} à ${p.cartes[p.cartes.length - 1].id}), ${Math.ceil(p.cartes.length / PAR_PAGE)} planches à plier, ${Math.ceil(p.cartes.length / PAR_FEUILLE)} feuilles recto verso, ${p.cartes.filter(c => c.yt).length} extraits vidéo`);
  }
  await pdf(htmlJetons, "jetons-bobine.pdf");
  await pdf(htmlRegles, "regles-bobine.pdf");
  // Tout ce qui s'ajoute au jeu de base en un seul PDF recto verso : les paquets, les jetons (dos blanc), puis les règles.
  const vide = path.join(racine, "outils", "vide.pdf");
  fs.writeFileSync(brouillon, "<!DOCTYPE html><html><head><style>@page{size:A4;margin:0}</style></head><body></body></html>");
  await page.goto("file://" + brouillon);
  await page.pdf({ path: vide, format: "A4" });
  try {
    require("child_process").execFileSync("pdfunite", [
      ...PAQUETS.filter(p => p.code).map(p => path.join(racine, p.fichier + "-recto-verso.pdf")),
      path.join(racine, "jetons-bobine.pdf"), vide, path.join(racine, "regles-bobine.pdf"),
      path.join(racine, "nouveautes-a-imprimer.pdf"),
    ]);
  } catch (e) { console.log("nouveautes-a-imprimer.pdf non construit (pdfunite absent) : " + e.message.split("\n")[0]); }
  fs.unlinkSync(vide);
  fs.unlinkSync(brouillon);
  await nav.close();
})();
