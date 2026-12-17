"""Prépare les photos et les données de « Devine l'animal ».

Usage : python3 outils/animaux/construire.py <dossier de la branche animaux-bruts>
- lit animaux.tsv (catégories, noms), anecdotes.tsv (le savais-tu, nom anglais)
  et animaux-meta.json (photos téléchargées depuis Wikimedia Commons, auteurs, licences) ;
- réduit chaque photo (560 × 460 au plus) et l'enregistre en WebP dans images/animaux/ ;
- écrit data/animaux.json et sa copie data/animaux.js (pour ouvrir le jeu sans serveur).
"""
import json, os, re, sys
from PIL import Image

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(os.path.dirname(ICI))
BRUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RACINE, "..", "animaux-bruts")
LARGEUR_MAX, HAUTEUR_MAX, QUALITE = 560, 460, 64


def lire_tsv(nom):
    lignes = []
    for l in open(os.path.join(ICI, nom), encoding="utf-8"):
        if l.startswith("#") or not l.strip():
            continue
        lignes.append(l.rstrip("\n").split("\t"))
    return lignes


def licence_libre(p):
    """La licence à afficher : on préfère une licence Creative Commons ou le domaine public à la GFDL."""
    toutes = p.get("licences_toutes", [])
    if not p["licence"].startswith("GFDL"):
        return p["licence"]
    for c in toutes:
        m = re.match(r"CC-(BY(?:-SA)?)-([\d.]+)", c)
        if m:
            return f"CC {m.group(1)} {m.group(2)}"
        if c.startswith(("PD", "CC0")) or "domain" in c:
            return "Domaine public"
    return None  # GFDL seule : on n'en veut pas


animaux = lire_tsv("animaux.tsv")
anecdotes = {c[0]: {"en": c[1], "anecdote": c[2]} for c in lire_tsv("anecdotes.tsv")}
meta = {a["id"]: a for a in json.load(open(os.path.join(BRUT, "animaux-meta.json"), encoding="utf-8"))}

os.makedirs(os.path.join(RACINE, "images", "animaux"), exist_ok=True)
sortie, manquants, poids = [], [], 0
for c in animaux:
    ident, categorie, nom = c[0], c[1], c[2]
    m = meta.get(ident)
    photo = None
    for p in (m or {}).get("photos", []):
        lic = licence_libre(p)
        if lic:
            photo = dict(p, licence=lic)
            break
    if not photo or ident not in anecdotes:
        manquants.append(ident)
        continue
    im = Image.open(os.path.join(BRUT, photo["local"])).convert("RGB")
    im.thumbnail((LARGEUR_MAX, HAUTEUR_MAX), Image.LANCZOS)
    chemin = f"images/animaux/{ident}.webp"
    im.save(os.path.join(RACINE, chemin), "WEBP", quality=QUALITE, method=6)
    poids += os.path.getsize(os.path.join(RACINE, chemin))
    auteur = re.sub(r"\s+", " ", photo["auteur"] or "").strip() or "auteur inconnu"
    if len(auteur) > 90:
        auteur = auteur[:87].rstrip() + "…"
    sortie.append({
        "id": ident, "categorie": categorie, "nom": nom, "en": anecdotes[ident]["en"], "anecdote": anecdotes[ident]["anecdote"],
        "photo": chemin, "largeur": im.width, "hauteur": im.height,
        "auteur": auteur, "licence": photo["licence"], "fichier": photo["fichier"], "page": photo["page"], "wikidata": m.get("wikidata", "")
    })

json.dump(sortie, open(os.path.join(RACINE, "data", "animaux.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
with open(os.path.join(RACINE, "data", "animaux.js"), "w", encoding="utf-8") as f:
    f.write("/* Copie de data/animaux.json, pour ouvrir le jeu sans serveur. Généré par outils/animaux/construire.py */\n")
    f.write("window.ANIMAUX = " + json.dumps(sortie, ensure_ascii=False) + ";\n")
print(f"{len(sortie)} animaux, photos : {poids / 1024:.0f} Ko au total")
if manquants:
    print("SANS PHOTO OU SANS ANECDOTE :", ", ".join(manquants))
