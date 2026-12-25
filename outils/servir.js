// Sert l'appli en HTTPS sur le réseau local, sans rien mettre en ligne.
// Usage : npm install, puis npm run servir. Le téléphone doit être sur le même Wi-Fi.
// Le certificat est auto-signé : le navigateur affiche un avertissement à accepter une fois.
const https = require("https");
const fs = require("fs");
const os = require("os");
const path = require("path");
const selfsigned = require("selfsigned");

const racine = path.join(__dirname, "..");
const PORT = Number(process.env.PORT) || 8443;
const SERVIS = { "/": "index.html", "/index.html": "index.html", "/cartes.js": "cartes.js", "/jsQR.js": "jsQR.js" };
// Les planches à imprimer (PDF à la racine) sont servies aussi, pour les liens « Cartes et jetons à imprimer ».
for (const f of fs.readdirSync(path.join(__dirname, ".."))) if (/^[\w-]+\.pdf$/.test(f)) SERVIS["/" + f] = f;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".pdf": "application/pdf" };

const adresses = Object.values(os.networkInterfaces()).flat().filter(a => a && a.family === "IPv4" && !a.internal).map(a => a.address);
const cert = selfsigned.generate([{ name: "commonName", value: "bobine.local" }], {
  days: 30, keySize: 2048, algorithm: "sha256",
  extensions: [{ name: "subjectAltName", altNames: [{ type: 2, value: "localhost" }, { type: 7, ip: "127.0.0.1" }, ...adresses.map(ip => ({ type: 7, ip }))] }],
});

https.createServer({ key: cert.private, cert: cert.cert }, (req, res) => {
  const fichier = SERVIS[req.url.split("?")[0]];
  if (!fichier) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); res.end("Introuvable"); return; }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(fichier)], "Cache-Control": "no-store" });
  fs.createReadStream(path.join(racine, fichier)).pipe(res);
}).listen(PORT, "0.0.0.0", () => {
  console.log("Bobine est servie sur votre réseau local. Sur le téléphone, ouvrez :");
  for (const ip of adresses) console.log(`  https://${ip}:${PORT}`);
  if (!adresses.length) console.log(`  https://localhost:${PORT} (aucune adresse réseau trouvée)`);
  console.log("Acceptez l'avertissement de certificat, puis autorisez la caméra. Ctrl+C pour arrêter.");
});
