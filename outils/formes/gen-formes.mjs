// Fabrique les silhouettes des pays pour « Devine le pays », à partir de Natural Earth 1:50m (domaine public).
// Sorties : data/formes.json (+ data/formes.js) : pour chaque pays retenu, le dessin de sa silhouette (« chemin » SVG),
// sa position sur la petite carte du monde et ses voisins ; le jeu fabrique l'image lui-même (un seul fichier à charger).
// Plus images/formes/monde.svg (petite carte du monde) et deux silhouettes d'exemple pour la boîte mystère.
import { createRequire } from "module";
import fs from "fs";
const require = createRequire(import.meta.url);
const topo = require("world-atlas/countries-50m.json");
const topoMonde = require("world-atlas/land-110m.json");
const { feature, merge, neighbors } = require("topojson-client");
const d3 = require("d3-geo");

const RACINE = process.argv[2];
const pays = JSON.parse(fs.readFileSync(`${RACINE}/data/pays.json`, "utf8"));
const numeriques = JSON.parse(fs.readFileSync("numeriques.json", "utf8"));
const geoms = topo.objects.countries.geometries;
// (un même code peut servir à un pays et à un petit territoire : Australie et îles Ashmore) -> on garde le pays
const parId = new Map();
for (const g of geoms) { const k = g.id || g.properties.name; if (!parId.has(k) || g.properties.name === "Australia") parId.set(k, g); }

/* ---------- Frontières reconnues par l'ONU (comme pour le reste du jeu) ---------- */
function polygones(g) { return g.type === "Polygon" ? [g.arcs] : g.type === "MultiPolygon" ? g.arcs : []; }
function contient(arcsPolygone, lon, lat) {
  return d3.geoContains(feature(topo, { type: "Polygon", arcs: arcsPolygone }), [lon, lat]);
}
// Crimée : rendue à l'Ukraine
const russie = parId.get("643"), ukraine = parId.get("804");
const polysRussie = polygones(russie);
const iCrimee = polysRussie.findIndex(p => contient(p, 34.1, 45.0));
if (iCrimee < 0) throw new Error("Crimée introuvable");
const crimee = { type: "Polygon", arcs: polysRussie[iCrimee] };
const russieSans = { type: "MultiPolygon", arcs: polysRussie.filter((p, i) => i !== iCrimee) };
const fusion = (...gs) => merge(topo, gs);                       // géométrie GeoJSON fusionnée (sans frontière intérieure)
const SPECIAL = {
  RUS: feature(topo, russieSans),
  UKR: { type: "Feature", geometry: fusion(ukraine, crimee) },
  SOM: { type: "Feature", geometry: fusion(parId.get("706"), parId.get("Somaliland")) },
  CYP: { type: "Feature", geometry: fusion(parId.get("196"), parId.get("N. Cyprus")) }
};

/* ---------- Choix des morceaux : on enlève les îles lointaines (Alaska, Guyane, Canaries…) ---------- */
function aireKm2(poly) { return d3.geoArea({ type: "Polygon", coordinates: poly }) * 6371 * 6371; }
function distanceKm(a, b) { return d3.geoDistance(a, b) * 6371; }
function garderMorceaux(geometry) {
  const polys = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  const aires = polys.map(aireKm2), total = aires.reduce((a, b) => a + b, 0);
  const iMax = aires.indexOf(Math.max(...aires));
  const sommets = polys[iMax][0];
  const pas = Math.max(1, Math.floor(sommets.length / 400));
  const echantillon = sommets.filter((_, i) => i % pas === 0);
  const distance = poly => {
    const c = d3.geoCentroid({ type: "Polygon", coordinates: poly });
    return Math.min(...echantillon.map(s => distanceKm(c, s)));
  };
  const essai = (rayon, petitLoin) => polys.filter((poly, i) => {
    if (i === iMax) return true;
    const d = distance(poly);
    if (d > rayon) return false;
    if (petitLoin && aires[i] / total < 0.04 && d > 300) return false;
    return true;
  });
  let gardes = essai(1000, true);
  const aireGardee = gardes.reduce((s, p) => s + aireKm2(p), 0);
  if (aireGardee / total < 0.8) gardes = essai(5000, false); // archipels (Indonésie, Philippines…)
  return { type: "MultiPolygon", coordinates: gardes };
}

/* ---------- Simplification (Douglas-Peucker) en pixels ---------- */
function dp(points, eps) {
  if (points.length < 4) return points;
  const [ax, ay] = points[0], [bx, by] = points[points.length - 1];
  let iMax = 0, dMax = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i];
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
    const d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
    if (d > dMax) { dMax = d; iMax = i; }
  }
  if (dMax <= eps) return [points[0], points[points.length - 1]];
  return dp(points.slice(0, iMax + 1), eps).slice(0, -1).concat(dp(points.slice(iMax), eps));
}
function chemin(geometry, projection, eps = 0.35) {
  let d = "";
  for (const poly of geometry.coordinates) {
    for (const anneau of poly) {
      let pts = anneau.map(c => projection(c)).filter(Boolean);
      pts = dp(pts, eps);
      if (pts.length < 3) continue;
      // on ignore les miettes de moins d'un pixel
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      if (Math.max(...xs) - Math.min(...xs) < 1.2 && Math.max(...ys) - Math.min(...ys) < 1.2) continue;
      d += "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
    }
  }
  return d;
}

/* ---------- Pays retenus : on enlève les poussières d'îles ---------- */
const POUSSIERES = new Set(["KIR", "FSM", "MHL", "TUV", "MDV", "NRU", "PLW", "TON", "STP"]);
const retenus = pays.filter(p => !POUSSIERES.has(p.iso3) && p.superficie >= 1000);

/* ---------- Petite carte du monde (pour montrer où est le pays) ---------- */
const LARGEUR = 360, HAUTEUR = 190;
const projMonde = d3.geoNaturalEarth1().fitExtent([[2, 2], [LARGEUR - 2, HAUTEUR - 2]], { type: "Sphere" });
const terres = feature(topoMonde, topoMonde.objects.land);
const cheminMonde = d3.geoPath(projMonde).digits(1)(terres);
fs.mkdirSync(`${RACINE}/images/formes`, { recursive: true });
fs.writeFileSync(`${RACINE}/images/formes/monde.svg`,
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LARGEUR} ${HAUTEUR}"><path d="${d3.geoPath(projMonde).digits(1)({ type: "Sphere" })}" fill="#bfe9ff"/><path d="${cheminMonde}" fill="#fff7d6" stroke="#1d0b4a" stroke-width=".6" stroke-linejoin="round"/></svg>\n`);

/* ---------- Voisins (pour des mauvaises réponses plus malines) ---------- */
const listeGeoms = geoms;
const voisinsIdx = neighbors(listeGeoms);
const isoParIndex = listeGeoms.map(g => {
  if (g.properties.name === "Kosovo") return "XKX";
  return Object.keys(numeriques).find(k => numeriques[k] === g.id) || null;
});

/* ---------- Une silhouette par pays ---------- */
const EXEMPLES = ["it", "fr"]; // images d'aperçu des catégories drôles (boutique)
const sortie = {};
let total = 0;
for (const p of retenus) {
  let f = SPECIAL[p.iso3];
  if (!f) {
    const g = p.iso3 === "XKX" ? parId.get("Kosovo") : parId.get(numeriques[p.iso3]);
    if (!g) { console.log("absent de la carte :", p.nom); continue; }
    f = feature(topo, g);
  }
  const geo = garderMorceaux(f.geometry);
  const centre = d3.geoCentroid(geo);
  const proj = d3.geoAzimuthalEqualArea().rotate([-centre[0], -centre[1]]).fitExtent([[8, 8], [192, 192]], geo);
  const d = chemin(geo, proj);
  // contour dessiné dessous, remplissage dessus : pas de trait au milieu du pays (même dessin que dans js/forme.js)
  if (EXEMPLES.includes(p.id)) {
    fs.writeFileSync(`${RACINE}/images/formes/${p.id}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="${d}" fill="none" stroke="#1d0b4a" stroke-width="6" stroke-linejoin="round"/><path d="${d}" fill="#fff7d6"/></svg>\n`);
  }
  total += d.length;
  // position sur la carte du monde, et voisins
  const [x, y] = projMonde(centre);
  const idx = listeGeoms.findIndex(g => (p.iso3 === "XKX" ? g.properties.name === "Kosovo" : g.id === numeriques[p.iso3]));
  let voisins = idx >= 0 ? voisinsIdx[idx].map(i => isoParIndex[i]).filter(Boolean) : [];
  if (p.iso3 === "UKR" && !voisins.includes("RUS")) voisins.push("RUS");
  const idParIso = Object.fromEntries(pays.map(q => [q.iso3, q.id]));
  sortie[p.id] = { chemin: d, x: +x.toFixed(1), y: +y.toFixed(1),
                   voisins: [...new Set(voisins.map(v => idParIso[v]).filter(v => v && v !== p.id))] };
}
const json = JSON.stringify(sortie);
fs.writeFileSync(`${RACINE}/data/formes.json`, JSON.stringify(sortie) + "\n");
fs.writeFileSync(`${RACINE}/data/formes.js`, "// Copie automatique de formes.json (ne pas modifier à la main)\nwindow.FORMES = " + json + ";\n");
console.log(Object.keys(sortie).length, "silhouettes,", Math.round(total / 1024), "Ko en tout ; formes.json", Math.round(json.length / 1024), "Ko");
