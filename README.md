# Bobine

Jeu de cartes à QR codes sur les répliques de films. On scanne une carte avec le téléphone, l'appli affiche la réplique ou joue l'extrait, et on place le film sur sa frise par année de sortie.

- `index.html`, `cartes.js`, `jsQR.js` : l'appli (site statique, à servir en HTTPS pour la caméra).
- `cartes.json` : la liste des cartes. Ne changez jamais l'`id` d'une carte déjà imprimée.
- `cartes-bobine-recto-verso.pdf` : 3 feuilles A4 à imprimer en recto verso (retournement sur le bord long, taille réelle), 24 cartes par feuille.
- `cartes-bobine.pdf` : variante sans recto verso, à plier et coller (12 cartes par page).
- `npm install && npm run servir` : sert l'appli en HTTPS sur le réseau local, sans rien mettre en ligne. Ouvrez sur le téléphone l'adresse affichée et acceptez l'avertissement de certificat.
- `npm install && npm run cartes` : régénère `cartes.js` et le PDF après une modification de `cartes.json`.

Les extraits vidéo sont lus par le lecteur intégré de YouTube ; aucun fichier vidéo n'est hébergé ici.
