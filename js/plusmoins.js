/* ==========================================================
   Plus ou moins — deux cartes : la deuxième est-elle au-dessus ou en dessous ?
   Thèmes : population des pays (Banque mondiale), prix (Insee), âge des stars.
   Mode classique : 10 questions par partie, une erreur ne l'arrête pas. Utilise les outils communs (window.Devine).
   ========================================================== */
(() => {
  "use strict";
  const D = window.Devine;
  if (!D) return;
  const { $, $$ } = D;
  const ECRAN = $("#ecran-pm-jeu");
  const ici = s => $(s, ECRAN);
  const A = ici(".carte-a"), B = ici(".carte-b");
  const TOTAL = 10; // nombre de questions par partie

  const EUROS = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
  const ENTIER = new Intl.NumberFormat("fr-FR");
  const UN = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
  const DEUX = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

  function habitants(n) {
    if (n >= 1e9) return `${DEUX.format(n / 1e9)} milliard${n >= 2e9 ? "s" : ""}`;
    if (n >= 1e6) return `${UN.format(n / 1e6)} million${n >= 2e6 ? "s" : ""}`;
    return ENTIER.format(n);
  }

  function kilometres(n) { return `${(n < 100 ? UN : ENTIER).format(n)} km²`; }
  function densiteTexte(d) { return (d < 10 ? UN : ENTIER).format(d); }

  /* Chaque thème dit comment charger ses cartes, comparer et afficher */
  const THEMES = {
    pays: {
      nom: "Population des pays",
      question: "A-t-il plus ou moins d'habitants ?",
      plus: "Plus", moins: "Moins",
      charger: () => chargerJson("data/pays.json", "data/pays.js", "PAYS"),
      valeur: p => p.population,
      texte: p => habitants(p.population),
      precis: p => `${ENTIER.format(p.population)} habitants (2025)`,
      detail: () => "",
      image: p => p.drapeau, drapeau: true
    },
    prix: {
      nom: "Prix",
      question: "C'est plus cher ou moins cher ?",
      plus: "Plus cher", moins: "Moins cher",
      charger: () => chargerJson("data/prix.json", "data/prix.js", "PRIX"),
      valeur: o => o.prix,
      texte: o => EUROS.format(o.prix),
      precis: () => "Prix moyen en France (Insee)",
      detail: o => o.quantite,
      image: o => o.photo
    },
    // Catégories drôles (boutique) : superficie et densité, mêmes pays et drapeaux
    superficie: {
      nom: "Superficie des pays",
      question: "Plus grand ou plus petit ?",
      plus: "Plus grand", moins: "Plus petit",
      charger: async () => (await chargerJson("data/pays.json", "data/pays.js", "PAYS")).filter(p => p.superficie > 0),
      valeur: p => p.superficie,
      texte: p => kilometres(p.superficie),
      precis: p => p.iso3 === "FRA" ? "Avec l'outre-mer (551 500 km² en métropole)" : p.iso3 === "MAR" ? "Sans le Sahara occidental" : "Superficie totale (terres et lacs)",
      detail: () => "",
      image: p => p.drapeau, drapeau: true
    },
    densite: {
      nom: "Pays les plus entassés",
      question: "Plus ou moins d'habitants au km² ?",
      plus: "Plus entassé", moins: "Moins entassé",
      charger: async () => (await chargerJson("data/pays.json", "data/pays.js", "PAYS")).filter(p => p.superficie > 0),
      valeur: p => p.population / p.superficie,
      texte: p => `${densiteTexte(p.population / p.superficie)} hab./km²`,
      precis: p => `${habitants(p.population)}${p.population >= 1e6 ? " d'habitants" : " habitants"} sur ${kilometres(p.superficie)}`,
      detail: () => "",
      image: p => p.drapeau, drapeau: true
    },
    age: {
      nom: "Âge des stars",
      question: "Plus âgé ou plus jeune ?",
      plus: "Plus âgé", moins: "Plus jeune",
      charger: async () => {
        const toutes = window.DevineAge ? window.DevineAge.personnes : [];
        return toutes.filter(p => !p.deces && p.categorie !== "Inconnus" && p.categorie !== "Personnages historiques");
      },
      // plus âgé = né plus tôt : on compare des jours depuis la naissance
      valeur: p => -Date.parse(p.naissance + "T00:00:00Z") / 864e5,
      texte: p => `${D.ageLe(p.naissance)} ans`,
      precis: p => `${p.genre === "F" ? "Née" : "Né"} le ${D.dateLisible(p.naissance)}`,
      detail: p => p.description,
      image: p => p.photo,
      nomGenre: p => p.genre
    }
  };

  const caches = {};
  function chargerJson(url, secours, variable) {
    if (caches[url]) return caches[url];
    caches[url] = fetch(url, { cache: "no-cache" })
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .catch(() => new Promise((ok, ko) => {
        const s = document.createElement("script");
        s.src = secours;
        s.onload = () => ok(window[variable] || []);
        s.onerror = ko;
        document.head.appendChild(s);
      }));
    return caches[url];
  }

  const e = { theme: "pays", cartes: [], pile: [], a: null, b: null, n: 0, bonnes: 0, score: 0, serie: 0, meilleureSerie: 0, phase: "menu", pause: false, nouveauxBadges: [], parties: 0, attente: 0 };

  /* ---------------- Écrans ---------------- */
  function ouvrir() {
    const r = D.sauvegarde.meilleurs;
    $(".pm-records").textContent = `Records : pays ${r["pm10:pays"] || 0} pts · prix ${r["pm10:prix"] || 0} pts · âge ${r["pm10:age"] || 0} pts. Sources : Banque mondiale, Insee (novembre 2026), Wikidata.`;
    if (window.DevineBoutique) window.DevineBoutique.remplirDroles($('.rangee-droles[data-jeu="pm"]'), "pm");
    D.afficher("pm");
  }

  function tirer() {
    if (!e.pile.length) e.pile = D.melanger(e.cartes.slice());
    let c = e.pile.pop();
    // évite de retomber sur la carte de gauche
    if (e.a && c === e.a && e.pile.length) c = e.pile.pop();
    return c;
  }

  async function lancer(theme) {
    const T = THEMES[theme];
    let cartes;
    try { cartes = await T.charger(); } catch (err) { D.toast("Impossible de charger les données."); return; }
    if (!cartes || cartes.length < 2) { D.toast("Pas assez de cartes pour ce thème."); return; }
    if (D.partiesJouees() > 0) await D.Poki.pub(); // une pub entre deux parties, tous jeux confondus
    e.parties++;
    clearTimeout(e.attente);
    Object.assign(e, { theme, cartes, pile: [], a: null, b: null, n: 0, bonnes: 0, score: 0, serie: 0, meilleureSerie: 0, phase: "choix", pause: false, nouveauxBadges: [] });
    e.a = tirer();
    e.b = tirer();
    ici(".hud-mode").textContent = "Plus ou moins · " + T.nom;
    ici(".texte-plus").textContent = T.plus;
    ici(".texte-moins").textContent = T.moins;
    ici(".pause-fond").hidden = true;
    majScore(false);
    majCombo();
    majProgression();
    remplir(A, e.a, true);
    remplir(B, e.b, false);
    D.afficher("pm-jeu");
    D.Poki.debutJeu();
    annoncerQuestion();
  }

  function remplir(carte, c, visible) {
    const T = THEMES[e.theme];
    carte.classList.remove("juste", "faux");
    carte.classList.toggle("drapeau-pm", !!T.drapeau);
    const img = $(".image-pm img", carte);
    img.src = T.image(c);
    img.alt = T.drapeau ? `Drapeau : ${c.nom}` : `Photo : ${c.nom}`;
    $(".nom-pm", carte).textContent = c.nom;
    $(".detail-pm", carte).textContent = T.detail(c) || "";
    const val = $(".valeur-pm", carte), precis = $(".precis-pm", carte);
    if (visible) {
      val.hidden = false; precis.hidden = false;
      val.textContent = T.texte(c);
      precis.textContent = T.precis(c);
    } else {
      val.hidden = true; precis.hidden = true;
      const q = $(".question-pm", carte), btns = $(".boutons-pm", carte);
      if (q) { q.hidden = false; q.textContent = T.question; }
      if (btns) btns.hidden = false;
    }
  }

  function annoncerQuestion() {
    const T = THEMES[e.theme];
    D.annoncer(`Question ${e.n + 1} sur ${TOTAL}. ${e.a.nom} : ${T.texte(e.a)}. ${e.b.nom} : ${T.question}`);
    setTimeout(() => { if (e.phase === "choix") ici(".bouton-plus").focus({ preventScroll: true }); }, 60);
  }

  /* ---------------- Réponse ---------------- */
  function repondre(plus) {
    if (e.phase !== "choix" || e.pause || D.ecranCourant !== "pm-jeu") return;
    e.phase = "revelation";
    const T = THEMES[e.theme];
    const va = T.valeur(e.a), vb = T.valeur(e.b);
    const juste = vb === va || (plus ? vb > va : vb < va);
    $(".question-pm", B).hidden = true;
    $(".boutons-pm", B).hidden = true;
    const val = $(".valeur-pm", B), precis = $(".precis-pm", B);
    val.hidden = false; precis.hidden = false;
    precis.textContent = T.precis(e.b);
    compter(val, e.b);
    e.n++;
    if (juste) {
      e.bonnes++;
      e.serie++;
      e.meilleureSerie = Math.max(e.meilleureSerie, e.serie);
      e.score += Math.round(100 * D.multiplicateur(e.serie));
      setTimeout(() => {
        B.classList.add("juste");
        majScore(true);
        majCombo();
        D.Son.jouer(e.serie % 5 === 0 ? "exact" : "bonne");
        if (e.serie % 5 === 0) D.confettis();
        D.annoncer(`Bien joué ! ${e.b.nom} : ${T.texte(e.b)}. ${e.score} points.`);
      }, 750);
    } else {
      if (!(window.DevineBoutique && window.DevineBoutique.bouclier(e.serie))) e.serie = 0; // bouclier de la boutique
      setTimeout(() => {
        B.classList.add("faux");
        majCombo();
        D.Son.jouer("mauvaise");
        D.secouer();
        D.annoncer(`Raté ! ${e.b.nom} : ${T.texte(e.b)}.`);
      }, 750);
    }
    clearTimeout(e.attente);
    e.attente = setTimeout(apres, juste ? 1900 : 2600);
  }

  // après la révélation : carte suivante, ou fin au bout de 10 questions
  function apres() {
    if (e.n >= TOTAL) terminer(); else suivante();
  }

  function suivante() {
    if (e.pause || e.phase !== "revelation") return;
    e.a = e.b;
    e.b = tirer();
    remplir(A, e.a, true);
    remplir(B, e.b, false);
    A.classList.remove("entre"); B.classList.remove("entre");
    void B.offsetWidth;
    A.classList.add("entre"); B.classList.add("entre");
    e.phase = "choix";
    majProgression();
    annoncerQuestion();
  }

  function compter(el, c) {
    const T = THEMES[e.theme];
    if (e.theme === "age") { el.textContent = T.texte(c); return; }
    const fin = T.valeur(c);
    const t0 = performance.now();
    const pas = t => {
      const k = Math.min(1, (t - t0) / 700);
      const x = 1 - Math.pow(1 - k, 3);
      const v = fin * x;
      el.textContent = e.theme === "prix" ? EUROS.format(v) : habitants(Math.round(v));
      if (k < 1) requestAnimationFrame(pas); else el.textContent = T.texte(c);
    };
    requestAnimationFrame(pas);
  }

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
    ici(".hud-progression").textContent = `Question ${Math.min(e.n + 1, TOTAL)}/${TOTAL}`;
  }

  /* ---------------- Pause et fin ---------------- */
  function pause() {
    if (D.ecranCourant !== "pm-jeu" || e.pause || e.phase === "fin") return;
    e.pause = true;
    clearTimeout(e.attente);
    ici(".pause-fond").hidden = false;
    D.Poki.finJeu();
    setTimeout(() => $('[data-pm-action="reprendre"]').focus(), 30);
  }
  function reprendre() {
    if (!e.pause) return;
    e.pause = false;
    ici(".pause-fond").hidden = true;
    D.Poki.debutJeu();
    if (e.phase === "revelation") {
      e.attente = setTimeout(apres, 700);
    } else ici(".bouton-plus").focus();
  }
  function quitter() {
    e.pause = false; e.phase = "menu";
    clearTimeout(e.attente);
    ici(".pause-fond").hidden = true;
    D.Poki.finJeu();
    ouvrir();
  }
  function terminer() {
    if (e.phase !== "revelation" || e.pause) return;
    e.phase = "fin";
    clearTimeout(e.attente);
    D.Poki.finJeu();
    const T = THEMES[e.theme];
    if (e.bonnes === TOTAL) D.debloquer("pm10", e.nouveauxBadges);
    D.afficherFin({
      titre: e.bonnes === TOTAL ? "Sans faute !" : e.bonnes >= 7 ? "Bravo !" : e.bonnes >= 4 ? "Pas mal !" : "Partie terminée",
      score: e.score,
      seuils: [600, 1200],
      cleRecord: "pm10:" + e.theme,
      stats: [
        ["Bonnes réponses", `${e.bonnes}/${TOTAL}`],
        ["Meilleure série", e.meilleureSerie],
        ["Thème", T.nom]
      ],
      badges: e.nouveauxBadges,
      rejouer: () => lancer(e.theme),
      changer: ouvrir,
      texteChanger: "Changer de thème"
    });
  }

  /* ---------------- Commandes ---------------- */
  $$("[data-pm-theme]").forEach(b => b.addEventListener("click", () => { D.Son.jouer("clic"); lancer(b.dataset.pmTheme); }));
  ici(".bouton-plus").addEventListener("click", () => repondre(true));
  ici(".bouton-moins").addEventListener("click", () => repondre(false));
  ici(".bouton-pause-pm").addEventListener("click", pause);
  $('[data-pm-action="reprendre"]').addEventListener("click", () => { D.Son.jouer("clic"); reprendre(); });
  $('[data-pm-action="quitter"]').addEventListener("click", () => { D.Son.jouer("clic"); quitter(); });
  document.addEventListener("keydown", ev => {
    if (D.ecranCourant === "pm" && ev.key === "Escape") { D.afficherAccueil(); return; }
    if (D.ecranCourant !== "pm-jeu") return;
    if (ev.key === "Escape" || ev.key === "p" || ev.key === "P") { ev.preventDefault(); e.pause ? reprendre() : pause(); return; }
    if (e.pause || e.phase !== "choix") return;
    if (ev.key === "ArrowUp" || ev.key === "+") { ev.preventDefault(); repondre(true); }
    else if (ev.key === "ArrowDown" || ev.key === "-") { ev.preventDefault(); repondre(false); }
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });

  window.DevinePM = { ouvrir, lancer, repondre, etat: e, THEMES, TOTAL };
})();
