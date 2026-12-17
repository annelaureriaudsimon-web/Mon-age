/* ==========================================================
   Cagnotte, niveaux et boutique.
   - Chaque partie ajoute son score à la cagnotte (points à dépenser)
     et au total gagné (qui fait monter le niveau, et ne baisse jamais).
   - La boutique vend des accessoires pour la mascotte, des fonds d'écran,
     des thèmes d'interface, des effets de victoire et des jokers
     (50/50, bouclier de série, points ×2).
   - Dans chaque jeu, une « catégorie drôle » mystère s'ouvre comme un cadeau :
     on paie sans savoir ce qu'on va gagner, puis la catégorie apparaît.
   Idées reprises des jeux du même style : power-ups de Trivia Crack,
   tenues de la mascotte de Duolingo, niveaux d'expérience de GeoGuessr.
   ========================================================== */
(() => {
  "use strict";
  const D = window.Devine;
  if (!D) return;
  const { $, $$ } = D;
  const S = D.sauvegarde;
  const NOMBRE = new Intl.NumberFormat("fr-FR");
  const fmt = n => NOMBRE.format(n);

  /* ---------------- Sauvegarde (valeurs par défaut pour les anciennes sauvegardes) ---------------- */
  S.points = Object.assign({ solde: 0, total: 0 }, S.points);
  S.boutique = Object.assign({ possede: ["fete", "aucun", "violet"], acc: "fete", fond: "violet", theme: "classique", effet: "confettis" }, S.boutique);
  S.jokers = Object.assign({ cinquante: 0, bouclier: 0, double: 0 }, S.jokers);
  const BIENVENUE = 1000; // cadeau de bienvenue, pour pouvoir essayer la boutique tout de suite
  if (!S.bienvenue) { S.points.solde += BIENVENUE; S.bienvenue = "a-afficher"; D.enregistrer(); }

  /* ---------------- Niveaux (points gagnés au total) ---------------- */
  const NIVEAUX = [
    [0, "Débutant"], [1000, "Curieux"], [2500, "Malin"], [5000, "Futé"], [8000, "Fin limier"],
    [12000, "Expert"], [17000, "As de la devinette"], [23000, "Champion"], [30000, "Légende"], [40000, "Devin suprême"]
  ];
  function niveau(total = S.points.total) {
    let i = 0;
    while (i + 1 < NIVEAUX.length && total >= NIVEAUX[i + 1][0]) i++;
    const debut = NIVEAUX[i][0], suivant = NIVEAUX[i + 1] ? NIVEAUX[i + 1][0] : null;
    return {
      n: i + 1, titre: NIVEAUX[i][1], suivant,
      progres: suivant ? (total - debut) / (suivant - debut) : 1,
      palier: i >= 9 ? "diamant" : i >= 6 ? "or" : i >= 3 ? "argent" : "bronze"
    };
  }

  /* ---------------- Articles ---------------- */
  const ICONE_JOKER = {
    cinquante: '<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="#ff4fa3" stroke="#1d0b4a" stroke-width="5"/><text x="40" y="49" text-anchor="middle" font-size="24" font-weight="700" fill="#fff">50/50</text></svg>',
    bouclier: '<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 6 L68 16 Q68 52 40 74 Q12 52 12 16 Z" fill="#3b82f6" stroke="#1d0b4a" stroke-width="5" stroke-linejoin="round"/><polygon points="40,22 45,34 58,35 48,43 51,56 40,49 29,56 32,43 22,35 35,34" fill="#ffd23f" stroke="#1d0b4a" stroke-width="3" stroke-linejoin="round"/></svg>',
    double: '<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="#ffd23f" stroke="#1d0b4a" stroke-width="5"/><text x="40" y="52" text-anchor="middle" font-size="32" font-weight="700" fill="#1d0b4a">×2</text></svg>'
  };
  const ARTICLES = {
    acc: [
      { id: "fete",          nom: "Chapeau de fête",    texte: "Le chapeau d'origine",            prix: 0 },
      { id: "aucun",         nom: "Tête nue",           texte: "Sans rien sur la tête",           prix: 0 },
      { id: "noel",          nom: "Bonnet de Noël",     texte: "Pile pour les fêtes",             prix: 1000 },
      { id: "casquette",     nom: "Casquette",          texte: "Visière sur le côté",             prix: 1500 },
      { id: "lunettes",      nom: "Lunettes de soleil", texte: "Pour les cracks",                 prix: 2000 },
      { id: "couronne",      nom: "Couronne",           texte: "Pour les rois de la devinette",   prix: 3000, niveau: 3 },
      { id: "haut-de-forme", nom: "Haut-de-forme",      texte: "Très chic",                       prix: 4000, niveau: 4 },
      { id: "viking",        nom: "Casque de viking",   texte: "Le plus rare",                    prix: 6000, niveau: 6 }
    ],
    fond: [
      { id: "violet",  nom: "Violet",            texte: "Le fond d'origine", prix: 0 },
      { id: "ocean",   nom: "Océan",             texte: "Bleu et turquoise", prix: 2000 },
      { id: "coucher", nom: "Coucher de soleil", texte: "Violet, rose et orange", prix: 2000 },
      { id: "foret",   nom: "Forêt",             texte: "Tout en vert", prix: 2500 },
      { id: "nuit",    nom: "Nuit étoilée",      texte: "Bleu nuit", prix: 5000, niveau: 5 },
      { id: "arc",     nom: "Arc-en-ciel",       texte: "Toutes les couleurs", prix: 8000, niveau: 7 }
    ],
    theme: [
      { id: "classique", nom: "Classique",    texte: "Les couleurs d'origine", prix: 0 },
      { id: "bonbon",    nom: "Bonbon",       texte: "Couleurs pastel et coins tout ronds", prix: 1500 },
      { id: "retro",     nom: "Rétro carré",  texte: "Coins carrés, ombres décalées", prix: 2000 },
      { id: "neon",      nom: "Néon",         texte: "Couleurs fluo qui brillent", prix: 4000, niveau: 4 }
    ],
    effet: [
      { id: "confettis", nom: "Confettis",       texte: "L'effet d'origine", prix: 0 },
      { id: "etoiles",   nom: "Pluie d'étoiles", texte: "Des étoiles à chaque victoire", prix: 1000 },
      { id: "coeurs",    nom: "Cœurs",           texte: "Des cœurs partout", prix: 1000 },
      { id: "pieces",    nom: "Pièces d'or",     texte: "Une pluie de pièces", prix: 2500, niveau: 3 }
    ],
    // Catégories drôles : gagnées en ouvrant la boîte mystère de chaque jeu
    cat: [
      { id: "age-flou",      jeu: "age",     nom: "Photos floues",          texte: "Photo floue et nom caché : réponds vite pour gagner jusqu'à 2 fois plus", variante: "flou",   image: "images/kylian-mbappe.webp" },
      { id: "age-envers",    jeu: "age",     nom: "Têtes à l'envers",       texte: "Photos retournées et nom caché : 1,5 fois plus de points", variante: "envers", image: "images/lionel-messi.webp" },
      { id: "pm-superficie", jeu: "pm",      nom: "Superficie des pays",    texte: "Le plus grand ou le plus petit ?", theme: "superficie", image: "images/drapeaux/ru.webp" },
      { id: "pm-densite",    jeu: "pm",      nom: "Pays les plus entassés", texte: "Combien d'habitants au km² ?", theme: "densite", image: "images/drapeaux/mc.webp" },
      { id: "dr-animaux",    jeu: "drapeau", nom: "Drapeaux d'animaux",     texte: "Aigles, lions, dragons, perroquets…", zone: "Animaux", image: "images/drapeaux/bt.webp" },
      { id: "dr-zoom",       jeu: "drapeau", nom: "Zoom mystère",           texte: "Le drapeau dézoome petit à petit", variante: "zoom", image: "images/drapeaux/br.webp" },
      { id: "dr-nb",         jeu: "drapeau", nom: "Noir et blanc",          texte: "Les drapeaux sans leurs couleurs", variante: "nb", image: "images/drapeaux/de.webp" },
      { id: "fo-tourne",     jeu: "forme",   nom: "Pays tournés",           texte: "Les pays sont couchés ou la tête en bas", variante: "tourne", image: "images/formes/it.svg" },
      { id: "fo-zoom",       jeu: "forme",   nom: "Zoom mystère",           texte: "Le pays dézoome petit à petit", variante: "zoom", image: "images/formes/fr.svg" },
      { id: "an-bizarres",   jeu: "animal",  nom: "Animaux bizarres",       texte: "Axolotl, narval, ornithorynque…", zone: "bizarres", image: "images/animaux/axolotl.webp" },
      { id: "an-cache",      jeu: "animal",  nom: "Cache-cache",            texte: "Des volets cachent la photo et s'ouvrent un à un : réponds tôt, jusqu'à +100", variante: "cache", image: "images/animaux/panda.webp" },
      { id: "an-zoom",       jeu: "animal",  nom: "Zoom mystère",           texte: "La photo dézoome petit à petit : réponds tôt, jusqu'à +100", variante: "zoom", image: "images/animaux/tigre.webp" },
      { id: "an-flou",       jeu: "animal",  nom: "Photos floues",          texte: "La photo devient nette petit à petit : réponds tôt, jusqu'à +100", variante: "flou", image: "images/animaux/koala.webp" }
    ],
    joker: [
      { id: "cinquante", nom: "50/50 (×3)", texte: "Devine le drapeau, le pays et l'animal : enlève 2 mauvaises réponses. Touche J.", prix: 500, quantite: 3 },
      { id: "bouclier",  nom: "Bouclier",   texte: "Tous les jeux : ta prochaine erreur ne casse pas ta série.", prix: 400, quantite: 1 },
      { id: "double",    nom: "Points ×2",  texte: "Ta prochaine partie rapporte le double à ta cagnotte.", prix: 600, quantite: 1 }
    ]
  };

  /* ---------------- Apparence choisie ---------------- */
  function appliquer() {
    document.body.dataset.acc = S.boutique.acc;
    document.body.dataset.fond = S.boutique.fond;
    document.body.dataset.theme = S.boutique.theme;
    document.body.dataset.effet = S.boutique.effet;
  }

  /* ---------------- Gagner et dépenser ---------------- */
  // Appelé par l'écran de fin de chaque jeu
  function crediter(score) {
    if (!(score > 0)) return null;
    const avant = niveau();
    const double = S.jokers.double > 0;
    if (double) S.jokers.double--;
    const gain = double ? score * 2 : score;
    S.points.solde += gain;
    S.points.total += gain;
    const apres = niveau();
    const niveauxGagnes = apres.n - avant.n;
    if (niveauxGagnes > 0) S.jokers.bouclier += niveauxGagnes; // cadeau : un bouclier par niveau gagné
    D.enregistrer();
    const lignes = [`+${fmt(gain)} points dans ta cagnotte${double ? " (points ×2 !)" : ""} · tu as ${fmt(S.points.solde)} points`];
    if (niveauxGagnes > 0) {
      lignes.push(`Niveau ${apres.n} : ${apres.titre} ! Cadeau : ${niveauxGagnes} bouclier${niveauxGagnes > 1 ? "s" : ""}`);
      setTimeout(() => D.toast(`Niveau ${apres.n} atteint : ${apres.titre} !`), 900);
    }
    return { lignes, niveauMonte: niveauxGagnes > 0 };
  }

  // Bouclier : appelé quand on se trompe ; protège une série d'au moins 2 bonnes réponses
  function bouclier(serie) {
    if (serie < 2 || !(S.jokers.bouclier > 0)) return false;
    S.jokers.bouclier--;
    D.enregistrer();
    D.toast(`Bouclier utilisé : ta série de ${serie} continue !`);
    return true;
  }
  function utiliserJoker(id) {
    if (!(S.jokers[id] > 0)) return false;
    S.jokers[id]--;
    D.enregistrer();
    return true;
  }

  /* ---------------- Accueil : niveau et cagnotte ---------------- */
  function majProfil() {
    const nv = niveau();
    $$(".solde-valeur").forEach(el => { el.textContent = fmt(S.points.solde); });
    const p = $(".profil-hub");
    if (!p) return;
    $(".titre-niveau", p).textContent = `Niveau ${nv.n} · ${nv.titre}`;
    $(".barre-niveau i", p).style.width = `${Math.round(nv.progres * 100)}%`;
    $(".reste-niveau", p).textContent = nv.suivant ? `${fmt(nv.suivant - S.points.total)} points avant le niveau ${nv.n + 1}` : "Niveau maximum !";
    $(".cadre-niveau", p).dataset.palier = nv.palier;
    p.setAttribute("aria-label", `Niveau ${nv.n}, ${nv.titre}. ${fmt(S.points.solde)} points dans ta cagnotte. Ouvrir la boutique.`);
    if (S.bienvenue === "a-afficher") {
      S.bienvenue = true;
      D.enregistrer();
      setTimeout(() => D.toast(`Cadeau de bienvenue : ${fmt(BIENVENUE)} points à dépenser dans la boutique !`), 700);
    }
  }

  /* ---------------- Boutique ---------------- */
  let onglet = "acc";
  function ouvrir(o) {
    if (o) onglet = o;
    remplir();
    D.afficher("boutique");
  }

  // Chaque onglet de la boutique : une ou plusieurs rubriques [type d'article, titre]
  const ONGLETS = {
    acc: [["acc", ""]],
    fond: [["fond", ""]],
    interface: [["theme", "Thème de l'interface"], ["effet", "Effet de victoire"]],
    joker: [["joker", ""]]
  };

  function etatArticle(type, a) {
    if (type === "joker") return { possede: false, porte: false };
    const possede = a.prix === 0 || S.boutique.possede.includes(a.id);
    return { possede, porte: type !== "cat" && S.boutique[type] === a.id };
  }
  function apercu(type, a) {
    if (type === "acc") return `<span class="mascotte-place apercu-acc" data-acc="${a.id}" data-humeur="neutre"></span>`;
    if (type === "fond") return `<span class="apercu-fond" data-fond="${a.id}"></span>`;
    if (type === "theme") return `<span class="apercu-theme" data-theme="${a.id}"><i></i><i></i><i></i></span>`;
    if (type === "effet") return `<span class="apercu-effet" data-effet="${a.id}"><i></i><i></i><i></i><i></i><i></i></span>`;
    if (type === "cat") return `<span class="apercu-cat"><img src="${a.image}" alt="" data-apercu="${a.variante || a.theme || a.zone}"></span>`;
    return `<span class="apercu-joker">${ICONE_JOKER[a.id]}</span>`;
  }

  function remplir() {
    const nv = niveau();
    $(".niveau-boutique").textContent = `Niveau ${nv.n} · ${nv.titre}`;
    $$("[data-onglet]").forEach(b => b.setAttribute("aria-checked", String(b.dataset.onglet === onglet)));
    majProfil();
    const zone = $(".articles");
    zone.innerHTML = "";
    for (const [type, titre] of ONGLETS[onglet]) {
      if (titre) zone.appendChild(titreRubrique(titre));
      for (const a of ARTICLES[type]) zone.appendChild(carteArticle(type, a, nv));
    }
    // les aperçus de mascotte reçoivent leur dessin
    const modele = $("#modele-mascotte");
    $$(".apercu-acc", zone).forEach(p => p.appendChild(modele.content.cloneNode(true)));
  }
  function titreRubrique(texte) {
    const h = document.createElement("h2");
    h.className = "titre-rubrique";
    h.textContent = texte;
    return h;
  }
  function carteArticle(type, a, nv) {
    const { possede, porte } = etatArticle(type, a);
    const carte = document.createElement("div");
    carte.className = "article" + (porte ? " porte" : "");
    carte.innerHTML = `<div class="apercu">${apercu(type, a)}</div><strong></strong><span class="petit description"></span><span class="petit detail"></span><button class="bouton bouton-petit" type="button"></button>`;
    $("strong", carte).textContent = a.nom;
    $(".description", carte).textContent = a.texte;
    const detail = $(".detail", carte), bouton = $("button", carte);
    const verrou = a.niveau && nv.n < a.niveau;
    const manque = a.prix - S.points.solde;
    if (type === "joker") {
      detail.textContent = `Tu en as : ${S.jokers[a.id]}`;
      bouton.textContent = `★ ${fmt(a.prix)}`;
      if (manque > 0) { bouton.setAttribute("aria-disabled", "true"); detail.textContent += ` · il te manque ${fmt(manque)} points`; }
      bouton.setAttribute("aria-label", `Acheter ${a.nom} pour ${fmt(a.prix)} points`);
    } else if (porte) {
      bouton.textContent = type === "acc" ? "Porté ✓" : "Choisi ✓";
      bouton.classList.add("bouton-blanc");
      bouton.setAttribute("aria-disabled", "true");
    } else if (possede) {
      bouton.textContent = type === "cat" ? "Jouer ▶" : type === "acc" ? "Mettre" : "Choisir";
      if (type === "cat") detail.textContent = "Débloquée ✓"; else bouton.classList.add("bouton-blanc");
    } else if (verrou) {
      bouton.textContent = `Niveau ${a.niveau} requis`;
      bouton.setAttribute("aria-disabled", "true");
      detail.textContent = `${fmt(a.prix)} points, à partir du niveau ${a.niveau}`;
    } else {
      bouton.textContent = `★ ${fmt(a.prix)}`;
      if (manque > 0) { bouton.setAttribute("aria-disabled", "true"); detail.textContent = `Il te manque ${fmt(manque)} points`; }
      bouton.setAttribute("aria-label", `Acheter ${a.nom} pour ${fmt(a.prix)} points`);
    }
    bouton.addEventListener("click", () => action(type, a, { possede, porte, verrou, manque }));
    return carte;
  }

  function action(type, a, { possede, porte, verrou, manque }) {
    if (type !== "joker" && porte) return;
    if (type === "cat" && possede) { jouerCategorie(a); return; }
    if (type !== "joker" && possede) {
      S.boutique[type] = a.id;
      D.enregistrer();
      appliquer();
      D.Son.jouer("clic");
      remplir();
      return;
    }
    if (!acheter(type, a, verrou, manque)) return;
    remplir();
  }

  // Achat commun (boutique et cases verrouillées des jeux) ; renvoie true si c'est acheté
  function acheter(type, a, verrou, manque) {
    if (verrou) { D.Son.jouer("mauvaise"); D.toast(`Atteins le niveau ${a.niveau} pour débloquer « ${a.nom} ».`); return false; }
    if (manque > 0) { D.Son.jouer("mauvaise"); D.toast(`Il te manque ${fmt(manque)} points : joue encore un peu !`); return false; }
    S.points.solde -= a.prix;
    if (type === "joker") {
      S.jokers[a.id] += a.quantite;
      D.toast(`${a.nom} : acheté !`);
    } else if (type === "cat") {
      S.boutique.possede.push(a.id);
      D.toast(`« ${a.nom} » débloquée !`);
    } else {
      S.boutique.possede.push(a.id);
      S.boutique[type] = a.id;   // on l'équipe tout de suite
      appliquer();
      D.toast(`${a.nom} : acheté et ${type === "acc" ? "porté" : "choisi"} !`);
    }
    D.enregistrer();
    majProfil();
    D.Son.jouer("exact");
    D.confettis();
    return true;
  }

  /* ---------------- Catégories drôles dans les jeux ---------------- */
  function categoriesDe(jeu) { return ARTICLES.cat.filter(a => a.jeu === jeu); }
  function nomCategorie(jeu, cle) {
    const a = ARTICLES.cat.find(x => x.jeu === jeu && (x.variante === cle || x.theme === cle || x.zone === cle));
    return a ? a.nom : "";
  }
  function jouerCategorie(a) {
    const age = window.DevineAge, pm = window.DevinePM, dr = window.DevineDrapeau;
    if (a.jeu === "age" && age) age.lancerPartie(age.etat.modeChoisi || "classique", "Tous", a.variante);
    else if (a.jeu === "pm" && pm) pm.lancer(a.theme);
    else if (a.jeu === "drapeau" && dr) dr.lancer(a.zone || "Monde", a.variante);
    else if (a.jeu === "forme" && window.DevineForme) window.DevineForme.lancer("Monde", a.variante);
    else if (a.jeu === "animal" && window.DevineAnimal) window.DevineAnimal.lancer(a.zone || "tous", a.variante);
  }
  // Prix de la boîte mystère : de plus en plus cher à chaque ouverture dans un même jeu
  const PRIX_MYSTERE = [2000, 3000, 4000, 5000];
  const SVG_CADEAU = '<svg viewBox="0 0 60 60"><rect x="8" y="26" width="44" height="29" rx="4" fill="#ff4fa3" stroke="#1d0b4a" stroke-width="4"/><rect x="4" y="17" width="52" height="12" rx="3" fill="#ff7ab8" stroke="#1d0b4a" stroke-width="4"/><rect x="26" y="17" width="8" height="38" fill="#ffd23f" stroke="#1d0b4a" stroke-width="3"/><path d="M30 17 C21 3 7 8 15 17 Z M30 17 C39 3 53 8 45 17 Z" fill="#ffd23f" stroke="#1d0b4a" stroke-width="3" stroke-linejoin="round"/><text x="30" y="49" text-anchor="middle" font-size="16" font-weight="700" fill="#1d0b4a">?</text></svg>';
  function dejaGagnees(jeu) { return categoriesDe(jeu).filter(a => S.boutique.possede.includes(a.id)); }
  function prixMystere(jeu) { return PRIX_MYSTERE[Math.min(dejaGagnees(jeu).length, PRIX_MYSTERE.length - 1)]; }

  // Ajoute dans un jeu : les catégories drôles déjà gagnées, puis la case mystère (s'il en reste)
  function remplirDroles(conteneur, jeu) {
    if (!conteneur) return;
    $$(".case-drole", conteneur).forEach(b => b.remove());
    for (const a of dejaGagnees(jeu)) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "case-categorie case-drole";
      b.innerHTML = `<span class="mini-drole"><img src="${a.image}" alt="" data-apercu="${a.variante || a.theme || a.zone}"></span><strong></strong><span class="texte-drole"></span><span class="etiquette-drole">Catégorie drôle</span>`;
      $("strong", b).textContent = a.nom;
      $(".texte-drole", b).textContent = a.texte;
      b.setAttribute("aria-label", `Catégorie drôle : ${a.nom}. ${a.texte}. Jouer`);
      b.addEventListener("click", () => { D.Son.jouer("clic"); jouerCategorie(a); });
      conteneur.appendChild(b);
    }
    if (dejaGagnees(jeu).length >= categoriesDe(jeu).length) return; // tout est déjà gagné
    const prix = prixMystere(jeu);
    const m = document.createElement("button");
    m.type = "button";
    m.className = "case-categorie case-drole case-mystere";
    m.innerHTML = `<span class="mini-cadeau" aria-hidden="true">${SVG_CADEAU}</span><strong>Catégorie drôle</strong><s class="nom-cache" aria-hidden="true">??????? ??????</s><span class="etiquette-drole">★ ${fmt(prix)} points</span>`;
    m.setAttribute("aria-label", `Catégorie drôle mystère : on ne sait pas encore ce que c'est. Coûte ${fmt(prix)} points.`);
    m.addEventListener("click", () => { D.Son.jouer("clic"); preparerOuverture(jeu, conteneur); });
    conteneur.appendChild(m);
  }

  /* ---------------- Ouverture de la boîte mystère ---------------- */
  const scene = $(".ouverture");
  let ouverture = null;
  function preparerOuverture(jeu, conteneur) {
    const prix = prixMystere(jeu);
    const manque = prix - S.points.solde;
    ouverture = { jeu, conteneur, prix, gagne: null };
    scene.dataset.etape = "attente";
    $(".revelation-cadeau", scene).hidden = true;
    $(".titre-cadeau", scene).textContent = "Catégorie drôle mystère";
    $(".message-cadeau", scene).textContent = manque > 0
      ? `Il faut ${fmt(prix)} points pour l'ouvrir : il t'en manque ${fmt(manque)}. Joue encore un peu !`
      : `Qu'est-ce qui se cache dedans ? Tu as ${fmt(S.points.solde)} points.`;
    const ouvrir = $(".bouton-ouvrir", scene);
    ouvrir.hidden = manque > 0;
    ouvrir.textContent = `Ouvrir · ★ ${fmt(prix)}`;
    $(".bouton-jouer-cadeau", scene).hidden = true;
    $(".bouton-fermer-cadeau", scene).textContent = manque > 0 ? "D'accord" : "Plus tard";
    scene.hidden = false;
    setTimeout(() => (manque > 0 ? $(".bouton-fermer-cadeau", scene) : ouvrir).focus(), 30);
  }
  function ouvrirCadeau() {
    if (!ouverture || ouverture.gagne || scene.dataset.etape !== "attente") return;
    const restantes = categoriesDe(ouverture.jeu).filter(a => !S.boutique.possede.includes(a.id));
    if (!restantes.length || S.points.solde < ouverture.prix) return;
    // on paie et on tire au sort une catégorie pas encore gagnée
    const a = restantes[Math.floor(Math.random() * restantes.length)];
    S.points.solde -= ouverture.prix;
    S.boutique.possede.push(a.id);
    D.enregistrer();
    majProfil();
    ouverture.gagne = a;
    $(".bouton-ouvrir", scene).hidden = true;
    $(".bouton-fermer-cadeau", scene).hidden = true;
    $(".message-cadeau", scene).textContent = "…";
    const lent = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scene.dataset.etape = "secoue";
    D.Son.jouer("clic");
    setTimeout(() => {
      scene.dataset.etape = "ouvert";
      D.Son.jouer("exact");
      D.confettis();
      const img = $(".revelation-cadeau img", scene);
      img.src = a.image;
      img.dataset.apercu = a.variante || a.theme || a.zone;
      $(".nom-cadeau", scene).textContent = a.nom;
      $(".texte-cadeau", scene).textContent = a.texte;
      $(".titre-cadeau", scene).textContent = "Nouvelle catégorie drôle !";
      $(".revelation-cadeau", scene).hidden = false;
      $(".message-cadeau", scene).textContent = "Elle est maintenant dans le jeu.";
      D.annoncer(`Nouvelle catégorie drôle : ${a.nom}. ${a.texte}.`);
      const jouer = $(".bouton-jouer-cadeau", scene);
      jouer.hidden = false;
      const fermer = $(".bouton-fermer-cadeau", scene);
      fermer.hidden = false;
      fermer.textContent = "Plus tard";
      jouer.focus();
    }, lent ? 1300 : 200);
  }
  function fermerOuverture(lancer) {
    if (!ouverture || scene.dataset.etape === "secoue") return;
    const { jeu, conteneur, gagne } = ouverture;
    scene.hidden = true;
    ouverture = null;
    remplirDroles(conteneur, jeu);
    if (lancer && gagne) jouerCategorie(gagne);
  }
  $(".bouton-ouvrir", scene).addEventListener("click", ouvrirCadeau);
  $(".cadeau", scene).addEventListener("click", ouvrirCadeau);
  $(".bouton-jouer-cadeau", scene).addEventListener("click", () => { D.Son.jouer("clic"); fermerOuverture(true); });
  $(".bouton-fermer-cadeau", scene).addEventListener("click", () => { D.Son.jouer("clic"); fermerOuverture(false); });
  document.addEventListener("keydown", ev => { if (!scene.hidden && ev.key === "Escape") { ev.stopImmediatePropagation(); fermerOuverture(false); } }, true);

  /* ---------------- Effets visuels des catégories drôles ---------------- */
  // flou, envers, zoom, nb : posés sur l'image d'une question, enlevés quand on révèle la réponse
  function poserVariante(img, v) {
    img.removeAttribute("data-revele");
    img.removeAttribute("data-variante");
    if (!v) return;
    void img.offsetWidth; // relance l'animation à chaque question
    img.style.setProperty("--zx", `${30 + Math.random() * 40}%`);
    img.style.setProperty("--zy", `${30 + Math.random() * 40}%`);
    img.style.setProperty("--rot", `${[90, 180, 270][Math.floor(Math.random() * 3)]}deg`); // pour « Pays tournés »
    img.dataset.variante = v;
  }
  function revelerVariante(img) { if (img.dataset.variante) img.dataset.revele = "1"; }

  /* ---------------- Le défi des catégories drôles (Devine l'âge) ----------------
     Sans contrainte, le nom écrit sous la photo donne la réponse et le flou ne sert à rien. Alors :
     - le nom est caché (« ??? ») ; avec le flou et le zoom, il apparaît quand l'image devient nette ;
     - plus on répond tôt, plus ça rapporte : ×2 tant que c'est très flou, ×1,5 ensuite, ×1 une fois net ;
       les têtes à l'envers rapportent ×1,5 (le nom reste caché jusqu'à la réponse). */
  const DUREE_EFFET = 9000; // durée du flou et du zoom, comme dans style.css
  let defi = null;
  // autres : d'autres indices à cacher avec le nom, [{ el, cache, vrai }] (quantité trop parlante, description…)
  function demarrerDefi({ variante, carte, nomEl, nom, autres = [] }) {
    arreterDefi();
    nomEl.classList.remove("nom-mystere");
    if (!["flou", "zoom", "envers"].includes(variante)) return false;
    const debut = performance.now();
    nomEl.textContent = "???";
    nomEl.classList.add("nom-mystere");
    for (const a of autres) a.el.textContent = a.cache;
    let pastille = carte.querySelector(".bonus-drole");
    if (!pastille) {
      pastille = document.createElement("span");
      pastille.className = "bonus-drole";
      pastille.setAttribute("aria-hidden", "true");
      carte.appendChild(pastille);
    }
    const facteur = () => {
      if (variante === "envers") return 1.5;
      const t = performance.now() - debut;
      return t < DUREE_EFFET / 3 ? 2 : t < DUREE_EFFET * 2 / 3 ? 1.5 : 1;
    };
    const montrerNom = () => {
      if (!nomEl.classList.contains("nom-mystere")) return;
      nomEl.textContent = nom;
      nomEl.classList.remove("nom-mystere");
      for (const a of autres) a.el.textContent = a.vrai;
    };
    const maj = () => {
      const f = facteur();
      pastille.hidden = f <= 1;
      pastille.textContent = `Bonus ×${String(f).replace(".", ",")}`;
      pastille.dataset.niveau = f >= 2 ? "fort" : "moyen";
      if (variante !== "envers" && performance.now() - debut >= DUREE_EFFET) montrerNom();
    };
    defi = { facteur, montrerNom, pastille, minuterie: setInterval(maj, 200) };
    maj();
    return true;
  }
  // À la réponse : on fige le bonus, on montre le nom et on enlève la pastille
  function finirDefi() {
    if (!defi) return 1;
    const f = defi.facteur();
    clearInterval(defi.minuterie);
    defi.montrerNom();
    defi.pastille.hidden = true;
    defi = null;
    return f;
  }
  function arreterDefi() {
    if (!defi) return;
    clearInterval(defi.minuterie);
    defi.pastille.hidden = true;
    defi = null;
  }

  $$("[data-onglet]").forEach(b => b.addEventListener("click", () => { D.Son.jouer("clic"); onglet = b.dataset.onglet; remplir(); }));

  appliquer();
  window.DevineBoutique = { ouvrir, crediter, bouclier, utiliserJoker, majProfil, niveau, appliquer, remplirDroles, prixMystere,
    ouvrirCadeau, jouerCategorie, nomCategorie, poserVariante, revelerVariante, demarrerDefi, finirDefi, arreterDefi, ARTICLES, NIVEAUX };
})();
