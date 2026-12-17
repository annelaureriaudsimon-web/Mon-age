/* ==========================================================
   Devine le pays — la silhouette d'un pays, 4 noms au choix, 10 pays par partie.
   Après la réponse, une petite carte du monde montre où il se trouve, avec son drapeau.
   Zones : Monde ou un continent (classement M49 de l'ONU).
   Formes : Natural Earth 1:50m (domaine public), fabriquées par outils/ (voir README).
   Utilise les outils communs (window.Devine), data/pays.json et data/formes.json.
   ========================================================== */
(() => {
  "use strict";
  const D = window.Devine;
  if (!D) return;
  const { $, $$ } = D;
  const ECRAN = $("#ecran-forme-jeu");
  const ici = s => $(s, ECRAN);
  const TOTAL = 10;          // pays par partie
  const BONUS_MAX = 50;      // bonus de rapidité maximum
  const BONUS_DUREE = 8000;  // en millisecondes : au-delà, plus de bonus

  const ZONES = [
    { id: "Monde",     couleur: "#5b9bff", mini: ["br", "ca", "au"] },
    { id: "Europe",    couleur: "#ffd23f", mini: ["fr", "it", "es"] },
    { id: "Afrique",   couleur: "#ff8a3d", mini: ["za", "eg", "mg"] },
    { id: "Asie",      couleur: "#ff7eb9", mini: ["in", "jp", "cn"] },
    { id: "Amériques", couleur: "#2ee6c9", mini: ["us", "cl", "mx"] },
    { id: "Océanie",   couleur: "#b79cff", mini: ["au", "nz", "pg"] }
  ];

  // Formes que presque tout le monde reconnaît : elles servent pour les premières questions
  const FACILES = new Set(("it fr es pt gb ie us ca br ar cl mx ru cn in jp au nz za eg ma ly so mg lk cu " +
    "de gr no se fi is ua tr sa ir kr vn th id ph pe co ve dk ch pl nl").split(" "));

  const ENTIER = new Intl.NumberFormat("fr-FR");
  const UN = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
  function habitants(n) {
    if (n >= 1e9) return `${UN.format(n / 1e9)} milliard${n >= 2e9 ? "s" : ""} d'habitants`;
    if (n >= 1e6) return `${UN.format(n / 1e6)} million${n >= 2e6 ? "s" : ""} d'habitants`;
    return `${ENTIER.format(n)} habitants`;
  }

  /* ---------------- Données ---------------- */
  let PAYS = null, RANG = null;
  // charge un fichier JSON, ou sa copie .js si la page est ouverte sans serveur
  async function lireJson(url, copie, variable) {
    try {
      const r = await fetch(url, { cache: "no-cache" });
      if (!r.ok) throw new Error(r.status);
      return await r.json();
    } catch (err) {
      return window[variable] || await new Promise((ok, ko) => {
        const s = document.createElement("script");
        s.src = copie;
        s.onload = () => ok(window[variable] || null);
        s.onerror = ko;
        document.head.appendChild(s);
      });
    }
  }
  // fabrique l'image de la silhouette à partir de son dessin : contour dessous, remplissage dessus
  function imageForme(chemin) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="${chemin}" fill="none" stroke="#1d0b4a" stroke-width="6" stroke-linejoin="round"/><path d="${chemin}" fill="#fff7d6"/></svg>`;
    return "data:image/svg+xml," + encodeURIComponent(svg);
  }
  async function charger() {
    if (PAYS) return PAYS;
    const [tous, formes] = await Promise.all([lireJson("data/pays.json", "data/pays.js", "PAYS"), lireJson("data/formes.json", "data/formes.js", "FORMES")]);
    // on ne garde que les pays qui ont une silhouette (pas les poussières d'îles)
    PAYS = tous.filter(p => formes[p.id]).map(p => Object.assign({}, p, formes[p.id], { forme: imageForme(formes[p.id].chemin) }));
    // rang de population (0 = le plus peuplé), pour doser la difficulté
    RANG = new Map(PAYS.slice().sort((a, b) => b.population - a.population).map((p, i) => [p.id, i]));
    return PAYS;
  }

  const e = { zone: "Monde", file: [], index: 0, pays: null, options: [], bonnes: 0, score: 0, serie: 0, meilleureSerie: 0,
              debut: 0, phase: "menu", pause: false, nouveauxBadges: [], parties: 0, attente: 0, elimines: [] };

  /* ---------------- Écran de choix ---------------- */
  async function ouvrir() {
    try { await charger(); } catch (err) { D.toast("Impossible de charger les pays."); return; }
    const zone = $(".cases-zones-forme");
    zone.innerHTML = "";
    const r = D.sauvegarde.meilleurs;
    for (const z of ZONES) {
      const n = z.id === "Monde" ? PAYS.length : PAYS.filter(p => p.continent === z.id).length;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "case-categorie case-zone";
      b.style.setProperty("--couleur", z.couleur);
      b.innerHTML = `<span class="mini-drapeaux mini-formes" aria-hidden="true">${z.mini.map(id => `<img src="${(PAYS.find(p => p.id === id) || {}).forme || ""}" alt="">`).join("")}</span><strong></strong><span class="texte-zone"></span>`;
      $("strong", b).textContent = z.id;
      const record = r["forme:" + z.id];
      $(".texte-zone", b).textContent = `${n} pays` + (record ? ` · record ${record}` : "");
      if (z.id === "Monde") b.dataset.focus = "";
      b.addEventListener("click", () => { D.Son.jouer("clic"); lancer(z.id); });
      zone.appendChild(b);
    }
    if (window.DevineBoutique) window.DevineBoutique.remplirDroles(zone, "forme");
    $(".forme-records").textContent = "Formes : Natural Earth (domaine public), frontières reconnues par l'ONU. Les très petites îles ne sont pas dans le jeu.";
    D.afficher("forme");
  }

  /* ---------------- Préparation d'une partie ---------------- */
  function paysDe(zone) {
    if (zone === "Monde") return PAYS;
    return PAYS.filter(p => p.continent === zone);
  }
  function fileDeQuestions(zone) {
    const pool = D.melanger(paysDe(zone).slice());
    const faciles = pool.filter(p => FACILES.has(p.id));
    const moyens = pool.filter(p => !FACILES.has(p.id) && RANG.get(p.id) < 100);
    const durs = pool.filter(p => !FACILES.has(p.id) && RANG.get(p.id) >= 100);
    const file = [];
    const prendre = (...listes) => { for (const l of listes) if (l.length) return l.shift(); return null; };
    for (let i = 0; i < TOTAL; i++) {
      // questions 1 à 4 : formes connues ; 5 à 7 : pays assez peuplés ; 8 à 10 : tout le reste
      const p = i < 4 ? prendre(faciles, moyens, durs) : i < 7 ? prendre(moyens, faciles, durs) : prendre(durs, moyens, faciles);
      if (p) file.push(p);
    }
    return file;
  }

  function choixPour(p, i) {
    const memeZone = PAYS.filter(x => x !== p && x.continent === p.continent);
    let candidats = e.zone === "Monde" && i < 3 ? PAYS.filter(x => x !== p) : memeZone;
    const pris = [];
    if (i >= 3) {
      // à partir de la 4e question : on glisse des pays voisins, plus faciles à confondre
      const voisins = D.melanger((p.voisins || []).map(id => PAYS.find(x => x.id === id))
        .filter(x => x && paysDe(e.zone).includes(x)));
      pris.push(...voisins.slice(0, i >= 7 ? 2 : 1));
    }
    for (const x of D.melanger(candidats.slice())) {
      if (pris.length >= 3) break;
      if (!pris.includes(x)) pris.push(x);
    }
    return D.melanger([p, ...pris.slice(0, 3)]);
  }

  async function lancer(zone, variante = null) {
    try { await charger(); } catch (err) { D.toast("Impossible de charger les pays."); return; }
    if (D.partiesJouees() > 0) await D.Poki.pub(); // une pub entre deux parties, tous jeux confondus
    e.parties++;
    clearTimeout(e.attente);
    const file = fileDeQuestions(zone);
    Object.assign(e, { zone, file, total: file.length, index: 0, bonnes: 0, score: 0, serie: 0, meilleureSerie: 0,
                       phase: "choix", pause: false, nouveauxBadges: [], variante });
    const nomDrole = window.DevineBoutique ? window.DevineBoutique.nomCategorie("forme", variante || zone) : "";
    ici(".hud-mode").textContent = "Devine le pays · " + (nomDrole || zone);
    ici(".pause-fond").hidden = true;
    majScore(false);
    majCombo();
    D.afficher("forme-jeu");
    D.Poki.debutJeu();
    question();
  }

  /* ---------------- Une question ---------------- */
  function question() {
    const p = e.pays = e.file[e.index];
    e.options = choixPour(p, e.index);
    e.phase = "choix";
    const img = ici(".image-forme");
    img.classList.remove("entre"); void img.offsetWidth; img.classList.add("entre");
    ici(".bonus-vitesse").classList.remove("montre"); // sinon l'ancien « +points » réapparaît
    if (window.DevineBoutique) window.DevineBoutique.poserVariante(img, e.variante);
    img.src = p.forme;
    ici(".revele-forme").hidden = true;
    // on prépare la forme et le drapeau suivants pour qu'ils s'affichent sans attendre
    const suivant = e.file[e.index + 1];
    if (suivant) { new Image().src = suivant.forme; new Image().src = suivant.drapeau; }
    $$(".reponse", ECRAN).forEach((b, k) => {
      b.classList.remove("juste", "faux", "eteinte", "eliminee");
      b.removeAttribute("aria-disabled");
      $(".nom-reponse", b).textContent = e.options[k].nom;
    });
    ici(".info-forme").textContent = "";
    e.elimines = [];
    majJoker();
    ici(".hud-progression").textContent = `Pays ${e.index + 1}/${e.total}`;
    e.debut = performance.now();
    D.annoncer(`Pays ${e.index + 1} sur ${e.total}. Réponses : ${e.options.map((o, k) => `${k + 1}, ${o.nom}`).join(" ; ")}.`);
    setTimeout(() => { if (e.phase === "choix") $(".reponse", ECRAN).focus({ preventScroll: true }); }, 60);
  }

  function repondre(k) {
    if (e.phase !== "choix" || e.pause || D.ecranCourant !== "forme-jeu") return;
    const choisi = e.options[k];
    if (!choisi || e.elimines.includes(k)) return;
    e.phase = "revelation";
    const p = e.pays;
    const juste = choisi === p;
    const boutons = $$(".reponse", ECRAN);
    boutons.forEach((b, j) => {
      b.setAttribute("aria-disabled", "true");
      if (e.options[j] === p) b.classList.add("juste");
      else if (j === k) b.classList.add("faux");
      else b.classList.add("eteinte");
    });
    const info = ici(".info-forme");
    if (window.DevineBoutique) window.DevineBoutique.revelerVariante(ici(".image-forme"));
    montrerSurLaCarte(p);
    if (juste) {
      e.bonnes++;
      e.serie++;
      e.meilleureSerie = Math.max(e.meilleureSerie, e.serie);
      const duree = performance.now() - e.debut;
      const bonus = Math.round(BONUS_MAX * Math.max(0, 1 - duree / BONUS_DUREE));
      const gain = Math.round(100 * D.multiplicateur(e.serie)) + bonus;
      e.score += gain;
      majScore(true);
      const flottant = ici(".bonus-vitesse");
      flottant.textContent = `+${gain}`;
      flottant.classList.remove("montre"); void flottant.offsetWidth; flottant.classList.add("montre");
      info.textContent = `${p.nom} · ${p.continent} · ${habitants(p.population)}`;
      D.Son.jouer(e.serie % 5 === 0 ? "exact" : "bonne");
      if (e.serie % 5 === 0) D.confettis();
      D.annoncer(`Bravo, c'est ${p.nom} ! Plus ${gain} points.`);
    } else {
      if (!(window.DevineBoutique && window.DevineBoutique.bouclier(e.serie))) e.serie = 0; // bouclier de la boutique
      info.textContent = `C'était : ${p.nom} · ${p.continent}`;
      D.Son.jouer("mauvaise");
      D.secouer();
      D.annoncer(`Raté ! C'était ${p.nom}.`);
    }
    majCombo();
    majJoker();
    e.index++;
    clearTimeout(e.attente);
    e.attente = setTimeout(apres, juste ? 1500 : 2400);
  }

  function apres() {
    if (e.pause || e.phase !== "revelation") return;
    if (e.index >= e.file.length) terminer(); else question();
  }

  // Petite carte du monde avec un point sur le pays, et son drapeau
  function montrerSurLaCarte(p) {
    const zone = ici(".revele-forme");
    const repere = ici(".repere");
    repere.style.left = `${(p.x / 360) * 100}%`;
    repere.style.top = `${(p.y / 190) * 100}%`;
    const drapeau = ici(".drapeau-revele");
    drapeau.src = p.drapeau;
    drapeau.alt = `Drapeau : ${p.nom}`;
    zone.hidden = false;
  }

  /* ---------------- Joker 50/50 (acheté dans la boutique) ---------------- */
  function majJoker() {
    const b = ici(".joker-5050");
    const n = (D.sauvegarde.jokers || {}).cinquante || 0;
    b.hidden = n <= 0 && !e.elimines.length;
    $(".nb-joker", b).textContent = `×${n}`;
    const utilisable = e.phase === "choix" && !e.elimines.length && n > 0;
    if (utilisable) b.removeAttribute("aria-disabled"); else b.setAttribute("aria-disabled", "true");
  }
  function cinquante() {
    if (e.phase !== "choix" || e.pause || e.elimines.length) return;
    if (!(window.DevineBoutique && window.DevineBoutique.utiliserJoker("cinquante"))) return;
    // on enlève 2 mauvaises réponses au hasard
    const faux = D.melanger(e.options.map((o, k) => k).filter(k => e.options[k] !== e.pays));
    e.elimines = faux.slice(0, 2);
    const boutons = $$(".reponse", ECRAN);
    e.elimines.forEach(k => { boutons[k].classList.add("eliminee"); boutons[k].setAttribute("aria-disabled", "true"); });
    D.Son.jouer("clic");
    majJoker();
    const restent = e.options.filter((o, k) => !e.elimines.includes(k));
    D.annoncer(`Joker 50/50 : il reste ${restent[0].nom} et ${restent[1].nom}.`);
    const premier = boutons.find((b, k) => !e.elimines.includes(k));
    if (premier) premier.focus();
  }

  /* ---------------- HUD ---------------- */
  function majScore(anime) {
    ici(".hud-score-valeur").textContent = e.score;
    if (anime) { const s = ici(".hud-score"); s.classList.remove("gagne"); void s.offsetWidth; s.classList.add("gagne"); }
  }
  function majCombo() {
    const c = ici(".combo");
    const m = D.multiplicateur(e.serie);
    if (m > 1) { c.hidden = false; c.innerHTML = `<span class="combo-long">Série ${e.serie} · </span>×${String(m).replace(".", ",")}`; } else c.hidden = true;
  }

  /* ---------------- Pause et fin ---------------- */
  function pause() {
    if (D.ecranCourant !== "forme-jeu" || e.pause || e.phase === "fin") return;
    e.pause = true;
    clearTimeout(e.attente);
    ici(".pause-fond").hidden = false;
    D.Poki.finJeu();
    setTimeout(() => $('[data-forme-action="reprendre"]').focus(), 30);
  }
  function reprendre() {
    if (!e.pause) return;
    e.pause = false;
    ici(".pause-fond").hidden = true;
    D.Poki.debutJeu();
    if (e.phase === "revelation") e.attente = setTimeout(apres, 600);
    else { e.debut = performance.now(); $(".reponse", ECRAN).focus(); }
  }
  function quitter() {
    e.pause = false; e.phase = "menu";
    clearTimeout(e.attente);
    ici(".pause-fond").hidden = true;
    D.Poki.finJeu();
    ouvrir();
  }
  function terminer() {
    if (e.phase !== "revelation") return;
    e.phase = "fin";
    clearTimeout(e.attente);
    D.Poki.finJeu();
    if (e.bonnes === TOTAL) D.debloquer("forme10", e.nouveauxBadges); // il faut une partie complète de 10
    D.afficherFin({
      titre: e.bonnes === e.total ? "Sans faute !" : e.bonnes >= e.total * .7 ? "Bravo !" : e.bonnes >= e.total * .4 ? "Pas mal !" : "Partie terminée",
      score: e.score,
      seuils: [700, 1500],
      cleRecord: "forme:" + e.zone + (e.variante ? ":" + e.variante : ""),
      stats: [
        ["Bonnes réponses", `${e.bonnes}/${e.total}`],
        ["Meilleure série", e.meilleureSerie],
        ["Zone", (window.DevineBoutique && window.DevineBoutique.nomCategorie("forme", e.variante || e.zone)) || e.zone]
      ],
      badges: e.nouveauxBadges,
      rejouer: () => lancer(e.zone, e.variante),
      changer: ouvrir,
      texteChanger: "Changer de zone"
    });
  }

  /* ---------------- Commandes ---------------- */
  $$(".reponse", ECRAN).forEach(b => b.addEventListener("click", () => repondre(Number(b.dataset.reponse))));
  ici(".bouton-pause-forme").addEventListener("click", pause);
  ici(".joker-5050").addEventListener("click", cinquante);
  $('[data-forme-action="reprendre"]').addEventListener("click", () => { D.Son.jouer("clic"); reprendre(); });
  $('[data-forme-action="quitter"]').addEventListener("click", () => { D.Son.jouer("clic"); quitter(); });
  document.addEventListener("keydown", ev => {
    if (D.ecranCourant === "forme" && ev.key === "Escape") { D.afficherAccueil(); return; }
    if (D.ecranCourant !== "forme-jeu") return;
    if (ev.key === "Escape" || ev.key === "p" || ev.key === "P") { ev.preventDefault(); e.pause ? reprendre() : pause(); return; }
    if (e.pause || e.phase !== "choix") return;
    if (ev.key === "j" || ev.key === "J") { ev.preventDefault(); cinquante(); return; }
    const k = ["1", "2", "3", "4"].indexOf(ev.key);
    if (k >= 0) { ev.preventDefault(); repondre(k); }
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });

  window.DevineForme = { ouvrir, lancer, repondre, cinquante, etat: e, TOTAL };
})();
