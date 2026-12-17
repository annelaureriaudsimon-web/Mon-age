/* ==========================================================
   Devine l'âge — logique du jeu
   HTML / CSS / JavaScript simples, sans framework ni serveur.
   ========================================================== */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------------- Réglages du jeu ---------------- */
  const AGE_DEPART = 40;
  const CATEGORIES = ["Tous", "Sport", "Musique", "Cinéma et télé", "Internet", "Divers", "Personnages historiques", "Inconnus"];
  /* Les cases de « Personnes célèbres » (« Tous » = toutes les célébrités, sans les inconnus) */
  const CASES_CATEGORIES = [
    { cat: "Tous",                   texte: "Un peu de tout",              couleur: "#ffd23f" },
    { cat: "Sport",                  texte: "Foot, tennis, judo, natation…", couleur: "#5b9bff" },
    { cat: "Musique",                texte: "Chanteurs et chanteuses",     couleur: "#ff7ab8" },
    { cat: "Cinéma et télé",         texte: "Acteurs et actrices",         couleur: "#b08cff" },
    { cat: "Internet",               texte: "Youtubeurs et streameurs",    couleur: "#2ee6c9" },
    { cat: "Divers",                 texte: "Sciences, cuisine, espace…",  couleur: "#ffb03b" },
    { cat: "Personnages historiques", texte: "Les légendes d'hier",        couleur: "#ffffff" }
  ];
  /* Les cases de l'accueil : une case par jeu jouable */
  const SVG_PAYS = '<svg viewBox="0 0 100 80"><path d="M18 30 L30 14 L48 18 L58 8 L74 16 L86 34 L78 50 L84 64 L62 72 L50 62 L34 70 L20 58 L12 44 Z" fill="#fff" stroke="#1d0b4a" stroke-width="5" stroke-linejoin="round"/></svg>';
  const SVG_PATTE = '<svg viewBox="0 0 100 90"><g fill="#fff" stroke="#1d0b4a" stroke-width="6"><ellipse cx="50" cy="62" rx="22" ry="19"/><ellipse cx="22" cy="38" rx="10" ry="13" transform="rotate(-20 22 38)"/><ellipse cx="40" cy="20" rx="10" ry="14"/><ellipse cx="60" cy="20" rx="10" ry="14"/><ellipse cx="78" cy="38" rx="10" ry="13" transform="rotate(20 78 38)"/></g></svg>';
  const JEUX = [
    { id: "age",       nom: "Devine l'âge",        texte: "Quel âge avait-il sur la photo ?",        couleur: "#ffd23f", jouable: true, picto: '<div class="mascotte-place" data-humeur="contente"></div>' },
    { id: "plusmoins", nom: "Plus ou moins",       texte: "Le plus peuplé ou le plus âgé ?", couleur: "#2ee6c9", jouable: true, picto: "▲▼" },
    { id: "drapeau",   nom: "Devine le drapeau",   texte: "Reconnais les drapeaux du monde",         couleur: "#5b9bff", jouable: true, picto: '<span class="drapeau"><i style="background:#2ecc71"></i><i style="background:#fff"></i><i style="background:#ff6b6b"></i></span>' },
    { id: "pays",      nom: "Devine le pays",      texte: "Trouve le pays grâce à sa forme",         couleur: "#3ccf7a", jouable: true, picto: SVG_PAYS },
    { id: "animal",    nom: "Devine l'animal",     texte: "Reconnais l'animal sur la photo",          couleur: "#ff8a3d", jouable: true, picto: SVG_PATTE }
  ];
  const AIDE_MODES = { classique: "10 personnes, un score total", chrono: "60 secondes, bonus de rapidité", survie: "3 cœurs : plus de 5 ans d'écart, un cœur en moins" };
  const MODES = {
    classique: { nom: "Classique", nb: 10, etoiles: [400, 700] },
    chrono:    { nom: "Contre-la-montre", duree: 60, etoiles: [500, 900] },
    survie:    { nom: "Survie", coeurs: 3, etoiles: [600, 1200] },
    defi:      { nom: "Défi du jour", nb: 5, etoiles: [200, 350] }
  };
  const BADGES = [
    { id: "exact",      nom: "Pile poil",     texte: "Trouver un âge exact",                         icone: "images/ui/badge-exact.png" },
    { id: "serie5",     nom: "En feu",        texte: "5 bonnes réponses d'affilée",                  icone: "images/ui/badge-serie.png" },
    { id: "mille",      nom: "Mille points",  texte: "Marquer 1000 points dans une partie",          icone: "images/ui/badge-mille.png" },
    { id: "categories", nom: "Touche-à-tout", texte: "Jouer une partie dans chacune des 7 catégories", icone: "images/ui/badge-categories.png" },
    { id: "pm10",       nom: "Sans faute",    texte: "Plus ou moins : 10 bonnes réponses sur 10",   icone: "images/ui/badge-pm.png" },
    { id: "drapeau10",  nom: "Globe-trotteur", texte: "Devine le drapeau : 10 drapeaux sur 10",      icone: "images/ui/badge-drapeau.png" },
    { id: "forme10",    nom: "Cartographe",    texte: "Devine le pays : 10 pays sur 10",             icone: "images/ui/badge-forme.png" },
    { id: "animal10",   nom: "Zoologiste",     texte: "Devine l'animal : 10 animaux sur 10",         icone: "images/ui/badge-animal.png" }
  ];
  const ICONES = { son: "images/ui/son.png", sonCoupe: "images/ui/son-coupe.png", coeur: "images/ui/coeur.svg", etoile: "images/ui/etoile.png" };
  const COULEURS_AVATAR = ["#6c3bf5", "#ff4fa3", "#14b8a6", "#f59e0b", "#3b82f6", "#e11d48"];

  /* Barème : écart en années -> points */
  function pointsPourEcart(e) {
    if (e === 0) return 100;
    if (e === 1) return 80;
    if (e === 2) return 60;
    if (e === 3) return 45;
    if (e === 4) return 30;
    if (e === 5) return 20;
    if (e <= 9) return 10;
    return 0;
  }
  /* Série : 3 bonnes réponses d'affilée = ×1,5 ; 5 = ×2 */
  function multiplicateur(serie) { return serie >= 5 ? 2 : serie >= 3 ? 1.5 : 1; }

  /* ---------------- Séries : on les entend et on les voit (tous les jeux) ---------------- */
  // la note monte de 2 demi-tons à chaque bonne réponse d'affilée (jusqu'à une octave)
  function sonSerie(serie) {
    if (serie > 0 && serie % 5 === 0) Son.jouer("exact");
    else Son.jouer("bonne", Math.min(12, 2 * Math.max(0, serie - 1)));
  }
  const PALIERS = { 3: "Série de 3 ! Points ×1,5", 5: "Série de 5 ! Points ×2", 8: "Série de 8 : inarrêtable !", 10: "10 d'affilée : parfait !" };
  function feterSerie(serie) {
    const texte = PALIERS[serie];
    if (!texte) return;
    let el = $(".fete-serie");
    if (!el) { el = document.createElement("div"); el.className = "fete-serie"; el.setAttribute("aria-hidden", "true"); document.body.appendChild(el); }
    el.textContent = texte;
    el.dataset.niveau = serie >= 8 ? 3 : serie >= 5 ? 2 : 1;
    el.classList.remove("montre"); void el.offsetWidth; el.classList.add("montre");
  }
  // à appeler après une bonne réponse, avec la série déjà augmentée
  function bonneReponse(serie) {
    sonSerie(serie);
    feterSerie(serie);
    if (serie > 0 && serie % 5 === 0) confettis();
  }
  const FLAMME = '<svg class="flamme" viewBox="0 0 24 28" aria-hidden="true"><path d="M12 2c1 5 8 8 8 15a8 8 0 0 1-16 0c0-4 2-6 4-8 0 3 1 4 3 5-1-4 0-8 1-12z" fill="#ffd23f" stroke="#1d0b4a" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 15c2 2 3 3 3 5a3 3 0 0 1-6 0c0-2 1-3 3-5z" fill="#ff8a3d"/></svg>';
  // la pastille « Série » du haut de l'écran : une flamme qui grandit avec la série
  function majComboCommun(el, serie) {
    if (!el) return;
    const m = multiplicateur(serie);
    if (m > 1) {
      el.hidden = false;
      el.dataset.niveau = serie >= 8 ? 3 : m >= 2 ? 2 : 1;
      el.innerHTML = `${FLAMME}<span class="combo-long">Série ${serie} · </span>×${String(m).replace(".", ",")}`;
    } else { el.hidden = true; el.removeAttribute("data-niveau"); }
  }
  function messagePourEcart(e) {
    if (e === 0) return "Pile poil !";
    if (e <= 2) return "Tout proche !";
    if (e <= 5) return "Raté de peu";
    return "Loin du compte";
  }

  /* ---------------- Dates et âges ---------------- */
  function ageLe(naissance, date = new Date()) {
    const [a, m, j] = naissance.split("-").map(Number);
    let age = date.getFullYear() - a;
    const mois = date.getMonth() + 1;
    if (mois < m || (mois === m && date.getDate() < j)) age--;
    return age;
  }
  const formatDate = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  function dateLisible(naissance) {
    const [a, m, j] = naissance.split("-").map(Number);
    return formatDate.format(new Date(Date.UTC(a, m - 1, j))).replace(/^1 /, "1er ");
  }
  const formatMois = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });
  function moisLisible(date) {
    const [a, m] = date.split("-").map(Number);
    if (!m) return String(a); // seule l'année est connue
    return formatMois.format(new Date(Date.UTC(a, m - 1, 15)));
  }
  /* La bonne réponse : l'âge qu'avait la personne le jour de la photo.
     date_photo peut être AAAA-MM-JJ, AAAA-MM ou AAAA : si le jour ou le mois manque,
     la personne a pu avoir deux âges ; les deux comptent alors comme « âge exact ». */
  function ageSurPhoto(p) {
    if (!p.date_photo) { const a = ageLe(p.naissance); return { min: a, max: a }; }
    const [a, m, j] = p.date_photo.split("-").map(Number);
    const debut = new Date(a, m ? m - 1 : 0, j || 1);
    const fin = j ? debut : m ? new Date(a, m, 0) : new Date(a, 11, 31);
    return { min: ageLe(p.naissance, debut), max: ageLe(p.naissance, fin) };
  }
  function texteAge(plage) { return plage.min === plage.max ? String(plage.min) : `${plage.min} ou ${plage.max}`; }
  function aujourdhui() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  /* ---------------- Hasard (avec graine pour le défi du jour) ---------------- */
  function hachage(texte) {
    let h = 2166136261;
    for (let i = 0; i < texte.length; i++) { h ^= texte.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function generateur(graine) {
    return () => {
      graine = (graine + 0x6D2B79F5) | 0;
      let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function melanger(liste, hasard = Math.random) {
    for (let i = liste.length - 1; i > 0; i--) {
      const j = Math.floor(hasard() * (i + 1));
      [liste[i], liste[j]] = [liste[j], liste[i]];
    }
    return liste;
  }

  /* ---------------- Sauvegarde (localStorage, protégée) ---------------- */
  const CLE = "devine-age-v1";
  function sauvegardeVide() { return { meilleurs: {}, badges: {}, categories: [], son: true, defis: {} }; }
  function chargerSauvegarde() {
    try {
      const s = JSON.parse(localStorage.getItem(CLE));
      if (s && typeof s === "object") return Object.assign(sauvegardeVide(), s);
    } catch (e) { /* stockage indisponible : on joue sans */ }
    return sauvegardeVide();
  }
  const sauvegarde = chargerSauvegarde();
  function enregistrer() {
    try { localStorage.setItem(CLE, JSON.stringify(sauvegarde)); } catch (e) { /* rien */ }
  }

  /* ---------------- Sons ---------------- */
  const Son = {
    contexte: null, tampons: {}, elements: {}, enPub: false,
    init() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC && location.protocol !== "file:") { try { this.contexte = new AC(); } catch (e) { this.contexte = null; } }
      for (const nom of ["clic", "bonne", "exact", "mauvaise", "fin"]) {
        const el = new Audio(`sons/${nom}.wav`);
        el.preload = "auto";
        this.elements[nom] = el;
        if (this.contexte) {
          fetch(`sons/${nom}.wav`)
            .then(r => r.arrayBuffer())
            .then(b => new Promise((ok, ko) => this.contexte.decodeAudioData(b, ok, ko)))
            .then(t => { this.tampons[nom] = t; })
            .catch(() => {});
        }
      }
      const reveil = () => { if (this.contexte && this.contexte.state === "suspended") this.contexte.resume().catch(() => {}); };
      ["pointerdown", "keydown", "touchend"].forEach(t => document.addEventListener(t, reveil, { passive: true }));
    },
    // demiTons : joue le son plus aigu (une série qui monte d'une note à chaque bonne réponse)
    jouer(nom, demiTons = 0) {
      if (!sauvegarde.son || this.enPub) return;
      const vitesse = Math.pow(2, demiTons / 12);
      try {
        if (this.contexte && this.tampons[nom]) {
          const src = this.contexte.createBufferSource();
          src.buffer = this.tampons[nom];
          src.playbackRate.value = vitesse;
          src.connect(this.contexte.destination);
          src.start();
          return;
        }
        const el = this.elements[nom];
        if (el) { el.currentTime = 0; el.preservesPitch = false; el.playbackRate = vitesse; el.play().catch(() => {}); }
      } catch (e) { /* pas de son, tant pis */ }
    },
    basculer() {
      sauvegarde.son = !sauvegarde.son;
      enregistrer();
      majBoutonsSon();
      if (sauvegarde.son) this.jouer("clic");
    }
  };
  function majBoutonsSon() {
    $$(".bouton-son").forEach(b => {
      b.setAttribute("aria-label", sauvegarde.son ? "Couper le son" : "Remettre le son");
      b.setAttribute("aria-pressed", String(!sauvegarde.son));
      $("img", b).src = sauvegarde.son ? ICONES.son : ICONES.sonCoupe;
    });
  }

  /* ---------------- Poki SDK (le jeu marche aussi sans) ---------------- */
  const Poki = {
    pret: false, enJeu: false,
    charger() {
      return new Promise(resolve => {
        if (location.protocol === "file:") return resolve(false);
        let fini = false;
        const finir = ok => { if (!fini) { fini = true; resolve(ok); } };
        const s = document.createElement("script");
        s.src = "https://game-cdn.poki.com/scripts/v2/poki-sdk.js";
        s.onload = () => {
          if (!window.PokiSDK) return finir(false);
          window.PokiSDK.init()
            .then(() => { this.pret = true; finir(true); })
            .catch(() => { this.pret = true; finir(true); }); // bloqueur de pub : le SDK répond quand même
        };
        s.onerror = () => finir(false);
        setTimeout(() => finir(false), 4000);
        document.head.appendChild(s);
      });
    },
    appel(nom, ...args) {
      try { if (this.pret && window.PokiSDK && typeof window.PokiSDK[nom] === "function") return window.PokiSDK[nom](...args); } catch (e) { /* rien */ }
      return undefined;
    },
    chargementTermine() { this.appel("gameLoadingFinished"); },
    debutJeu() { if (!this.enJeu) { this.enJeu = true; this.appel("gameplayStart"); } },
    finJeu() { if (this.enJeu) { this.enJeu = false; this.appel("gameplayStop"); } },
    pub() {
      if (!this.pret || !window.PokiSDK) return Promise.resolve();
      return new Promise(resolve => {
        let fini = false;
        const fin = () => { if (!fini) { fini = true; Son.enPub = false; resolve(); } };
        Son.enPub = true; // son coupé pendant la pub
        try {
          const p = window.PokiSDK.commercialBreak(() => { Son.enPub = true; });
          if (p && typeof p.then === "function") p.then(fin, fin); else fin();
        } catch (e) { fin(); }
        setTimeout(fin, 60000);
      });
    }
  };

  /* ---------------- Données ---------------- */
  let PERSONNES = [];
  async function chargerDonnees() {
    try {
      const r = await fetch("data/personnalites.json", { cache: "no-cache" });
      if (!r.ok) throw new Error(r.status);
      return await r.json();
    } catch (e) {
      // Fichier ouvert directement (sans serveur) : on charge la copie en JavaScript
      return new Promise((ok, ko) => {
        const s = document.createElement("script");
        s.src = "data/personnalites.js";
        s.onload = () => ok(window.PERSONNALITES || []);
        s.onerror = () => ko(e);
        document.head.appendChild(s);
      });
    }
  }

  /* ---------------- Écrans ---------------- */
  let ecranCourant = "chargement";
  function afficher(nom) {
    $$(".ecran").forEach(e => e.classList.toggle("actif", e.id === `ecran-${nom}`));
    ecranCourant = nom;
    const cible = $(`#ecran-${nom} [data-focus]`);
    if (cible) setTimeout(() => cible.focus({ preventScroll: true }), 30);
  }
  function annoncer(texte) {
    const a = $("#annonce");
    a.textContent = "";
    setTimeout(() => { a.textContent = texte; }, 30);
  }
  let minuterieToast = 0;
  function toast(texte) {
    const t = $(".toast");
    t.textContent = texte;
    t.hidden = false;
    t.style.animation = "none"; void t.offsetWidth; t.style.animation = "";
    clearTimeout(minuterieToast);
    minuterieToast = setTimeout(() => { t.hidden = true; }, 2600);
  }

  /* ---------------- Mascotte ---------------- */
  function installerMascottes() {
    const modele = $("#modele-mascotte");
    $$(".mascotte-place").forEach(p => { p.innerHTML = ""; p.appendChild(modele.content.cloneNode(true)); });
  }
  function humeur(place, h) {
    place.dataset.humeur = "neutre";
    void place.offsetWidth; // relance l'animation
    place.dataset.humeur = h;
  }

  /* ---------------- Photos ---------------- */
  function initiales(nom) {
    return nom.split(/[\s-]+/).filter(Boolean).slice(0, 2).map(m => m[0].toUpperCase()).join("");
  }
  function precharger(personne) {
    if (personne && personne.photo) { const i = new Image(); i.src = personne.photo; }
  }

  /* ---------------- État de la partie ---------------- */
  const etat = {
    mode: "classique", categorie: "Tous", modeChoisi: "classique",
    file: [], index: 0, personne: null,
    score: 0, serie: 0, meilleureSerie: 0, exacts: 0, ecarts: [],
    coeurs: 3, tempsRestant: 60, minuterie: 0,
    debutQuestion: 0, valeur: AGE_DEPART,
    phase: "menu", pause: false, nouveauxBadges: [], parties: 0, suivantAuto: 0
  };

  function fileDeQuestions(mode, categorie) {
    if (mode === "defi") {
      const hasard = generateur(hachage("devine-age-" + aujourdhui()));
      const triees = PERSONNES.filter(p => p.categorie !== "Inconnus").sort((a, b) => (a.id < b.id ? -1 : 1));
      return melanger(triees, hasard).slice(0, MODES.defi.nb);
    }
    const celebres = PERSONNES.filter(p => p.categorie !== "Inconnus");
    const choix = categorie === "Tous" ? celebres : PERSONNES.filter(p => p.categorie === categorie);
    const melange = melanger(choix.slice());
    return mode === "classique" ? melange.slice(0, MODES.classique.nb) : melange;
  }

  // nombre de parties jouées depuis l'ouverture, tous jeux confondus
  function partiesJouees() {
    return [etat, window.DevinePM, window.DevineDrapeau, window.DevineForme, window.DevineAnimal]
      .reduce((n, x) => n + ((x && (x.etat || x).parties) || 0), 0);
  }

  async function lancerPartie(mode, categorie, variante = null) {
    if (partiesJouees() > 0) await Poki.pub(); // une pub entre deux parties
    etat.parties++;
    Object.assign(etat, {
      mode, categorie: mode === "defi" ? "Tous" : categorie,
      file: fileDeQuestions(mode, categorie), index: 0,
      score: 0, serie: 0, meilleureSerie: 0, exacts: 0, ecarts: [],
      coeurs: MODES.survie.coeurs, tempsRestant: MODES.chrono.duree,
      phase: "choix", pause: false, nouveauxBadges: [],
      variante: mode === "defi" ? null : variante   // catégorie drôle de la boutique (flou, envers)
    });
    if (mode !== "defi" && categorie !== "Tous" && !sauvegarde.categories.includes(categorie)) {
      sauvegarde.categories.push(categorie);
      enregistrer();
      if (CATEGORIES.slice(1).every(c => sauvegarde.categories.includes(c))) debloquer("categories");
    }
    const nomVariante = etat.variante && window.DevineBoutique ? window.DevineBoutique.nomCategorie("age", etat.variante) : "";
    $(".hud-mode").textContent = MODES[mode].nom + " · " + (nomVariante || (etat.categorie === "Tous" ? "Personnes célèbres" : etat.categorie));
    $(".combo").hidden = true;
    $(".pause-fond").hidden = true;
    majScore(false);
    afficher("jeu");
    Poki.debutJeu();
    if (mode === "chrono") demarrerMinuterie();
    poserQuestion();
  }

  function partieFinie() {
    if (etat.mode === "chrono") return etat.tempsRestant <= 0;
    if (etat.mode === "survie") return etat.coeurs <= 0 || etat.index >= etat.file.length;
    return etat.index >= etat.file.length;
  }

  function poserQuestion() {
    if (partieFinie()) return terminer();
    if (etat.mode === "chrono" && etat.index >= etat.file.length) {
      etat.file = etat.file.concat(fileDeQuestions("chrono", etat.categorie));
    }
    const p = etat.file[etat.index];
    etat.personne = p;
    etat.phase = "choix";

    const carte = $(".carte");
    const img = $(".photo");
    const avatar = $(".avatar");
    carte.classList.add("retournee");
    $(".panneau-revelation").hidden = true;
    $(".panneau-choix").hidden = false;

    setTimeout(() => {
      $(".nom").textContent = p.nom;
      $(".description").textContent = p.description;
      avatar.hidden = true;
      img.hidden = false;
      // catégorie drôle : nom caché et bonus pour les rapides
      const autres = etat.variante === "envers" ? [] : [{ el: $(".description"), cache: "Qui est-ce ?", vrai: p.description }];
      const cache = window.DevineBoutique && window.DevineBoutique.demarrerDefi({ variante: etat.variante, carte: $(".carte"), nomEl: $(".nom"), nom: p.nom, autres });
      img.alt = cache ? "Photo d'une personne mystère" : `Photo de ${p.nom}`;
      const montrer = () => { carte.classList.remove("retournee"); };
      img.onload = montrer;
      img.onerror = () => {
        img.hidden = true;
        avatar.hidden = false;
        avatar.textContent = initiales(p.nom);
        avatar.style.background = COULEURS_AVATAR[hachage(p.nom) % COULEURS_AVATAR.length];
        avatar.setAttribute("role", "img");
        avatar.setAttribute("aria-label", `Initiales de ${p.nom}`);
        montrer();
      };
      if (window.DevineBoutique) window.DevineBoutique.poserVariante(img, etat.variante);
      if (p.photo) img.src = p.photo; else img.onerror();
      if (img.complete && img.naturalWidth) montrer();
      precharger(etat.file[etat.index + 1]);
    }, 220);

    regler(AGE_DEPART, false);
    majProgression();
    etat.debutQuestion = performance.now();
    annoncer(etat.variante
      ? `Question ${etat.index + 1}. Personne mystère${etat.variante === "envers" ? ", " + p.description : ""}. Quel âge avait cette personne sur la photo ? Plus tu réponds vite, plus ça rapporte.`
      : `Question ${etat.index + 1}. ${p.nom}, ${p.description}. Quel âge avait cette personne sur la photo ?`);
    setTimeout(() => { if (etat.phase === "choix") $(".curseur").focus({ preventScroll: true }); }, 260);
  }

  function regler(valeur, animer = true) {
    const v = Math.max(1, Math.min(100, Math.round(valeur)));
    const change = v !== etat.valeur;
    etat.valeur = v;
    $(".valeur-age span").textContent = v;
    const c = $(".curseur");
    c.value = v;
    c.setAttribute("aria-valuetext", `${v} ans`);
    if (animer && change) {
      const o = $(".valeur-age");
      o.classList.remove("bouge"); void o.offsetWidth; o.classList.add("bouge");
    }
  }

  function valider() {
    if (etat.phase !== "choix" || etat.pause || ecranCourant !== "jeu") return;
    etat.phase = "revelation";
    if (window.DevineBoutique) window.DevineBoutique.revelerVariante($(".photo"));
    const facteurDrole = window.DevineBoutique ? window.DevineBoutique.finirDefi() : 1; // bonus de la catégorie drôle
    const p = etat.personne;
    const plage = ageSurPhoto(p);
    const ecart = etat.valeur < plage.min ? plage.min - etat.valeur : etat.valeur > plage.max ? etat.valeur - plage.max : 0;
    const vrai = etat.valeur < plage.min ? plage.min : etat.valeur > plage.max ? plage.max : etat.valeur;
    const base = pointsPourEcart(ecart);
    const bon = ecart <= 2;
    // une erreur remet la série à zéro, sauf si un bouclier de la boutique la protège
    etat.serie = bon ? etat.serie + 1 : (window.DevineBoutique && window.DevineBoutique.bouclier(etat.serie) ? etat.serie : 0);
    etat.meilleureSerie = Math.max(etat.meilleureSerie, etat.serie);
    const mult = bon ? multiplicateur(etat.serie) : 1;
    let bonus = 0;
    if (etat.mode === "chrono" && base > 0) {
      const secondes = (performance.now() - etat.debutQuestion) / 1000;
      bonus = Math.round(base * 0.5 * Math.max(0, 1 - secondes / 8));
    }
    const gain = Math.round((Math.round(base * mult) + bonus) * facteurDrole);
    etat.score += gain;
    etat.ecarts.push(ecart);
    if (ecart === 0) etat.exacts++;
    if (etat.mode === "survie" && ecart > 5) etat.coeurs--;
    etat.index++;

    if (ecart === 0) debloquer("exact");
    if (etat.serie >= 5) debloquer("serie5");
    if (etat.score >= 1000) debloquer("mille");

    // Affichage de la révélation
    $(".panneau-choix").hidden = true;
    const panneau = $(".panneau-revelation");
    panneau.hidden = false;
    const msg = $(".message");
    msg.textContent = messagePourEcart(ecart);
    msg.classList.toggle("exact", ecart === 0);
    $(".naissance").textContent = `${p.genre === "F" ? "Née" : "Né"} le ${dateLisible(p.naissance)}`;
    $(".date-photo").textContent = p.date_photo
      ? `Photo prise en ${moisLisible(p.date_photo)} · ${p.deces ? `${p.genre === "F" ? "décédée" : "décédé"} en ${p.deces.slice(0, 4)}` : `aujourd'hui : ${ageLe(p.naissance)} ans`}`
      : "";
    $(".ton-choix").textContent = `Tu as dit ${etat.valeur} ans · ${ecart === 0 ? "aucun écart" : ecart + (ecart > 1 ? " ans" : " an") + " d'écart"}`;
    let texteGain = gain > 0 ? `+${gain} points` : "0 point";
    if (mult > 1) texteGain += ` (série ×${String(mult).replace(".", ",")})`;
    if (facteurDrole > 1 && gain > 0) texteGain += ` · bonus ×${String(facteurDrole).replace(".", ",")}`;
    if (bonus > 0) texteGain += ` · dont ${bonus} de rapidité`;
    if (etat.mode === "survie" && ecart > 5) texteGain += " · −1 cœur";
    $(".gain").textContent = texteGain;
    humeur($(".panneau-revelation .mascotte-place"), ecart === 0 ? "contente" : ecart <= 2 ? "contente" : ecart <= 5 ? "surprise" : "triste");
    compterJusqua(etat.valeur, vrai, texteAge(plage));
    majScore(gain > 0);
    majProgression();
    majCombo();

    if (ecart === 0) { Son.jouer("exact"); confettis(); feterSerie(etat.serie); }
    else if (ecart <= 2) { sonSerie(etat.serie); feterSerie(etat.serie); }
    else if (ecart <= 5) Son.jouer("clic");
    else Son.jouer("mauvaise");
    if (ecart >= 10) secouer();

    annoncer(`${messagePourEcart(ecart)} ${p.nom} avait ${texteAge(plage)} ans sur la photo. ${texteGain}.`);

    const bouton = $(".bouton-suivant");
    bouton.textContent = partieFinie() ? "Voir le résultat" : "Suivant →";
    if (etat.mode === "chrono") {
      bouton.hidden = true;
      clearTimeout(etat.suivantAuto);
      etat.suivantAuto = setTimeout(suivant, 1500);
    } else {
      bouton.hidden = false;
      setTimeout(() => bouton.focus({ preventScroll: true }), 50);
    }
  }

  function suivant() {
    if (etat.phase !== "revelation" || etat.pause) return;
    clearTimeout(etat.suivantAuto);
    Son.jouer("clic");
    poserQuestion();
  }

  function compterJusqua(depart, arrivee, texteFinal) {
    const el = $(".compteur span");
    const debut = performance.now();
    const duree = 900;
    const pas = t => {
      const k = Math.min(1, (t - debut) / duree);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(depart + (arrivee - depart) * e);
      if (k < 1 && etat.phase === "revelation") requestAnimationFrame(pas);
      else el.textContent = texteFinal || arrivee;
    };
    el.textContent = depart;
    requestAnimationFrame(pas);
  }

  /* ---------------- HUD ---------------- */
  function majScore(anime) {
    $(".hud-score-valeur").textContent = etat.score;
    if (anime) { const s = $(".hud-score"); s.classList.remove("gagne"); void s.offsetWidth; s.classList.add("gagne"); }
  }
  function majCombo() { majComboCommun($(".combo"), etat.serie); }
  function majProgression() {
    const el = $(".hud-progression");
    el.classList.remove("urgent");
    if (etat.mode === "chrono") {
      const s = Math.ceil(etat.tempsRestant);
      el.textContent = `0:${String(s).padStart(2, "0")}`;
      el.classList.toggle("urgent", s <= 10);
      el.setAttribute("aria-label", `${s} secondes restantes`);
    } else if (etat.mode === "survie") {
      el.innerHTML = "";
      for (let i = 0; i < MODES.survie.coeurs; i++) {
        const img = document.createElement("img");
        img.src = ICONES.coeur; img.alt = "";
        if (i >= etat.coeurs) img.className = "perdu";
        el.appendChild(img);
      }
      el.setAttribute("aria-label", `${etat.coeurs} cœur${etat.coeurs > 1 ? "s" : ""} restant${etat.coeurs > 1 ? "s" : ""}`);
    } else {
      const n = Math.min(etat.index + (etat.phase === "choix" ? 1 : 0), etat.file.length);
      el.textContent = `${n} / ${etat.file.length}`;
      el.setAttribute("aria-label", `Question ${n} sur ${etat.file.length}`);
    }
  }

  /* ---------------- Minuterie (contre-la-montre) ---------------- */
  function demarrerMinuterie() {
    arreterMinuterie();
    let precedent = performance.now();
    etat.minuterie = setInterval(() => {
      const maintenant = performance.now();
      if (etat.phase === "choix" && !etat.pause) {
        etat.tempsRestant = Math.max(0, etat.tempsRestant - (maintenant - precedent) / 1000);
        majProgression();
        if (etat.tempsRestant <= 0) terminer();
      }
      precedent = maintenant;
    }, 100);
  }
  function arreterMinuterie() { clearInterval(etat.minuterie); etat.minuterie = 0; }

  /* ---------------- Pause ---------------- */
  function mettreEnPause() {
    if (ecranCourant !== "jeu" || etat.pause || etat.phase === "fin") return;
    etat.pause = true;
    clearTimeout(etat.suivantAuto);
    $(".pause-fond").hidden = false;
    Poki.finJeu();
    setTimeout(() => $('[data-action="reprendre"]').focus(), 30);
  }
  function reprendre() {
    if (!etat.pause) return;
    etat.pause = false;
    $(".pause-fond").hidden = true;
    Poki.debutJeu();
    if (etat.phase === "revelation") {
      if (etat.mode === "chrono") etat.suivantAuto = setTimeout(suivant, 800);
      else $(".bouton-suivant").focus();
    } else $(".curseur").focus();
  }
  function quitterPartie() {
    if (window.DevineBoutique) window.DevineBoutique.arreterDefi();
    etat.pause = false;
    etat.phase = "menu";
    arreterMinuterie();
    clearTimeout(etat.suivantAuto);
    $(".pause-fond").hidden = true;
    Poki.finJeu();
    afficherAge();
  }

  /* ---------------- Fin de partie ---------------- */
  function terminer() {
    if (etat.phase === "fin") return;
    etat.phase = "fin";
    arreterMinuterie();
    clearTimeout(etat.suivantAuto);
    Poki.finJeu();
    if (etat.mode === "defi") {
      const j = aujourdhui();
      sauvegarde.defis = { [j]: Math.max(etat.score, (sauvegarde.defis || {})[j] || 0) };
      enregistrer();
    }
    const moyenne = etat.ecarts.length ? etat.ecarts.reduce((a, b) => a + b, 0) / etat.ecarts.length : 0;
    afficherFin({
      titre: etat.mode === "survie" && etat.coeurs <= 0 ? "Plus de cœurs !" : etat.mode === "chrono" ? "Temps écoulé !" : "Partie terminée !",
      score: etat.score,
      seuils: MODES[etat.mode].etoiles,
      cleRecord: etat.mode + (etat.mode !== "defi" && etat.categorie !== "Tous" ? ":" + etat.categorie : "") + (etat.variante ? ":" + etat.variante : ""),
      stats: [
        ["Âges exacts", etat.exacts],
        ["Écart moyen", etat.ecarts.length ? `${moyenne.toFixed(1).replace(".", ",")} an${moyenne >= 2 ? "s" : ""}` : "–"],
        ["Meilleure série", etat.meilleureSerie]
      ],
      badges: etat.nouveauxBadges,
      rejouer: () => lancerPartie(etat.mode, etat.categorie, etat.variante),
      changer: afficherAge,
      texteChanger: etat.mode === "defi" ? "Autre partie" : "Changer de catégorie"
    });
  }

  /* Écran de fin commun à tous les jeux */
  let actionsFin = { rejouer: () => {}, changer: () => afficherAccueil() };
  function afficherFin(o) {
    const etoiles = o.score >= o.seuils[1] ? 3 : o.score >= o.seuils[0] ? 2 : 1;
    const ancien = sauvegarde.meilleurs[o.cleRecord] || 0;
    const record = o.score > ancien;
    if (record) { sauvegarde.meilleurs[o.cleRecord] = o.score; enregistrer(); }
    $(".titre-fin").textContent = o.titre;
    const zoneEtoiles = $(".etoiles");
    zoneEtoiles.innerHTML = "";
    for (let i = 0; i < 3; i++) {
      const img = document.createElement("img");
      img.src = ICONES.etoile; img.alt = "";
      if (i < etoiles) img.className = "gagnee";
      zoneEtoiles.appendChild(img);
    }
    zoneEtoiles.setAttribute("aria-label", `${etoiles} étoile${etoiles > 1 ? "s" : ""} sur 3`);
    $(".score-fin span").textContent = o.score;
    $(".record-fin").textContent = record && o.score > 0 ? "Nouveau record !" : `Meilleur score : ${Math.max(ancien, o.score)}`;
    $(".record-fin").classList.toggle("nouveau", record && o.score > 0);
    // un objectif tout proche donne envie de rejouer
    let objectif = "";
    if (etoiles < 3) {
      const manque = o.seuils[etoiles - 1] - o.score;
      objectif = `Plus que ${manque} point${manque > 1 ? "s" : ""} pour ${etoiles + 1} étoiles !`;
    } else if (!record) {
      const manque = ancien - o.score + 1;
      objectif = `Plus que ${manque} point${manque > 1 ? "s" : ""} pour battre ton record !`;
    }
    $(".objectif-fin").textContent = objectif;
    $(".objectif-fin").hidden = !objectif;
    // les points de la partie vont dans la cagnotte (boutique)
    const cagnotte = window.DevineBoutique ? window.DevineBoutique.crediter(o.score) : null;
    const zoneCagnotte = $(".cagnotte-fin");
    zoneCagnotte.hidden = !cagnotte;
    zoneCagnotte.innerHTML = "";
    if (cagnotte) cagnotte.lignes.forEach(l => { const span = document.createElement("span"); span.textContent = l; zoneCagnotte.appendChild(span); });
    $$(".stats > div").forEach((d, k) => {
      const st = o.stats[k];
      d.hidden = !st;
      if (st) { $("dt", d).textContent = st[0]; $("dd", d).textContent = st[1]; }
    });
    const zoneBadges = $(".nouveaux-badges");
    zoneBadges.innerHTML = "";
    for (const id of o.badges || []) {
      const b = BADGES.find(x => x.id === id);
      if (!b) continue;
      const span = document.createElement("span");
      span.className = "pastille-badge";
      span.innerHTML = `<img src="${b.icone}" alt=""> Badge : ${b.nom}`;
      zoneBadges.appendChild(span);
    }
    actionsFin = { rejouer: o.rejouer, changer: o.changer };
    $(".bouton-changer").textContent = o.texteChanger || "Changer de mode";
    Son.jouer("fin");
    if (etoiles === 3 || record || (cagnotte && cagnotte.niveauMonte)) setTimeout(confettis, 300);
    afficher("fin");
    annoncer(`Partie terminée. ${o.score} points, ${etoiles} étoiles sur 3.`);
  }
  function debloquer(id, liste = etat.nouveauxBadges) {
    if (sauvegarde.badges[id]) return;
    sauvegarde.badges[id] = aujourdhui();
    enregistrer();
    liste.push(id);
    const b = BADGES.find(x => x.id === id);
    toast(`Badge débloqué : ${b.nom} !`);
  }
  function remplirBadges() {
    const ul = $(".liste-badges");
    ul.innerHTML = "";
    for (const b of BADGES) {
      const li = document.createElement("li");
      const obtenu = !!sauvegarde.badges[b.id];
      li.className = obtenu ? "obtenu" : "";
      li.innerHTML = `<img src="${b.icone}" alt=""><div><strong>${b.nom}</strong><span>${b.texte}${obtenu ? "" : " (à débloquer)"}</span></div>`;
      ul.appendChild(li);
    }
    const r = $(".records");
    r.innerHTML = "";
    for (const [cle, m] of Object.entries(MODES)) {
      const span = document.createElement("span");
      span.textContent = `${m.nom} : ${sauvegarde.meilleurs[cle] || 0}`;
      r.appendChild(span);
    }
  }

  /* ---------------- Crédits ---------------- */
  function remplirCredits() {
    const ul = $(".liste-credits");
    if (ul.childElementCount) return;
    const triees = PERSONNES.slice().sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    for (const p of triees) {
      const li = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = p.nom;
      li.appendChild(strong);
      if (p.photo_source) {
        li.appendChild(document.createTextNode(` — photo : ${p.auteur}, ${p.licence}${p.date_photo ? ", " + p.date_photo.slice(0, 4) : ""}. `));
        const small = document.createElement("small");
        small.textContent = `Wikimedia Commons, fichier « ${p.photo_source} »`;
        li.appendChild(small);
      } else {
        li.appendChild(document.createTextNode(" — pas de photo (avatar)"));
      }
      ul.appendChild(li);
    }
  }

  /* ---------------- Accueil et modes ---------------- */
  function afficherAccueil() {
    if (window.DevineBoutique) window.DevineBoutique.majProfil();
    afficher("accueil");
  }
  function afficherAge() {
    const fait = (sauvegarde.defis || {})[aujourdhui()];
    $(".defi-etat").textContent = fait !== undefined ? `(${fait} pts)` : "";
    $$("[data-choix-mode]").forEach(b => b.setAttribute("aria-checked", String(b.dataset.choixMode === etat.modeChoisi)));
    $(".aide-mode").textContent = AIDE_MODES[etat.modeChoisi];
    if (window.DevineBoutique) window.DevineBoutique.remplirDroles($('.rangee-droles[data-jeu="age"]'), "age");
    afficher("age");
  }
  function remplirCases() {
    const zone = $(".cases-jeux");
    for (const j of JEUX) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "case-jeu jouable";
      b.style.setProperty("--couleur", j.couleur);
      b.innerHTML = `<span class="etiquette">Jouer</span><span class="picto" aria-hidden="true">${j.picto}</span><strong></strong><small></small>`;
      $("strong", b).textContent = j.nom;
      $("small", b).textContent = j.texte;
      b.setAttribute("aria-label", `${j.nom} : ${j.texte}`);
      b.dataset.focus = "";
      b.addEventListener("click", () => {
        Son.jouer("clic");
        if (j.id === "age") afficherAge();
        else if (j.id === "plusmoins" && window.DevinePM) window.DevinePM.ouvrir();
        else if (j.id === "drapeau" && window.DevineDrapeau) window.DevineDrapeau.ouvrir();
        else if (j.id === "pays" && window.DevineForme) window.DevineForme.ouvrir();
        else if (j.id === "animal" && window.DevineAnimal) window.DevineAnimal.ouvrir();
      });
      zone.appendChild(b);
    }
    const cats = $(".cases-categories");
    for (const c of CASES_CATEGORIES) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "case-categorie";
      b.style.setProperty("--couleur", c.couleur);
      b.innerHTML = "<strong></strong><span></span>";
      $("strong", b).textContent = c.cat;
      $("span", b).textContent = c.texte;
      if (c.cat === "Tous") b.dataset.focus = "";
      b.addEventListener("click", () => { Son.jouer("clic"); lancerPartie(etat.modeChoisi, c.cat); });
      cats.appendChild(b);
    }
    $$("[data-choix-mode]").forEach(b => b.addEventListener("click", () => {
      etat.modeChoisi = b.dataset.choixMode;
      Son.jouer("clic");
      afficherAgeSansBouger();
    }));
  }
  function afficherAgeSansBouger() {
    $$("[data-choix-mode]").forEach(b => b.setAttribute("aria-checked", String(b.dataset.choixMode === etat.modeChoisi)));
    $(".aide-mode").textContent = AIDE_MODES[etat.modeChoisi];
  }

  /* ---------------- Effets : confettis et secousse ---------------- */
  const toile = $("#confettis");
  const ctx = toile.getContext("2d");
  let morceaux = [];
  let animConfettis = 0;
  function confettis() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    toile.width = innerWidth * dpr; toile.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const effet = document.body.dataset.effet || "confettis";
    const couleurs = { etoiles: ["#ffd23f", "#fff3a3", "#ffffff", "#ffb703"], coeurs: ["#ff4fa3", "#ff6b6b", "#ffb3d9", "#e11d48"],
                       pieces: ["#ffd23f", "#f5b800", "#ffe680"] }[effet] || ["#ffd23f", "#ff4fa3", "#2ee6c9", "#ffffff", "#6c3bf5"];
    for (let i = 0; i < 140; i++) {
      morceaux.push({
        x: innerWidth / 2 + (Math.random() - .5) * innerWidth * .3, y: innerHeight * .35,
        vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4,
        t: 6 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - .5) * .4,
        c: couleurs[i % couleurs.length], vie: 0, forme: effet
      });
    }
    if (!animConfettis) animConfettis = requestAnimationFrame(dessinerConfettis);
  }
  // forme d'un morceau selon l'effet choisi dans la boutique
  function dessinerMorceau(m) {
    const t = m.t * 1.4;
    if (m.forme === "etoiles") {
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const r = k % 2 ? t * .45 : t, a = Math.PI / 5 * k - Math.PI / 2;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
    } else if (m.forme === "coeurs") {
      ctx.beginPath();
      ctx.moveTo(0, t * .7);
      ctx.bezierCurveTo(-t * 1.2, -t * .1, -t * .5, -t * .9, 0, -t * .3);
      ctx.bezierCurveTo(t * .5, -t * .9, t * 1.2, -t * .1, 0, t * .7);
      ctx.fill();
    } else if (m.forme === "pieces") {
      ctx.beginPath(); ctx.ellipse(0, 0, t * .8, t * .8 * Math.abs(Math.cos(m.r)) + 1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#b8860b"; ctx.lineWidth = 1.5; ctx.stroke();
    } else {
      ctx.fillRect(-m.t / 2, -m.t / 4, m.t, m.t / 2);
    }
  }
  function dessinerConfettis() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    morceaux = morceaux.filter(m => m.y < innerHeight + 40 && m.vie < 240);
    for (const m of morceaux) {
      m.vie++; m.vy += .35; m.vx *= .99; m.x += m.vx; m.y += m.vy; m.r += m.vr;
      ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.r);
      ctx.fillStyle = m.c;
      dessinerMorceau(m);
      ctx.restore();
    }
    if (morceaux.length) animConfettis = requestAnimationFrame(dessinerConfettis);
    else { animConfettis = 0; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function secouer() {
    const app = $("#app");
    app.classList.remove("secousse"); void app.offsetWidth; app.classList.add("secousse");
    if (navigator.vibrate) { try { navigator.vibrate(120); } catch (e) { /* rien */ } }
  }

  /* ---------------- Commandes ---------------- */
  function rebond(el) { el.classList.remove("rebond"); void el.offsetWidth; el.classList.add("rebond"); }

  function brancherCommandes() {
    document.addEventListener("pointerdown", e => {
      const b = e.target.closest(".bouton, .icone-bouton, .bouton-rond, .case-jeu, .case-categorie, .grand-choix, .puce");
      if (b) rebond(b);
    });
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-action]");
      if (!b) return;
      Son.jouer("clic");
      switch (b.dataset.action) {
        case "accueil": afficherAccueil(); break;
        case "age": afficherAge(); break;
        case "celebres": afficher("categories"); break;
        case "inconnus": lancerPartie(etat.modeChoisi, "Inconnus"); break;
        case "defi": lancerPartie("defi", "Tous"); break;
        case "badges": remplirBadges(); afficher("badges"); break;
        case "credits": remplirCredits(); if (window.DevineAnimal) window.DevineAnimal.remplirCredits($(".liste-credits-animaux")); afficher("credits"); break;
        case "boutique": if (window.DevineBoutique) window.DevineBoutique.ouvrir(); break;
        case "rejouer": actionsFin.rejouer(); break;
        case "changer": actionsFin.changer(); break;
        case "reprendre": reprendre(); break;
        case "quitter": quitterPartie(); break;
      }
    });
    $$(".bouton-son").forEach(b => b.addEventListener("click", () => Son.basculer()));
    $(".bouton-pause").addEventListener("click", mettreEnPause);
    $(".bouton-valider").addEventListener("click", valider);
    $(".bouton-suivant").addEventListener("click", suivant);
    $(".curseur").addEventListener("input", e => regler(Number(e.target.value)));

    // Boutons + et − (maintenir appuyé pour aller plus vite)
    $$(".bouton-rond").forEach(b => {
      let attente = 0, repete = 0;
      const pas = Number(b.dataset.pas);
      const stop = () => { clearTimeout(attente); clearInterval(repete); };
      b.addEventListener("pointerdown", e => {
        e.preventDefault();
        regler(etat.valeur + pas); Son.jouer("clic");
        attente = setTimeout(() => { repete = setInterval(() => regler(etat.valeur + pas), 70); }, 380);
      });
      ["pointerup", "pointerleave", "pointercancel"].forEach(t => b.addEventListener(t, stop));
      b.addEventListener("click", e => { if (e.detail === 0) regler(etat.valeur + pas); }); // clavier
    });

    // Clavier
    document.addEventListener("keydown", e => {
      if (ecranCourant === "jeu") {
        if (e.key === "Escape" || e.key === "p" || e.key === "P") {
          e.preventDefault();
          etat.pause ? reprendre() : mettreEnPause();
          return;
        }
        if (etat.pause) return;
        if (etat.phase === "choix") {
          const sauts = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 };
          if (e.key in sauts) { e.preventDefault(); regler(etat.valeur + sauts[e.key] * (e.shiftKey ? 5 : 1)); return; }
          if (e.key === "Home") { e.preventDefault(); regler(1); return; }
          if (e.key === "End") { e.preventDefault(); regler(100); return; }
          if (e.key === "Enter" && !e.target.closest(".bouton-rond, .icone-bouton")) { e.preventDefault(); valider(); return; }
        } else if (etat.phase === "revelation" && e.key === "Enter") {
          e.preventDefault(); suivant(); return;
        }
      } else if (e.key === "Escape" && ecranCourant === "categories") {
        afficherAge();
      } else if (e.key === "Escape" && ["age", "badges", "credits", "boutique"].includes(ecranCourant)) {
        afficherAccueil();
      }
    });

    // Onglet caché : pause automatique
    document.addEventListener("visibilitychange", () => { if (document.hidden) mettreEnPause(); });
  }

  /* ---------------- Chargement ---------------- */
  function progression(p) {
    const barre = $(".barre");
    barre.setAttribute("aria-valuenow", String(Math.round(p)));
    $("span", barre).style.width = p + "%";
  }

  async function demarrer() {
    installerMascottes();
    majBoutonsSon();
    progression(10);
    const sdk = Poki.charger();
    Son.init();
    try {
      const donnees = await chargerDonnees();
      PERSONNES = donnees.filter(p => /^\d{4}-\d{2}-\d{2}$/.test(p.naissance) && ageSurPhoto(p).min >= 1 && ageSurPhoto(p).max <= 100);
    } catch (e) {
      $("#ecran-chargement .petit").textContent = "Impossible de charger les personnalités.";
      return;
    }
    progression(45);
    const police = document.fonts && document.fonts.load ? Promise.all([document.fonts.load("600 1em Fredoka"), document.fonts.load("700 1em Fredoka")]).catch(() => {}) : Promise.resolve();
    const premieres = Promise.all(PERSONNES.slice(0, 0).map(precharger));
    await Promise.race([Promise.all([police, premieres]), new Promise(r => setTimeout(r, 1500))]);
    progression(75);
    await sdk;
    progression(100);
    remplirCases();
    installerMascottes();
    brancherCommandes();
    Poki.chargementTermine();
    // On arrive sur l'accueil, avec toutes les cases « Devine… »
    setTimeout(afficherAccueil, 150);
  }

  // Petit accès pour les tests et la console
  window.Devine = { partiesJouees, $, $$, afficher, annoncer, toast, humeur, Son, Poki, sauvegarde, enregistrer, melanger, hachage, aujourdhui, ageLe, dateLisible,
    confettis, secouer, debloquer, afficherFin, afficherAccueil, multiplicateur, bonneReponse, sonSerie, feterSerie, majCombo: majComboCommun, ICONES, get ecranCourant() { return ecranCourant; } };
  window.DevineAge = { etat, ageLe, ageSurPhoto, pointsPourEcart, multiplicateur, fileDeQuestions, lancerPartie, valider, regler, suivant, terminer, get personnes() { return PERSONNES; } };

  demarrer();
})();
