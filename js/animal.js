/* ==========================================================
   Devine l'animal — une photo d'animal, 4 noms, 10 animaux par partie.
   Après chaque réponse, une anecdote (« Le savais-tu ? »).
   Catégories : Ferme et maison, Savane, Jungle, Mers, Forêts, Petites bêtes ;
   catégories cachées (boîtes mystère) : Animaux bizarres, Zoom mystère, Cache-cache, Photos floues.
   Utilise les outils communs (window.Devine) et data/animaux.json.
   ========================================================== */
(() => {
  "use strict";
  const D = window.Devine;
  if (!D) return;
  const { $, $$ } = D;
  const ECRAN = $("#ecran-animal-jeu");
  const ici = s => $(s, ECRAN);
  const TOTAL = 10;           // animaux par partie
  const BONUS_MAX = 50;       // bonus de rapidité maximum
  const BONUS_DUREE = 8000;   // en millisecondes : au-delà, plus de bonus
  const BONUS_MAX_DROLE = 100; // dans les catégories cachées à effet, répondre tôt rapporte plus
  const DUREE_EFFET = 9000;   // durée du zoom, du flou et du cache-cache (comme dans style.css)
  const LECTURE_JUSTE = 3600, LECTURE_FAUX = 4400; // temps pour lire l'anecdote avant la suite

  const ZONES = [
    { id: "tous",    nom: "Tous les animaux",    couleur: "#5b9bff", mini: ["lion", "chat", "dauphin"] },
    { id: "ferme",   nom: "Ferme et maison",     couleur: "#ffd23f", mini: ["vache", "cochon", "lapin"] },
    { id: "savane",  nom: "Savane et désert",    couleur: "#ff8a3d", mini: ["lion", "girafe", "zebre"] },
    { id: "jungle",  nom: "Jungle",              couleur: "#3ccf7a", mini: ["tigre", "panda", "toucan"] },
    { id: "ocean",   nom: "Mers et banquise",    couleur: "#2ee6c9", mini: ["dauphin", "manchot", "tortue"] },
    { id: "foret",   nom: "Forêts et montagnes", couleur: "#b79cff", mini: ["renard", "ours", "herisson"] },
    { id: "petites", nom: "Petites bêtes",       couleur: "#ff7eb9", mini: ["coccinelle", "abeille", "escargot"] }
  ];
  const ZONE_CACHEE = { id: "bizarres", nom: "Animaux bizarres" }; // gagnée dans une boîte mystère
  // Animaux qui se ressemblent : proposés ensemble en fin de partie pour corser le jeu
  const SOSIES = [["abeille", "guepe"], ["panda", "panda-roux"], ["dauphin", "orque", "requin"], ["loup", "chien", "renard"],
    ["cheval", "ane", "zebre"], ["phoque", "morse"], ["lion", "tigre", "guepard"], ["gorille", "chimpanze", "orang-outan"],
    ["ours", "ours-polaire"], ["mouton", "chevre"], ["oie", "canard", "poule"], ["sauterelle", "mante"], ["crocodile", "komodo"],
    ["cerf", "okapi"], ["castor", "capybara"], ["hibou", "aigle"], ["tatou", "pangolin"], ["fourmilier", "aye-aye", "tarsier"]];
  const sosiesDe = id => SOSIES.filter(g => g.includes(id)).flat().filter(x => x !== id);

  /* ---------------- Données ---------------- */
  let ANIMAUX = null;
  async function charger() {
    if (ANIMAUX) return ANIMAUX;
    try {
      const r = await fetch("data/animaux.json", { cache: "no-cache" });
      if (!r.ok) throw new Error(r.status);
      ANIMAUX = await r.json();
    } catch (err) {
      // ouverture sans serveur : on charge la copie data/animaux.js
      ANIMAUX = window.ANIMAUX || await new Promise((ok, ko) => {
        const s = document.createElement("script");
        s.src = "data/animaux.js";
        s.onload = () => ok(window.ANIMAUX || []);
        s.onerror = ko;
        document.head.appendChild(s);
      });
    }
    return ANIMAUX;
  }
  const parId = id => ANIMAUX.find(a => a.id === id);
  function animauxDe(zone) {
    if (zone === "tous") return ANIMAUX.filter(a => a.categorie !== ZONE_CACHEE.id);
    return ANIMAUX.filter(a => a.categorie === zone);
  }
  const nomZone = id => (ZONES.find(z => z.id === id) || (id === ZONE_CACHEE.id ? ZONE_CACHEE : { nom: id })).nom;

  const e = { zone: "tous", variante: null, file: [], index: 0, animal: null, options: [], bonnes: 0, score: 0, serie: 0, meilleureSerie: 0,
              debut: 0, phase: "menu", pause: false, nouveauxBadges: [], parties: 0, attente: 0, elimines: [], minuterieCache: 0, vus: new Set() };

  /* ---------------- Écran de choix ---------------- */
  async function ouvrir() {
    try { await charger(); } catch (err) { D.toast("Impossible de charger les animaux."); return; }
    const zone = $(".cases-zones-animal");
    zone.innerHTML = "";
    const r = D.sauvegarde.meilleurs;
    for (const z of ZONES) {
      const n = animauxDe(z.id).length;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "case-categorie case-zone";
      b.style.setProperty("--couleur", z.couleur);
      b.innerHTML = `<span class="mini-animaux" aria-hidden="true">${z.mini.map(id => `<img src="images/animaux/${id}.webp" alt="">`).join("")}</span><strong></strong><span class="texte-zone"></span>`;
      $("strong", b).textContent = z.nom;
      const record = r["animal:" + z.id];
      $(".texte-zone", b).textContent = `${n} animaux` + (record ? ` · record ${record}` : "");
      if (z.id === "tous") b.dataset.focus = "";
      b.addEventListener("click", () => { D.Son.jouer("clic"); lancer(z.id); });
      zone.appendChild(b);
    }
    if (window.DevineBoutique) window.DevineBoutique.remplirDroles(zone, "animal");
    $(".animal-records").textContent = "Photos : Wikimedia Commons (auteurs et licences dans les crédits).";
    D.afficher("animal");
  }

  /* ---------------- Préparation d'une partie ---------------- */
  function fileDeQuestions(zone) {
    // on évite de revoir tout de suite les animaux de la partie précédente
    const pool = D.melanger(animauxDe(zone).slice());
    pool.sort((a, b) => (e.vus.has(a.id) ? 1 : 0) - (e.vus.has(b.id) ? 1 : 0));
    let file = pool.slice(0, TOTAL);
    if (zone === "tous") {
      // une partie « Tous » mélange les catégories : pas plus de 3 animaux d'une même catégorie
      file = [];
      const compte = {};
      for (const a of pool) {
        if (file.length >= TOTAL) break;
        if ((compte[a.categorie] || 0) >= 3) continue;
        compte[a.categorie] = (compte[a.categorie] || 0) + 1;
        file.push(a);
      }
    }
    file = D.melanger(file);
    e.vus = new Set(file.map(a => a.id));
    return file;
  }

  function choixPour(p, i) {
    const memeCategorie = ANIMAUX.filter(x => x !== p && x.categorie === p.categorie);
    // au début d'une partie « Tous », les mauvaises réponses viennent d'autres catégories (plus facile)
    const candidats = e.zone === "tous" && i < 3 ? animauxDe("tous").filter(x => x !== p && x.categorie !== p.categorie) : memeCategorie;
    const pris = [];
    if (i >= 5) {
      // fin de partie : on glisse un animal qui ressemble
      const sosies = D.melanger(sosiesDe(p.id).map(parId).filter(x => x && (e.zone === "tous" ? x.categorie !== ZONE_CACHEE.id : x.categorie === p.categorie)));
      pris.push(...sosies.slice(0, i >= 8 ? 2 : 1));
    }
    for (const x of D.melanger(candidats.slice())) {
      if (pris.length >= 3) break;
      if (!pris.includes(x)) pris.push(x);
    }
    return D.melanger([p, ...pris.slice(0, 3)]);
  }

  async function lancer(zone, variante = null) {
    try { await charger(); } catch (err) { D.toast("Impossible de charger les animaux."); return; }
    if (D.partiesJouees() > 0) await D.Poki.pub(); // une pub entre deux parties, tous jeux confondus
    e.parties++;
    clearTimeout(e.attente);
    arreterCache();
    Object.assign(e, { zone, variante, file: fileDeQuestions(zone), index: 0, bonnes: 0, score: 0, serie: 0, meilleureSerie: 0,
                       phase: "choix", pause: false, nouveauxBadges: [] });
    const nomDrole = window.DevineBoutique ? window.DevineBoutique.nomCategorie("animal", variante || zone) : "";
    ici(".hud-mode").textContent = "Devine l'animal · " + (nomDrole || nomZone(zone));
    ici(".pause-fond").hidden = true;
    majScore(false);
    majCombo();
    D.afficher("animal-jeu");
    D.Poki.debutJeu();
    question();
  }

  /* ---------------- La photo : elle garde ses proportions et remplit le cadre ---------------- */
  function placer() {
    const p = e.animal;
    const cadre = ici(".cadre-animal");
    if (!p || !cadre) return;
    const marge = 8;
    const bw = cadre.clientWidth - 2 * marge, bh = cadre.clientHeight - 2 * marge;
    if (bw <= 0 || bh <= 0) return;
    const r = Math.min(bw / p.largeur, bh / p.hauteur);
    const w = Math.round(p.largeur * r), h = Math.round(p.hauteur * r);
    const boite = ici(".photo-animal");
    boite.style.width = w + "px";
    boite.style.height = h + "px";
    boite.style.left = Math.round((cadre.clientWidth - w) / 2) + "px";
    boite.style.top = Math.round((cadre.clientHeight - h) / 2) + "px";
  }
  if (window.ResizeObserver) new ResizeObserver(placer).observe(ici(".cadre-animal"));
  else window.addEventListener("resize", placer);

  /* ---------------- Catégorie cachée « Cache-cache » : des volets s'ouvrent un à un ---------------- */
  const NB_CACHES = 16;
  function poserCache() {
    const zone = ici(".caches");
    arreterCache();
    zone.hidden = e.variante !== "cache";
    if (zone.hidden) return;
    zone.innerHTML = "";
    for (let k = 0; k < NB_CACHES; k++) { const c = document.createElement("span"); c.style.setProperty("--k", k); zone.appendChild(c); }
    const ordre = D.melanger([...Array(NB_CACHES).keys()]);
    const ouvrirUn = () => { const k = ordre.shift(); if (k !== undefined) zone.children[k].classList.add("ouvert"); };
    ouvrirUn(); ouvrirUn(); // deux volets ouverts d'entrée
    e.minuterieCache = setInterval(() => { if (!e.pause) ouvrirUn(); if (!ordre.length) arreterCache(); }, Math.round(DUREE_EFFET / NB_CACHES));
  }
  function arreterCache() { clearInterval(e.minuterieCache); e.minuterieCache = 0; }
  function ouvrirCaches() { arreterCache(); $$(".caches span", ECRAN).forEach(c => c.classList.add("ouvert")); }

  /* ---------------- Une question ---------------- */
  function question() {
    const p = e.animal = e.file[e.index];
    e.options = choixPour(p, e.index);
    e.phase = "choix";
    const img = ici(".image-animal");
    const boite = ici(".photo-animal");
    placer();
    boite.classList.remove("entre"); void boite.offsetWidth; boite.classList.add("entre");
    ici(".bonus-vitesse").classList.remove("montre");
    if (window.DevineBoutique) window.DevineBoutique.poserVariante(img, e.variante === "cache" ? null : e.variante);
    // le zoom part du centre de la photo, là où se trouve l'animal
    img.style.setProperty("--zx", "50%");
    img.style.setProperty("--zy", "45%");
    img.src = p.photo;
    poserCache();
    // on prépare la photo suivante pour qu'elle s'affiche sans attendre
    const suivant = e.file[e.index + 1];
    if (suivant) new Image().src = suivant.photo;
    $$(".reponse", ECRAN).forEach((b, k) => {
      b.classList.remove("juste", "faux", "eteinte", "eliminee");
      b.removeAttribute("aria-disabled");
      $(".nom-reponse", b).textContent = e.options[k].nom;
    });
    ici(".savais-tu").hidden = true;
    e.elimines = [];
    majJoker();
    ici(".hud-progression").textContent = `Animal ${e.index + 1}/${TOTAL}`;
    e.debut = performance.now();
    D.annoncer(`Animal ${e.index + 1} sur ${TOTAL}. Réponses : ${e.options.map((o, k) => `${k + 1}, ${o.nom}`).join(" ; ")}.`);
    setTimeout(() => { if (e.phase === "choix") $(".reponse", ECRAN).focus({ preventScroll: true }); }, 60);
  }

  function repondre(k) {
    if (e.phase !== "choix" || e.pause || D.ecranCourant !== "animal-jeu") return;
    const choisi = e.options[k];
    if (!choisi || e.elimines.includes(k)) return;
    e.phase = "revelation";
    const p = e.animal;
    const juste = choisi === p;
    $$(".reponse", ECRAN).forEach((b, j) => {
      b.setAttribute("aria-disabled", "true");
      if (e.options[j] === p) b.classList.add("juste");
      else if (j === k) b.classList.add("faux");
      else b.classList.add("eteinte");
    });
    if (window.DevineBoutique) window.DevineBoutique.revelerVariante(ici(".image-animal"));
    ouvrirCaches();
    if (juste) {
      e.bonnes++;
      e.serie++;
      e.meilleureSerie = Math.max(e.meilleureSerie, e.serie);
      const duree = performance.now() - e.debut;
      const effet = ["zoom", "flou", "cache"].includes(e.variante);
      const bonus = effet ? Math.round(BONUS_MAX_DROLE * Math.max(0, 1 - duree / DUREE_EFFET))
                          : Math.round(BONUS_MAX * Math.max(0, 1 - duree / BONUS_DUREE));
      const gain = Math.round(100 * D.multiplicateur(e.serie)) + bonus;
      e.score += gain;
      majScore(true);
      const flottant = ici(".bonus-vitesse");
      flottant.textContent = `+${gain}`;
      flottant.classList.remove("montre"); void flottant.offsetWidth; flottant.classList.add("montre");
      D.bonneReponse(e.serie); // note qui monte, fête aux paliers, confettis tous les 5
      D.annoncer(`Bravo, c'est : ${p.nom} ! Plus ${gain} points. Le savais-tu ? ${p.anecdote}`);
    } else {
      if (!(window.DevineBoutique && window.DevineBoutique.bouclier(e.serie))) e.serie = 0; // bouclier de la boutique
      D.Son.jouer("mauvaise");
      D.secouer();
      D.annoncer(`Raté ! C'était : ${p.nom}. Le savais-tu ? ${p.anecdote}`);
    }
    // l'anecdote s'affiche sur la photo
    const boite = ici(".savais-tu");
    boite.classList.toggle("rate", !juste);
    $(".nom-animal", boite).textContent = juste ? `Bravo : ${p.nom} !` : `C'était : ${p.nom}`;
    $(".anecdote", boite).textContent = p.anecdote;
    boite.hidden = false;
    boite.classList.remove("entre"); void boite.offsetWidth; boite.classList.add("entre");
    majCombo();
    majJoker();
    e.index++;
    clearTimeout(e.attente);
    e.attente = setTimeout(apres, juste ? LECTURE_JUSTE : LECTURE_FAUX);
    setTimeout(() => { if (e.phase === "revelation") ici(".bouton-suivant-animal").focus({ preventScroll: true }); }, 80);
  }

  function apres() {
    if (e.pause || e.phase !== "revelation") return;
    clearTimeout(e.attente);
    if (e.index >= e.file.length) terminer(); else question();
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
    const faux = D.melanger(e.options.map((o, k) => k).filter(k => e.options[k] !== e.animal));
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
  function majCombo() { D.majCombo(ici(".combo"), e.serie); }

  /* ---------------- Pause et fin ---------------- */
  function pause() {
    if (D.ecranCourant !== "animal-jeu" || e.pause || e.phase === "fin") return;
    e.pause = true;
    clearTimeout(e.attente);
    ici(".pause-fond").hidden = false;
    ici(".photo-animal").classList.add("en-pause"); // le zoom et le flou s'arrêtent aussi
    D.Poki.finJeu();
    setTimeout(() => $('[data-animal-action="reprendre"]').focus(), 30);
  }
  function reprendre() {
    if (!e.pause) return;
    e.pause = false;
    ici(".pause-fond").hidden = true;
    ici(".photo-animal").classList.remove("en-pause");
    D.Poki.debutJeu();
    if (e.phase === "revelation") e.attente = setTimeout(apres, 800);
    else { e.debut = performance.now(); $(".reponse", ECRAN).focus(); }
  }
  function quitter() {
    e.pause = false; e.phase = "menu";
    clearTimeout(e.attente);
    arreterCache();
    ici(".pause-fond").hidden = true;
    ici(".photo-animal").classList.remove("en-pause");
    D.Poki.finJeu();
    ouvrir();
  }
  function terminer() {
    if (e.phase !== "revelation") return;
    e.phase = "fin";
    clearTimeout(e.attente);
    arreterCache();
    D.Poki.finJeu();
    if (e.bonnes === TOTAL) D.debloquer("animal10", e.nouveauxBadges);
    const nom = (window.DevineBoutique && window.DevineBoutique.nomCategorie("animal", e.variante || e.zone)) || nomZone(e.zone);
    D.afficherFin({
      titre: e.bonnes === TOTAL ? "Sans faute !" : e.bonnes >= 7 ? "Bravo !" : e.bonnes >= 4 ? "Pas mal !" : "Partie terminée",
      score: e.score,
      seuils: [700, 1500],
      cleRecord: "animal:" + e.zone + (e.variante ? ":" + e.variante : ""),
      stats: [
        ["Bonnes réponses", `${e.bonnes}/${TOTAL}`],
        ["Meilleure série", e.meilleureSerie],
        ["Catégorie", nom]
      ],
      badges: e.nouveauxBadges,
      rejouer: () => lancer(e.zone, e.variante),
      changer: ouvrir,
      texteChanger: "Changer de catégorie"
    });
  }

  /* ---------------- Crédits des photos ---------------- */
  async function remplirCredits(ul) {
    if (!ul || ul.childElementCount) return;
    try { await charger(); } catch (err) { return; }
    for (const a of ANIMAUX.slice().sort((x, y) => x.nom.localeCompare(y.nom, "fr"))) {
      const li = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = a.nom;
      li.appendChild(strong);
      li.appendChild(document.createTextNode(` — photo : ${a.auteur}, ${a.licence}. `));
      const small = document.createElement("small");
      small.textContent = `Wikimedia Commons, fichier « ${a.fichier} »`;
      li.appendChild(small);
      ul.appendChild(li);
    }
  }

  /* ---------------- Commandes ---------------- */
  $$(".reponse", ECRAN).forEach(b => b.addEventListener("click", () => repondre(Number(b.dataset.reponse))));
  ici(".bouton-pause-animal").addEventListener("click", pause);
  ici(".joker-5050").addEventListener("click", cinquante);
  ici(".bouton-suivant-animal").addEventListener("click", () => { D.Son.jouer("clic"); apres(); });
  $('[data-animal-action="reprendre"]').addEventListener("click", () => { D.Son.jouer("clic"); reprendre(); });
  $('[data-animal-action="quitter"]').addEventListener("click", () => { D.Son.jouer("clic"); quitter(); });
  document.addEventListener("keydown", ev => {
    if (D.ecranCourant === "animal" && ev.key === "Escape") { D.afficherAccueil(); return; }
    if (D.ecranCourant !== "animal-jeu") return;
    if (ev.key === "Escape" || ev.key === "p" || ev.key === "P") { ev.preventDefault(); e.pause ? reprendre() : pause(); return; }
    if (e.pause) return;
    if (e.phase === "revelation" && (ev.key === "Enter" || ev.key === " " || ev.key === "ArrowRight")) { ev.preventDefault(); apres(); return; }
    if (e.phase !== "choix") return;
    if (ev.key === "j" || ev.key === "J") { ev.preventDefault(); cinquante(); return; }
    const k = ["1", "2", "3", "4"].indexOf(ev.key);
    if (k >= 0) { ev.preventDefault(); repondre(k); }
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });

  window.DevineAnimal = { ouvrir, lancer, repondre, cinquante, suivant: apres, remplirCredits, etat: e, TOTAL, ZONES };
})();
