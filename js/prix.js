/* ==========================================================
   Devine le prix — on voit un objet (ou un service) et on tape son prix.
   Prix moyens en France relevés par l'Insee (data/prix.json).
   Utilise les outils communs exposés par js/game.js (window.Devine).
   ========================================================== */
(() => {
  "use strict";
  const D = window.Devine;
  if (!D) return;
  const { $, $$ } = D;

  const ECRAN = $("#ecran-prix-jeu");
  const ici = s => $(s, ECRAN);
  const MODES = {
    classique: { nom: "Classique", nb: 10, etoiles: [400, 700] },
    chrono:    { nom: "Contre-la-montre", duree: 60, etoiles: [500, 900] },
    survie:    { nom: "Survie", coeurs: 3, etoiles: [600, 1200] }
  };
  const EUROS = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
  const MOIS = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

  /* Barème : écart en pourcentage du vrai prix -> points */
  function pointsPourEcart(r) {
    if (r <= 0.02) return 100;
    if (r <= 0.05) return 80;
    if (r <= 0.10) return 60;
    if (r <= 0.20) return 40;
    if (r <= 0.35) return 25;
    if (r <= 0.50) return 10;
    return 0;
  }
  function messagePourEcart(r, tropCher) {
    if (r <= 0.02) return "Le juste prix !";
    if (r <= 0.10) return "Tout proche !";
    if (r <= 0.35) return tropCher ? "Un peu trop cher" : "Un peu trop bas";
    return tropCher ? "Beaucoup trop cher !" : "Bien trop bas !";
  }

  let OBJETS = [];
  let chargement = null;
  function charger() {
    if (chargement) return chargement;
    chargement = fetch("data/prix.json", { cache: "no-cache" })
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .catch(() => new Promise((ok, ko) => {
        const s = document.createElement("script");
        s.src = "data/prix.js";
        s.onload = () => ok(window.PRIX || []);
        s.onerror = ko;
        document.head.appendChild(s);
      }))
      .then(d => { OBJETS = d.filter(o => o.prix > 0); remplirCredits(); return OBJETS; });
    return chargement;
  }

  const e = {
    mode: "classique", file: [], index: 0, objet: null, saisie: "",
    score: 0, serie: 0, meilleureSerie: 0, justes: 0, ecarts: [], coeurs: 3, temps: 60,
    minuterie: 0, debut: 0, phase: "menu", pause: false, nouveauxBadges: [], parties: 0, suivantAuto: 0
  };

  /* ---------------- Écrans ---------------- */
  function ouvrir() {
    charger().catch(() => D.toast("Impossible de charger les prix."));
    if (window.DevineBoutique) window.DevineBoutique.remplirDroles($('.rangee-droles[data-jeu="prix"]'), "prix");
    D.afficher("prix");
  }

  async function lancer(mode, variante = null) {
    await charger();
    if (D.partiesJouees() > 0) await D.Poki.pub(); // une pub entre deux parties, tous jeux confondus
    e.parties++;
    Object.assign(e, {
      mode, file: D.melanger(OBJETS.slice()), index: 0, saisie: "",
      score: 0, serie: 0, meilleureSerie: 0, justes: 0, ecarts: [], coeurs: MODES.survie.coeurs, temps: MODES.chrono.duree,
      phase: "choix", pause: false, nouveauxBadges: [],
      variante   // catégorie drôle de la boutique (flou, zoom)
    });
    if (mode === "classique") e.file = e.file.slice(0, MODES.classique.nb);
    ici(".hud-mode").textContent = "Devine le prix · " + ((variante && window.DevineBoutique && window.DevineBoutique.nomCategorie("prix", variante)) || MODES[mode].nom);
    ici(".combo").hidden = true;
    ici(".pause-fond").hidden = true;
    majScore(false);
    D.afficher("prix-jeu");
    D.Poki.debutJeu();
    if (mode === "chrono") demarrerMinuterie();
    poser();
  }

  function finie() {
    if (e.mode === "chrono") return e.temps <= 0;
    if (e.mode === "survie") return e.coeurs <= 0 || e.index >= e.file.length;
    return e.index >= e.file.length;
  }

  // Pendant le défi des catégories drôles, ces quantités donneraient la réponse : on montre une version neutre
  const QUANTITE_NEUTRE = {
    baguette: "1 kg", tulipe: "à l'unité", cyclamen: "à l'unité", fioul: "1 000 litres", eau: "pour une année",
    garagiste: "une heure de travail", coiffeur: "une prestation", cola: "à l'unité"
  };

  function poser() {
    if (finie()) return terminer();
    if (e.mode === "chrono" && e.index >= e.file.length) e.file = e.file.concat(D.melanger(OBJETS.slice()));
    const o = e.file[e.index];
    e.objet = o;
    e.phase = "choix";
    const carte = ici(".carte");
    const img = ici(".photo");
    carte.classList.add("retournee");
    ici(".panneau-revelation").hidden = true;
    ici(".panneau-choix").hidden = false;
    setTimeout(() => {
      ici(".nom").textContent = o.nom;
      ici(".quantite").textContent = o.quantite;
      // catégorie drôle : nom caché et bonus pour les rapides
      const autres = QUANTITE_NEUTRE[o.id] ? [{ el: ici(".quantite"), cache: QUANTITE_NEUTRE[o.id], vrai: o.quantite }] : [];
      const cache = window.DevineBoutique && window.DevineBoutique.demarrerDefi({ variante: e.variante, carte: ici(".carte"), nomEl: ici(".nom"), nom: o.nom, autres });
      img.alt = cache ? `Photo d'un objet mystère (${QUANTITE_NEUTRE[o.id] || o.quantite})` : `Photo : ${o.nom.toLowerCase()} (${o.quantite})`;
      img.onload = () => carte.classList.remove("retournee");
      img.onerror = () => carte.classList.remove("retournee");
      if (window.DevineBoutique) window.DevineBoutique.poserVariante(img, e.variante);
      img.src = o.photo;
      if (img.complete && img.naturalWidth) carte.classList.remove("retournee");
      const suivant = e.file[e.index + 1];
      if (suivant) { const p = new Image(); p.src = suivant.photo; }
    }, 220);
    e.saisie = "";
    afficherSaisie();
    majProgression();
    e.debut = performance.now();
    D.annoncer(e.variante ? `Objet mystère, ${QUANTITE_NEUTRE[o.id] || o.quantite}. Combien ça coûte ? Plus tu réponds vite, plus ça rapporte.` : `${o.nom}, ${o.quantite}. Combien ça coûte ?`);
  }

  /* ---------------- Saisie du prix ---------------- */
  function afficherSaisie() {
    const out = ici(".valeur-prix");
    out.classList.toggle("vide", !e.saisie);
    $("span", out).textContent = e.saisie || "0";
  }
  function touche(t) {
    if (e.phase !== "choix" || e.pause) return;
    let s = e.saisie;
    if (t === "effacer") s = s.slice(0, -1);
    else if (t === ",") { if (!s.includes(",")) s = (s || "0") + ","; }
    else if (/^\d$/.test(t)) {
      const [entier, decimales] = s.split(",");
      if (decimales !== undefined) { if (decimales.length < 2) s += t; }
      else if (entier === "0") s = t;
      else if (entier.length < 5) s += t;
    }
    if (s !== e.saisie) { e.saisie = s; D.Son.jouer("clic"); afficherSaisie(); }
  }
  const valeurSaisie = () => parseFloat((e.saisie || "0").replace(",", ".")) || 0;

  /* ---------------- Réponse ---------------- */
  function valider() {
    if (e.phase !== "choix" || e.pause || D.ecranCourant !== "prix-jeu") return;
    const v = valeurSaisie();
    if (v <= 0) { D.toast("Tape un prix d'abord !"); return; }
    e.phase = "revelation";
    if (window.DevineBoutique) window.DevineBoutique.revelerVariante(ici(".photo"));
    const facteurDrole = window.DevineBoutique ? window.DevineBoutique.finirDefi() : 1; // bonus de la catégorie drôle
    const o = e.objet;
    const r = Math.abs(v - o.prix) / o.prix;
    const base = pointsPourEcart(r);
    const bon = r <= 0.10;
    e.serie = bon ? e.serie + 1 : (window.DevineBoutique && window.DevineBoutique.bouclier(e.serie) ? e.serie : 0); // bouclier de la boutique
    e.meilleureSerie = Math.max(e.meilleureSerie, e.serie);
    const mult = bon ? D.multiplicateur(e.serie) : 1;
    let bonus = 0;
    if (e.mode === "chrono" && base > 0) {
      const s = (performance.now() - e.debut) / 1000;
      bonus = Math.round(base * 0.5 * Math.max(0, 1 - s / 10));
    }
    const gain = Math.round((Math.round(base * mult) + bonus) * facteurDrole);
    e.score += gain;
    e.ecarts.push(r);
    if (r <= 0.02) { e.justes++; D.debloquer("justeprix", e.nouveauxBadges); }
    if (e.mode === "survie" && r > 0.35) e.coeurs--;
    e.index++;

    ici(".panneau-choix").hidden = true;
    ici(".panneau-revelation").hidden = false;
    const msg = ici(".message");
    msg.textContent = messagePourEcart(r, v > o.prix);
    msg.classList.toggle("exact", r <= 0.02);
    const [a, m] = o.periode.split("-").map(Number);
    ici(".source").textContent = `Prix moyen en France · Insee, ${MOIS.format(new Date(Date.UTC(a, m - 1, 15)))}`;
    const pct = Math.round(r * 100);
    ici(".ton-choix").textContent = `Tu as dit ${EUROS.format(v)} · ${pct === 0 ? "pile le bon prix" : pct + " % d'écart"}`;
    let texteGain = gain > 0 ? `+${gain} points` : "0 point";
    if (mult > 1) texteGain += ` (série ×${String(mult).replace(".", ",")})`;
    if (bonus > 0) texteGain += ` · dont ${bonus} de rapidité`;
    if (facteurDrole > 1 && gain > 0) texteGain += ` · bonus ×${String(facteurDrole).replace(".", ",")}`;
    if (e.mode === "survie" && r > 0.35) texteGain += " · −1 cœur";
    ici(".gain").textContent = texteGain;
    D.humeur(ici(".panneau-revelation .mascotte-place"), r <= 0.10 ? "contente" : r <= 0.35 ? "surprise" : "triste");
    compter(v, o.prix);
    majScore(gain > 0);
    majProgression();
    majCombo();
    if (r <= 0.02) { D.Son.jouer("exact"); D.confettis(); }
    else if (r <= 0.10) D.Son.jouer("bonne");
    else if (r <= 0.35) D.Son.jouer("clic");
    else D.Son.jouer("mauvaise");
    if (r > 1) D.secouer();
    D.annoncer(`${messagePourEcart(r, v > o.prix)} Le prix moyen est de ${EUROS.format(o.prix)}. ${texteGain}.`);

    const b = ici(".bouton-suivant-prix");
    b.textContent = finie() ? "Voir le résultat" : "Suivant →";
    if (e.mode === "chrono") {
      b.hidden = true;
      clearTimeout(e.suivantAuto);
      e.suivantAuto = setTimeout(suivant, 1600);
    } else {
      b.hidden = false;
      setTimeout(() => b.focus({ preventScroll: true }), 50);
    }
  }

  function suivant() {
    if (e.phase !== "revelation" || e.pause) return;
    clearTimeout(e.suivantAuto);
    D.Son.jouer("clic");
    poser();
  }

  function compter(depart, arrivee) {
    const el = ici(".compteur-prix span");
    const t0 = performance.now();
    const pas = t => {
      const k = Math.min(1, (t - t0) / 900);
      const x = 1 - Math.pow(1 - k, 3);
      el.textContent = EUROS.format(depart + (arrivee - depart) * x);
      if (k < 1 && e.phase === "revelation") requestAnimationFrame(pas);
      else el.textContent = EUROS.format(arrivee);
    };
    el.textContent = EUROS.format(depart);
    requestAnimationFrame(pas);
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
  function majProgression() {
    const el = ici(".hud-progression");
    el.classList.remove("urgent");
    if (e.mode === "chrono") {
      const s = Math.ceil(e.temps);
      el.textContent = `0:${String(s).padStart(2, "0")}`;
      el.classList.toggle("urgent", s <= 10);
    } else if (e.mode === "survie") {
      el.innerHTML = "";
      for (let i = 0; i < MODES.survie.coeurs; i++) {
        const img = document.createElement("img");
        img.src = D.ICONES.coeur; img.alt = "";
        if (i >= e.coeurs) img.className = "perdu";
        el.appendChild(img);
      }
      el.setAttribute("aria-label", `${e.coeurs} cœur${e.coeurs > 1 ? "s" : ""} restant${e.coeurs > 1 ? "s" : ""}`);
    } else {
      const n = Math.min(e.index + (e.phase === "choix" ? 1 : 0), e.file.length);
      el.textContent = `${n} / ${e.file.length}`;
    }
  }
  function demarrerMinuterie() {
    clearInterval(e.minuterie);
    let avant = performance.now();
    e.minuterie = setInterval(() => {
      const maintenant = performance.now();
      if (e.phase === "choix" && !e.pause) {
        e.temps = Math.max(0, e.temps - (maintenant - avant) / 1000);
        majProgression();
        if (e.temps <= 0) terminer();
      }
      avant = maintenant;
    }, 100);
  }

  /* ---------------- Pause et fin ---------------- */
  function pause() {
    if (D.ecranCourant !== "prix-jeu" || e.pause || e.phase === "fin") return;
    e.pause = true;
    clearTimeout(e.suivantAuto);
    ici(".pause-fond").hidden = false;
    D.Poki.finJeu();
    setTimeout(() => $('[data-prix-action="reprendre"]').focus(), 30);
  }
  function reprendre() {
    if (!e.pause) return;
    e.pause = false;
    ici(".pause-fond").hidden = true;
    D.Poki.debutJeu();
    if (e.phase === "revelation") {
      if (e.mode === "chrono") e.suivantAuto = setTimeout(suivant, 800); else ici(".bouton-suivant-prix").focus();
    }
  }
  function quitter() {
    if (window.DevineBoutique) window.DevineBoutique.arreterDefi();
    e.pause = false;
    e.phase = "menu";
    clearInterval(e.minuterie);
    clearTimeout(e.suivantAuto);
    ici(".pause-fond").hidden = true;
    D.Poki.finJeu();
    D.afficher("prix");
  }
  function terminer() {
    if (e.phase === "fin") return;
    e.phase = "fin";
    clearInterval(e.minuterie);
    clearTimeout(e.suivantAuto);
    D.Poki.finJeu();
    const moyenne = e.ecarts.length ? e.ecarts.reduce((a, b) => a + b, 0) / e.ecarts.length : 0;
    D.afficherFin({
      titre: e.mode === "survie" && e.coeurs <= 0 ? "Plus de cœurs !" : e.mode === "chrono" ? "Temps écoulé !" : "Partie terminée !",
      score: e.score,
      seuils: MODES[e.mode].etoiles,
      cleRecord: "prix:" + e.mode + (e.variante ? ":" + e.variante : ""),
      stats: [
        ["Justes prix", e.justes],
        ["Écart moyen", e.ecarts.length ? `${Math.round(moyenne * 100)} %` : "–"],
        ["Meilleure série", e.meilleureSerie]
      ],
      badges: e.nouveauxBadges,
      rejouer: () => lancer(e.mode, e.variante),
      changer: () => D.afficher("prix"),
      texteChanger: "Changer de mode"
    });
  }

  /* ---------------- Crédits ---------------- */
  function remplirCredits() {
    const ul = $(".liste-credits-prix");
    if (!ul || ul.childElementCount) return;
    for (const o of OBJETS.slice().sort((a, b) => a.nom.localeCompare(b.nom, "fr"))) {
      const li = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = `${o.nom} (${o.quantite})`;
      li.appendChild(strong);
      li.appendChild(document.createTextNode(` — ${EUROS.format(o.prix)}, série Insee ${o.serie_insee}. Photo : ${o.auteur}, ${o.licence}. `));
      const small = document.createElement("small");
      small.textContent = `Wikimedia Commons, fichier « ${o.photo_source} »`;
      li.appendChild(small);
      ul.appendChild(li);
    }
  }

  /* ---------------- Commandes ---------------- */
  $$("[data-prix-mode]").forEach(b => b.addEventListener("click", () => { D.Son.jouer("clic"); lancer(b.dataset.prixMode); }));
  ici(".clavier").addEventListener("click", ev => { const b = ev.target.closest("[data-touche]"); if (b) touche(b.dataset.touche); });
  ici(".bouton-valider-prix").addEventListener("click", valider);
  ici(".bouton-suivant-prix").addEventListener("click", suivant);
  ici(".bouton-pause-prix").addEventListener("click", pause);
  $('[data-prix-action="reprendre"]').addEventListener("click", () => { D.Son.jouer("clic"); reprendre(); });
  $('[data-prix-action="quitter"]').addEventListener("click", () => { D.Son.jouer("clic"); quitter(); });
  document.addEventListener("keydown", ev => {
    if (D.ecranCourant === "prix" && ev.key === "Escape") { D.afficherAccueil(); return; }
    if (D.ecranCourant !== "prix-jeu") return;
    if (ev.key === "Escape" || ev.key === "p" || ev.key === "P") { ev.preventDefault(); e.pause ? reprendre() : pause(); return; }
    if (e.pause) return;
    if (e.phase === "choix") {
      if (/^\d$/.test(ev.key)) { ev.preventDefault(); touche(ev.key); }
      else if (ev.key === "," || ev.key === ".") { ev.preventDefault(); touche(","); }
      else if (ev.key === "Backspace" || ev.key === "Delete") { ev.preventDefault(); touche("effacer"); }
      else if (ev.key === "Enter" && !ev.target.closest(".icone-bouton")) { ev.preventDefault(); valider(); }
    } else if (e.phase === "revelation" && ev.key === "Enter") { ev.preventDefault(); suivant(); }
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });

  window.DevinePrix = { ouvrir, lancer, valider, touche, suivant, terminer, etat: e, pointsPourEcart, get objets() { return OBJETS; } };
})();
