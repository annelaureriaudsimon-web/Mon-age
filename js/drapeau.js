/* ==========================================================
   Devine le drapeau — un grand drapeau, 4 noms de pays, 10 drapeaux par partie.
   Zones : Monde ou un continent (classement M49 de l'ONU).
   Utilise les outils communs (window.Devine) et data/pays.json.
   ========================================================== */
(() => {
  "use strict";
  const D = window.Devine;
  if (!D) return;
  const { $, $$ } = D;
  const ECRAN = $("#ecran-drapeau-jeu");
  const ici = s => $(s, ECRAN);
  const TOTAL = 10;          // drapeaux par partie
  const BONUS_MAX = 50;      // bonus de rapidité maximum
  const BONUS_DUREE = 8000;  // en millisecondes : au-delà, plus de bonus

  const ZONES = [
    { id: "Monde",     texte: "Tous les pays",  couleur: "#5b9bff", mini: ["br", "ca", "au"] },
    { id: "Europe",    texte: "",               couleur: "#ffd23f", mini: ["fr", "de", "it"] },
    { id: "Afrique",   texte: "",               couleur: "#ff8a3d", mini: ["sn", "ma", "ke"] },
    { id: "Asie",      texte: "",               couleur: "#ff7eb9", mini: ["cn", "in", "kr"] },
    { id: "Amériques", texte: "",               couleur: "#2ee6c9", mini: ["us", "mx", "ar"] },
    { id: "Océanie",   texte: "",               couleur: "#b79cff", mini: ["au", "nz", "fj"] }
  ];

  // Drapeaux que presque tout le monde connaît : ils servent pour les premières questions
  const FACILES = new Set(("fr de it es gb us ca br ar mx jp cn kr in ru au nz ch be nl pt gr se no dk fi ie pl ua tr " +
    "il eg ma dz tn sn ci cm za ng ke sa ae qa cl co pe jm cu th vn id ph pk ir at cz hr ar fj").split(" "));
  // Drapeaux qui se ressemblent : proposés ensemble pour corser la fin de partie
  const SOSIES = [
    ["id", "mc", "pl"], ["ro", "td", "ad", "md"], ["ie", "ci", "it"], ["nl", "lu", "py", "hr"], ["au", "nz"],
    ["no", "is", "dk", "fi", "se"], ["sn", "ml", "gn", "cm"], ["co", "ec", "ve"], ["sk", "si", "ru", "rs"],
    ["at", "lv", "lb"], ["jo", "ps", "sd"], ["eg", "iq", "sy", "ye"], ["ae", "kw"], ["bh", "qa"],
    ["hn", "ni", "sv", "gt", "ar"], ["ht", "li"], ["ne", "in"], ["tr", "tn"], ["us", "lr", "my"],
    ["cl", "cu"], ["mx", "it"], ["be", "de"], ["bo", "gh"], ["ga", "sl"], ["fm", "so"]
  ];
  // Catégorie drôle « Drapeaux d'animaux » : ce que montre chaque drapeau
  const ANIMAUX = {
    al: "un aigle à deux têtes", bt: "un dragon, le Druk", mx: "un aigle qui mange un serpent", lk: "un lion qui tient une épée",
    ug: "une grue royale", zm: "un aigle pêcheur", dm: "un perroquet, l'amazone impériale", ki: "une frégate, un oiseau de mer",
    pg: "un oiseau de paradis", md: "un aigle sur le blason", me: "un aigle à deux têtes et un lion", rs: "un aigle à deux têtes",
    eg: "l'aigle de Saladin", ec: "un condor des Andes", kz: "un aigle des steppes", fj: "un lion et une colombe sur le blason",
    zw: "l'oiseau du Zimbabwe", gt: "un quetzal, oiseau national"
  };
  const sosiesDe = id => SOSIES.filter(g => g.includes(id)).flat().filter(x => x !== id);

  const ENTIER = new Intl.NumberFormat("fr-FR");
  const UN = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
  function habitants(n) {
    if (n >= 1e9) return `${UN.format(n / 1e9)} milliard${n >= 2e9 ? "s" : ""} d'habitants`;
    if (n >= 1e6) return `${UN.format(n / 1e6)} million${n >= 2e6 ? "s" : ""} d'habitants`;
    return `${ENTIER.format(n)} habitants`;
  }

  /* ---------------- Données ---------------- */
  let PAYS = null, RANG = null;
  async function charger() {
    if (PAYS) return PAYS;
    try {
      const r = await fetch("data/pays.json", { cache: "no-cache" });
      if (!r.ok) throw new Error(r.status);
      PAYS = await r.json();
    } catch (err) {
      // ouverture sans serveur : on charge la copie data/pays.js
      PAYS = window.PAYS || await new Promise((ok, ko) => {
        const s = document.createElement("script");
        s.src = "data/pays.js";
        s.onload = () => ok(window.PAYS || []);
        s.onerror = ko;
        document.head.appendChild(s);
      });
    }
    // rang de population (0 = le plus peuplé), pour doser la difficulté
    RANG = new Map(PAYS.slice().sort((a, b) => b.population - a.population).map((p, i) => [p.id, i]));
    return PAYS;
  }

  const e = { zone: "Monde", file: [], index: 0, pays: null, options: [], bonnes: 0, score: 0, serie: 0, meilleureSerie: 0,
              debut: 0, phase: "menu", pause: false, nouveauxBadges: [], parties: 0, attente: 0, elimines: [] };

  /* ---------------- Écran de choix ---------------- */
  async function ouvrir() {
    try { await charger(); } catch (err) { D.toast("Impossible de charger les pays."); return; }
    const zone = $(".cases-zones");
    zone.innerHTML = "";
    const r = D.sauvegarde.meilleurs;
    for (const z of ZONES) {
      const n = z.id === "Monde" ? PAYS.length : PAYS.filter(p => p.continent === z.id).length;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "case-categorie case-zone";
      b.style.setProperty("--couleur", z.couleur);
      b.innerHTML = `<span class="mini-drapeaux" aria-hidden="true">${z.mini.map(id => `<img src="images/drapeaux/${id}.webp" alt="">`).join("")}</span><strong></strong><span class="texte-zone"></span>`;
      $("strong", b).textContent = z.id;
      const record = r["drapeau:" + z.id];
      $(".texte-zone", b).textContent = `${n} pays` + (record ? ` · record ${record}` : "");
      if (z.id === "Monde") b.dataset.focus = "";
      b.addEventListener("click", () => { D.Son.jouer("clic"); lancer(z.id); });
      zone.appendChild(b);
    }
    if (window.DevineBoutique) window.DevineBoutique.remplirDroles(zone, "drapeau");
    $(".drapeau-records").textContent = "Drapeaux : Wikimedia Commons. Continents : classement de l'ONU (la Turquie, Chypre et le Caucase y sont rangés en Asie).";
    D.afficher("drapeau");
  }

  /* ---------------- Préparation d'une partie ---------------- */
  function paysDe(zone) {
    if (zone === "Monde") return PAYS;
    if (zone === "Animaux") return PAYS.filter(p => ANIMAUX[p.id]);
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
      // questions 1 à 4 : drapeaux connus ; 5 à 7 : pays assez peuplés ; 8 à 10 : tout le reste
      const p = i < 4 ? prendre(faciles, moyens, durs) : i < 7 ? prendre(moyens, faciles, durs) : prendre(durs, moyens, faciles);
      if (p) file.push(p);
    }
    return file;
  }

  function choixPour(p, i) {
    const memeZone = e.zone === "Animaux" ? paysDe("Animaux").filter(x => x !== p) : PAYS.filter(x => x !== p && x.continent === p.continent);
    let candidats = e.zone === "Monde" && i < 3 ? PAYS.filter(x => x !== p) : memeZone;
    const pris = [];
    if (i >= 4) {
      // fin de partie : on glisse des drapeaux qui se ressemblent
      const sosies = D.melanger(sosiesDe(p.id).map(id => PAYS.find(x => x.id === id))
        .filter(x => x && paysDe(e.zone).includes(x)));
      pris.push(...sosies.slice(0, i >= 7 ? 2 : 1));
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
    Object.assign(e, { zone, file: fileDeQuestions(zone), index: 0, bonnes: 0, score: 0, serie: 0, meilleureSerie: 0,
                       phase: "choix", pause: false, nouveauxBadges: [], variante });
    const nomDrole = window.DevineBoutique ? window.DevineBoutique.nomCategorie("drapeau", variante || zone) : "";
    ici(".hud-mode").textContent = "Devine le drapeau · " + (nomDrole || zone);
    ici(".pause-fond").hidden = true;
    majScore(false);
    majCombo();
    D.afficher("drapeau-jeu");
    D.Poki.debutJeu();
    question();
  }

  /* ---------------- Une question ---------------- */
  function question() {
    const p = e.pays = e.file[e.index];
    e.options = choixPour(p, e.index);
    e.phase = "choix";
    const img = ici(".image-drapeau");
    img.classList.remove("entre"); void img.offsetWidth; img.classList.add("entre");
    ici(".bonus-vitesse").classList.remove("montre"); // sinon l'ancien « +points » réapparaît
    if (window.DevineBoutique) window.DevineBoutique.poserVariante(img, e.variante);
    img.src = p.drapeau;
    // on prépare le drapeau suivant pour qu'il s'affiche sans attendre
    const suivant = e.file[e.index + 1];
    if (suivant) new Image().src = suivant.drapeau;
    $$(".reponse", ECRAN).forEach((b, k) => {
      b.classList.remove("juste", "faux", "eteinte", "eliminee");
      b.removeAttribute("aria-disabled");
      $(".nom-reponse", b).textContent = e.options[k].nom;
    });
    ici(".info-drapeau").textContent = "";
    e.elimines = [];
    majJoker();
    ici(".hud-progression").textContent = `Drapeau ${e.index + 1}/${TOTAL}`;
    e.debut = performance.now();
    D.annoncer(`Drapeau ${e.index + 1} sur ${TOTAL}. Réponses : ${e.options.map((o, k) => `${k + 1}, ${o.nom}`).join(" ; ")}.`);
    setTimeout(() => { if (e.phase === "choix") $(".reponse", ECRAN).focus({ preventScroll: true }); }, 60);
  }

  function repondre(k) {
    if (e.phase !== "choix" || e.pause || D.ecranCourant !== "drapeau-jeu") return;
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
    const info = ici(".info-drapeau");
    if (window.DevineBoutique) window.DevineBoutique.revelerVariante(ici(".image-drapeau"));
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
      info.textContent = ANIMAUX[p.id] && e.zone === "Animaux" ? `${p.nom} · on y voit ${ANIMAUX[p.id]}` : `${p.nom} · ${p.continent} · ${habitants(p.population)}`;
      D.Son.jouer(e.serie % 5 === 0 ? "exact" : "bonne");
      if (e.serie % 5 === 0) D.confettis();
      D.annoncer(`Bravo, c'est ${p.nom} ! Plus ${gain} points.`);
    } else {
      if (!(window.DevineBoutique && window.DevineBoutique.bouclier(e.serie))) e.serie = 0; // bouclier de la boutique
      info.textContent = ANIMAUX[p.id] && e.zone === "Animaux" ? `C'était : ${p.nom} · ${ANIMAUX[p.id]}` : `C'était : ${p.nom} · ${p.continent}`;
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
    if (D.ecranCourant !== "drapeau-jeu" || e.pause || e.phase === "fin") return;
    e.pause = true;
    clearTimeout(e.attente);
    ici(".pause-fond").hidden = false;
    D.Poki.finJeu();
    setTimeout(() => $('[data-drapeau-action="reprendre"]').focus(), 30);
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
    if (e.bonnes === TOTAL) D.debloquer("drapeau10", e.nouveauxBadges);
    D.afficherFin({
      titre: e.bonnes === TOTAL ? "Sans faute !" : e.bonnes >= 7 ? "Bravo !" : e.bonnes >= 4 ? "Pas mal !" : "Partie terminée",
      score: e.score,
      seuils: [700, 1500],
      cleRecord: "drapeau:" + e.zone + (e.variante ? ":" + e.variante : ""),
      stats: [
        ["Bonnes réponses", `${e.bonnes}/${TOTAL}`],
        ["Meilleure série", e.meilleureSerie],
        ["Zone", (window.DevineBoutique && window.DevineBoutique.nomCategorie("drapeau", e.variante || e.zone)) || e.zone]
      ],
      badges: e.nouveauxBadges,
      rejouer: () => lancer(e.zone, e.variante),
      changer: ouvrir,
      texteChanger: "Changer de zone"
    });
  }

  /* ---------------- Commandes ---------------- */
  $$(".reponse", ECRAN).forEach(b => b.addEventListener("click", () => repondre(Number(b.dataset.reponse))));
  ici(".bouton-pause-drapeau").addEventListener("click", pause);
  ici(".joker-5050").addEventListener("click", cinquante);
  $('[data-drapeau-action="reprendre"]').addEventListener("click", () => { D.Son.jouer("clic"); reprendre(); });
  $('[data-drapeau-action="quitter"]').addEventListener("click", () => { D.Son.jouer("clic"); quitter(); });
  document.addEventListener("keydown", ev => {
    if (D.ecranCourant === "drapeau" && ev.key === "Escape") { D.afficherAccueil(); return; }
    if (D.ecranCourant !== "drapeau-jeu") return;
    if (ev.key === "Escape" || ev.key === "p" || ev.key === "P") { ev.preventDefault(); e.pause ? reprendre() : pause(); return; }
    if (e.pause || e.phase !== "choix") return;
    if (ev.key === "j" || ev.key === "J") { ev.preventDefault(); cinquante(); return; }
    const k = ["1", "2", "3", "4"].indexOf(ev.key);
    if (k >= 0) { ev.preventDefault(); repondre(k); }
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });

  window.DevineDrapeau = { ouvrir, lancer, repondre, cinquante, etat: e, TOTAL };
})();
