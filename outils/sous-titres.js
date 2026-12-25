// Récupère les sous-titres horodatés (automatiques ou non) des extraits YouTube, via le lecteur intégré.
// Usage : node outils/sous-titres.js [ID …]   (sans argument : toutes les vidéos de cartes.json)
// Résultat : outils/.sous-titres/ID.json = { id, langue, genre, duree, mots: [[secondes, "mot"], …] } ou { id, aucun: true }
const fs = require("fs");
const path = require("path");
const http = require("http");
const { chromium } = require("playwright");

const racine = path.join(__dirname, "..");
const cache = path.join(__dirname, ".sous-titres");
fs.mkdirSync(cache, { recursive: true });
let ids = process.argv.slice(2);
if (!ids.length) ids = JSON.parse(fs.readFileSync(path.join(racine, "cartes.json"), "utf8")).filter(c => c.yt).map(c => c.yt.id);
ids = [...new Set(ids)].filter(id => !fs.existsSync(path.join(cache, id + ".json")));

(async () => {
  if (!ids.length) { console.log("Rien à récupérer : tout est déjà en cache."); return; }
  const srv = http.createServer((q, s) => {
    const v = new URL(q.url, "http://x").searchParams.get("v") || "";
    s.setHeader("Content-Type", "text/html");
    s.end(`<iframe width="640" height="360" src="https://www.youtube.com/embed/${v.replace(/[^\w-]/g, "")}?hl=fr" allow="autoplay"></iframe>`);
  }).listen(0);
  const port = srv.address().port;
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 800, height: 500 }, locale: "fr-FR" });

  async function un(id) {
    const page = await ctx.newPage();
    let reponse = null;
    page.on("response", async r => {
      if (!r.url().includes("/youtubei/v1/player")) return;
      try { const d = await r.json(); if (d.videoDetails || d.playabilityStatus) reponse = d; } catch (e) {}
    });
    try {
      await page.goto(`http://localhost:${port}/?v=${id}`);
      await page.waitForTimeout(3500);
      for (let essai = 0; essai < 2 && !reponse; essai++) { await page.mouse.click(330, 190); await page.waitForTimeout(6000); }
      let res = { id, aucun: true };
      if (reponse) {
        const pistes = reponse.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
        const piste = pistes.find(p => (p.languageCode || "").startsWith("fr")) || pistes[0];
        const duree = Number(reponse.videoDetails?.lengthSeconds) || null;
        res = { id, aucun: true, duree, statut: reponse.playabilityStatus?.status };
        if (piste) {
          const t = await ctx.request.get(piste.baseUrl + "&fmt=json3");
          const j = JSON.parse(await t.text());
          const mots = [];
          for (const ev of j.events || []) for (const seg of ev.segs || []) {
            const temps = ((ev.tStartMs || 0) + (seg.tOffsetMs || 0)) / 1000;
            for (const m of String(seg.utf8 || "").split(/\s+/)) if (m.trim()) mots.push([Math.round(temps * 10) / 10, m.trim()]);
          }
          res = { id, langue: piste.languageCode, genre: piste.kind || "manuel", duree, mots };
        }
      }
      fs.writeFileSync(path.join(cache, id + ".json"), JSON.stringify(res));
      console.log(id, res.aucun ? "pas de sous-titres" + (reponse ? "" : " (lecteur muet)") : `${res.langue}/${res.genre} ${res.mots.length} mots`);
    } catch (e) { console.log(id, "erreur", e.message.split("\n")[0]); }
    await page.close();
  }
  const file = [...ids];
  await Promise.all(Array.from({ length: 3 }, async () => { while (file.length) await un(file.shift()); }));
  await nav.close(); srv.close();
})();
