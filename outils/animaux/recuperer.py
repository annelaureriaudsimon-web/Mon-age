"""Récupère une photo libre par animal (Wikimedia Commons), avec auteur et licence.

Pour chaque animal de animaux.tsv : on cherche dans Wikidata l'espèce par son nom
scientifique, on prend ses images (propriété P18), puis on télécharge les deux premières
en 900 px de large avec leurs informations (auteur, licence) depuis Commons.
Lancé par .github/workflows/animaux.yml ; le résultat va dans le dossier « brut/ ».
"""
import csv, json, os, re, time, urllib.parse, urllib.request, html

UA = "DevineAnimal/1.0 (https://github.com/%s; jeu educatif)" % os.environ.get("GITHUB_REPOSITORY", "")
ICI = os.path.dirname(os.path.abspath(__file__))
SORTIE = os.environ.get("SORTIE", "brut")
os.makedirs(os.path.join(SORTIE, "photos"), exist_ok=True)

def lire(url, donnees=None):
    req = urllib.request.Request(url, data=donnees, headers={"User-Agent": UA, "Accept": "application/json"})
    for essai in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except Exception as e:
            print("nouvel essai", url[:90], e); time.sleep(3 + 3 * essai)
    raise RuntimeError("échec " + url)

animaux = []
with open(os.path.join(ICI, "animaux.tsv"), encoding="utf-8") as f:
    for l in f:
        if l.startswith("#") or not l.strip(): continue
        c = l.rstrip("\n").split("\t") + [""]
        animaux.append({"id": c[0], "categorie": c[1], "nom": c[2], "latins": c[3].split("|"), "impose": c[4].strip()})

# 1. Wikidata : images de chaque espèce
noms = sorted({n for a in animaux for n in a["latins"]})
requete = """SELECT ?n ?item ?img WHERE { VALUES ?n { %s } ?item wdt:P225 ?n . OPTIONAL { ?item wdt:P18 ?img } }""" % " ".join(json.dumps(n) for n in noms)
res = json.loads(lire("https://query.wikidata.org/sparql?format=json&query=" + urllib.parse.quote(requete)))
images, items = {}, {}
for b in res["results"]["bindings"]:
    n = b["n"]["value"]; items.setdefault(n, b["item"]["value"].rsplit("/", 1)[1])
    if "img" in b:
        fic = urllib.parse.unquote(b["img"]["value"].rsplit("/", 1)[1])
        images.setdefault(n, [])
        if fic not in images[n]: images[n].append(fic)

for a in animaux:
    cands = [a["impose"]] if a["impose"] else []
    for n in a["latins"]:
        for fic in images.get(n, []):
            if fic not in cands: cands.append(fic)
    a["candidats"] = cands[:4]
    a["wikidata"] = next((items[n] for n in a["latins"] if n in items), "")

# 2. Commons : liens des miniatures, auteur, licence
def nettoyer(t):
    t = re.sub(r"<[^>]+>", "", t or ""); return html.unescape(re.sub(r"\s+", " ", t)).strip()
infos = {}
tous = sorted({f for a in animaux for f in a["candidats"]})
for i in range(0, len(tous), 20):
    titres = "|".join("File:" + f for f in tous[i:i + 20])
    # les catégories cachées donnent toutes les licences (un fichier GFDL est souvent aussi en CC BY-SA)
    q = urllib.parse.urlencode({"action": "query", "format": "json", "prop": "imageinfo|categories", "iiprop": "url|extmetadata|size|mime",
                                "iiurlwidth": "900", "titles": titres, "formatversion": "2", "cllimit": "max", "clshow": "hidden"})
    r = json.loads(lire("https://commons.wikimedia.org/w/api.php?" + q))
    norm = {n["to"]: n["from"] for n in r["query"].get("normalized", [])}
    for p in r["query"]["pages"]:
        if "imageinfo" not in p: continue
        ii = p["imageinfo"][0]; m = ii.get("extmetadata", {})
        nom = norm.get(p["title"], p["title"])[5:]
        infos[nom] = {"fichier": p["title"][5:], "miniature": ii.get("thumburl", ii["url"]), "page": ii.get("descriptionurl", ""),
                      "largeur": ii.get("width"), "hauteur": ii.get("height"), "mime": ii.get("mime"),
                      "auteur": nettoyer(m.get("Artist", {}).get("value")), "licence": nettoyer(m.get("LicenseShortName", {}).get("value")),
                      "licence_url": nettoyer(m.get("LicenseUrl", {}).get("value")), "description": nettoyer(m.get("ImageDescription", {}).get("value"))[:200],
                      "licences_toutes": [c["title"][9:] for c in p.get("categories", []) if re.search(r"CC|GFDL|domain|PD|Attribution", c["title"])]}
    time.sleep(1)

# 3. Téléchargement : la photo imposée, sinon les trois premiers candidats
resultat = []
for a in animaux:
    a["photos"] = []
    for k, fic in enumerate(a["candidats"][:1 if a["impose"] else 3]):
        inf = infos.get(fic)
        if not inf: continue
        ext = ".png" if inf["mime"] == "image/png" or inf["miniature"].endswith(".png") else ".jpg"
        chemin = "photos/%s-%d%s" % (a["id"], k + 1, ext)
        try:
            open(os.path.join(SORTIE, chemin), "wb").write(lire(inf["miniature"]))
            a["photos"].append(dict(inf, local=chemin))
        except Exception as e:
            print("ECHEC", a["id"], fic, e)
        time.sleep(0.6)
    resultat.append({k: a[k] for k in ("id", "categorie", "nom", "latins", "wikidata", "candidats", "photos")})
    print(a["id"], len(a["candidats"]), "candidats,", len(a["photos"]), "photos")

json.dump(resultat, open(os.path.join(SORTIE, "animaux-meta.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
