#!/usr/bin/env node
/*
  Vérifie les dates de naissance du jeu sur Wikidata, et repère les décès récents.
  (La bonne réponse est l'âge sur la photo : une personne décédée reste dans le jeu,
  le script ajoute seulement sa date de décès pour que la révélation l'indique.)

  Utilisation (dans un terminal, depuis le dossier du jeu) :
    node outils/verifier-dates.js            → affiche seulement les différences
    node outils/verifier-dates.js --corriger → corrige les dates et ajoute les dates de décès

  Il faut Node.js 18 ou plus récent (gratuit sur nodejs.org) et une connexion internet.
  Après une correction, le script régénère aussi data/personnalites.js (la copie utilisée
  quand on ouvre index.html directement, sans serveur).
*/
const fs = require("fs");
const path = require("path");

const racine = path.join(__dirname, "..");
const fichierJson = path.join(racine, "data", "personnalites.json");
const fichierJs = path.join(racine, "data", "personnalites.js");
const corriger = process.argv.includes("--corriger");

// Valeur retenue : rang « préféré » d'abord, jamais les valeurs « obsolètes » (deprecated)
function meilleure(declarations) {
  if (!declarations) return null;
  const valides = declarations.filter(d => d.rank !== "deprecated" && d.mainsnak && d.mainsnak.datavalue);
  const d = valides.find(x => x.rank === "preferred") || valides[0];
  return d ? d.mainsnak.datavalue.value : null;
}

async function main() {
  const personnes = JSON.parse(fs.readFileSync(fichierJson, "utf8"));
  const ids = personnes.map(p => p.wikidata);
  const entites = {};
  for (let i = 0; i < ids.length; i += 50) {
    const url = "https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids=" + ids.slice(i, i + 50).join("|");
    const r = await fetch(url, { headers: { "User-Agent": "DevineLAge/1.0 (verification des dates)" } });
    if (!r.ok) throw new Error("Wikidata ne répond pas (" + r.status + ")");
    Object.assign(entites, (await r.json()).entities);
  }

  let differences = 0;
  const gardees = [];
  for (const p of personnes) {
    const e = entites[p.wikidata];
    if (!e || !e.claims) { console.log(`?  ${p.nom} (${p.wikidata}) : introuvable sur Wikidata`); gardees.push(p); continue; }
    const deces = meilleure(e.claims.P570);
    if (deces && deces.precision >= 9) {
      const date = String(deces.time).slice(1, deces.precision >= 11 ? 11 : 5);
      if (p.deces !== date) {
        differences++;
        console.log(`✝  ${p.nom} : décès indiqué sur Wikidata (${date})${corriger ? " → date de décès ajoutée" : ""}`);
        if (corriger) p.deces = date;
      }
    }
    const naissance = meilleure(e.claims.P569);
    if (naissance && naissance.precision >= 11) {
      const date = String(naissance.time).slice(1, 11);
      if (date !== p.naissance) {
        differences++;
        console.log(`≠  ${p.nom} : ${p.naissance} dans le jeu, ${date} sur Wikidata${corriger ? " → corrigé" : ""}`);
        if (corriger) p.naissance = date;
      }
    } else {
      console.log(`?  ${p.nom} : pas de date précise sur Wikidata, date du jeu conservée`);
    }
    gardees.push(p);
  }

  console.log(differences ? `\n${differences} différence(s) trouvée(s) sur ${personnes.length} personnalités.` : `\nTout est à jour (${personnes.length} personnalités).`);
  if (corriger) {
    fs.writeFileSync(fichierJson, JSON.stringify(gardees, null, 2) + "\n");
    console.log(`data/personnalites.json enregistré (${gardees.length} personnalités).`);
  }
  // La copie JavaScript est toujours régénérée à partir du JSON
  const donnees = JSON.parse(fs.readFileSync(fichierJson, "utf8"));
  fs.writeFileSync(fichierJs, "// Copie automatique de personnalites.json (ne pas modifier à la main)\nwindow.PERSONNALITES = " + JSON.stringify(donnees) + ";\n");
  if (differences && !corriger) console.log("Relance avec --corriger pour appliquer les changements.");
}

main().catch(err => { console.error("Erreur :", err.message); process.exit(1); });
