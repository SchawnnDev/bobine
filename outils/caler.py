#!/usr/bin/env python3
"""Cherche la réplique de chaque carte dans les sous-titres horodatés de son extrait (outils/.sous-titres/).
Affiche, par carte : durée, meilleur passage trouvé, score de ressemblance (0 à 1) et horodatage.
Usage : python3 outils/caler.py                       (rapport seul)
        python3 outils/caler.py --appliquer 0.8 [--forcer 05,09] [--sauf 64] [--depuis 73]
        python3 outils/caler.py --regler 54=12-60 48=0-35      (début-fin en secondes, à la main)
--appliquer écrit dans cartes.json le début et la fin de l'extrait (12 s avant la réplique, 8 s après)
pour les extraits de plus de 50 s dont le score atteint le seuil, puis il faut relancer npm run cartes."""
import json, re, sys, unicodedata, pathlib, difflib
racine = pathlib.Path(__file__).resolve().parent.parent
args = sys.argv[1:]
chemin = pathlib.Path(args[args.index("--fichier") + 1]) if "--fichier" in args else racine / "cartes.json"
cartes = json.loads(chemin.read_text(encoding="utf-8"))
def option(nom, defaut=None):
    return args[args.index(nom) + 1] if nom in args else defaut
seuil = float(option("--appliquer", "9"))
forcer = set(filter(None, option("--forcer", "").split(",")))
sauf = set(filter(None, option("--sauf", "").split(",")))
depuis = int(option("--depuis", "0"))
def ecrire():
    chemin.write_text("[\n" + ",\n".join(json.dumps(c, ensure_ascii=False) for c in cartes) + "\n]\n", encoding="utf-8")
if "--regler" in args:
    par_id = {c["id"]: c for c in cartes}
    for a in args[args.index("--regler") + 1:]:
        num, plage = a.split("="); d, f = plage.split("-")
        par_id[num]["yt"]["s"] = int(d)
        if f and int(f): par_id[num]["yt"]["e"] = int(f)
        else: par_id[num]["yt"].pop("e", None)
    ecrire(); sys.exit()
def norme(s):
    s = unicodedata.normalize("NFD", s.lower().replace("œ", "oe"))
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return re.sub(r"[^a-z0-9]+", " ", s).split()
for c in cartes:
    if "yt" not in c or int(c["id"]) < depuis: continue
    f = racine / "outils" / ".sous-titres" / (c["yt"]["id"] + ".json")
    st = json.loads(f.read_text()) if f.exists() else {"aucun": True}
    if st.get("aucun"):
        print(f'{c["id"]} | {c["t"][:28]} | {st.get("duree")}s | PAS DE SOUS-TITRES'); continue
    mots = [(t, n) for t, m in st["mots"] for n in norme(m)]
    q = norme(c["q"]); cible = " ".join(q); meilleur = (0, 0, 0)
    for n in range(max(1, len(q) - 3), len(q) + 4):
        for i in range(0, max(1, len(mots) - n + 1)):
            r = difflib.SequenceMatcher(None, cible, " ".join(m for _, m in mots[i:i + n])).ratio()
            if r > meilleur[0]: meilleur = (r, i, n)
    r, i, n = meilleur
    fin = (mots[min(i + n, len(mots)) - 1][0] + 2) if mots else 0
    duree = st.get("duree") or 0
    if mots and duree > 50 and c["id"] not in sauf and (r >= seuil or c["id"] in forcer):
        debut = int(mots[i][0] - 12); debut = 0 if debut < 6 else debut
        c["yt"]["s"] = debut
        if duree - (fin + 6) >= 6: c["yt"]["e"] = int(fin + 6)
        else: c["yt"].pop("e", None)
    print(f'{c["id"]} | {c["t"][:28]} | {st.get("duree")}s {st["langue"]} | {r:.2f} | {mots[i][0] if mots else 0:.0f}–{fin:.0f}s | {" ".join(m for _, m in mots[i:i+n])}  ⟵ {cible}')
if seuil <= 1: ecrire()
