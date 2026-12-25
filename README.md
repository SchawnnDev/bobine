# Bobine

Jeu de cartes à QR codes sur les répliques de films. On scanne une carte avec le téléphone, l'appli affiche la réplique ou joue l'extrait, et on place le film sur sa frise par année de sortie.

## Fichiers

- `index.html`, `cartes.js`, `jsQR.js` : l'appli (site statique, à servir en HTTPS pour la caméra).
- `cartes.json` : la liste des cartes. Ne changez jamais l'`id` d'une carte déjà imprimée : on ajoute des cartes, on ne renumérote pas.
- `cartes-bobine-recto-verso.pdf` : le jeu de base, 72 cartes (01 à 72) sur 3 feuilles A4 à imprimer en recto verso (retournement sur le bord long, taille réelle).
- `paquet-comedies-recto-verso.pdf`, `paquet-animation-recto-verso.pdf`, `paquet-recents-recto-verso.pdf` : trois paquets thématiques de 24 cartes (73 à 144), une feuille chacun. Ils se mélangent au jeu de base.
- Les mêmes fichiers sans `-recto-verso` : variante à plier et coller (12 cartes par page), pour une imprimante sans recto verso.
- `jetons-bobine.pdf` : une feuille de 48 jetons à découper.
- `regles-bobine.pdf` : les règles du jeu sur une page.
- `nouveautes-a-imprimer.pdf` : les trois paquets, les jetons et les règles réunis, à imprimer en recto verso en une fois (5 feuilles).

## Commandes

- `npm install && npm run servir` : sert l'appli en HTTPS sur le réseau local, sans rien mettre en ligne. Ouvrez sur le téléphone l'adresse affichée et acceptez l'avertissement de certificat.
- `npm install && npm run cartes` : régénère `cartes.js` et les PDF après une modification de `cartes.json`.
- `python3 outils/ajouter-videos.py 12=IDENTIFIANT 45=texte` : change l'extrait d'une carte, ou la repasse en texte.
- `node outils/sous-titres.js` puis `python3 outils/caler.py` : récupère les sous-titres horodatés des extraits et repère la réplique, pour caler le début et la fin de chaque extrait (voir l'aide en tête de `outils/caler.py`).

## Cartes

Une carte de `cartes.json` : `id` (numéro imprimé et contenu du QR code, `BOBINE:id`), `t` titre, `y` année, `q` réplique, `p` code du paquet (absent pour le jeu de base), et `yt` pour un extrait : identifiant YouTube `id`, début `s` et fin `e` en secondes.

Les extraits vidéo sont lus par le lecteur intégré de YouTube ; aucun fichier vidéo n'est hébergé ici. Le bouton « Signaler la carte » de l'appli note sur le téléphone les extraits à corriger.
