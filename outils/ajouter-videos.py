#!/usr/bin/env python3
"""Ajoute ou remplace l'extrait vidéo de cartes existantes, sans toucher aux numéros ni aux QR codes.
Usage : python3 outils/ajouter-videos.py 12=QxMuu0geM-8 38=texte …  puis  npm run cartes
« texte » retire l'extrait : la carte n'affiche plus que sa réplique."""
import json, re, sys, pathlib
chemin = pathlib.Path(__file__).resolve().parent.parent / "cartes.json"
cartes = json.loads(chemin.read_text(encoding="utf-8"))
par_id = {c["id"]: c for c in cartes}
for arg in sys.argv[1:]:
    num, video = arg.split("=", 1)
    assert num in par_id, f"carte inconnue : {num}"
    if video == "texte":
        par_id[num].pop("yt", None)
        continue
    assert re.fullmatch(r"[A-Za-z0-9_-]{11}", video), f"identifiant YouTube invalide : {video}"
    par_id[num]["yt"] = {"id": video, "s": 0}
chemin.write_text("[\n" + ",\n".join(json.dumps(c, ensure_ascii=False) for c in cartes) + "\n]\n", encoding="utf-8")
print(sum(1 for c in cartes if "yt" in c), "cartes avec vidéo sur", len(cartes))
