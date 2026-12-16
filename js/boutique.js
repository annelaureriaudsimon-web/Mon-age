/* ==========================================================
   Cagnotte, niveaux et boutique.
   - Chaque partie ajoute son score à la cagnotte (points à dépenser)
     et au total gagné (qui fait monter le niveau, et ne baisse jamais).
   - La boutique vend des accessoires pour la mascotte, des fonds d'écran
     et des jokers (50/50, bouclier de série, points ×2).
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
  S.boutique = Object.assign({ possede: ["fete", "aucun", "violet"], acc: "fete", fond: "violet" }, S.boutique);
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
    joker: [
      { id: "cinquante", nom: "50/50 (×3)", texte: "Devine le drapeau : enlève 2 mauvaises réponses. Touche J.", prix: 500, quantite: 3 },
      { id: "bouclier",  nom: "Bouclier",   texte: "Tous les jeux : ta prochaine erreur ne casse pas ta série.", prix: 400, quantite: 1 },
      { id: "double",    nom: "Points ×2",  texte: "Ta prochaine partie rapporte le double à ta cagnotte.", prix: 600, quantite: 1 }
    ]
  };

  /* ---------------- Apparence choisie ---------------- */
  function appliquer() {
    document.body.dataset.acc = S.boutique.acc;
    document.body.dataset.fond = S.boutique.fond;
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

  function etatArticle(type, a) {
    if (type === "joker") return { possede: false, porte: false };
    const possede = a.prix === 0 || S.boutique.possede.includes(a.id);
    return { possede, porte: S.boutique[type] === a.id };
  }

  function remplir() {
    const nv = niveau();
    $(".niveau-boutique").textContent = `Niveau ${nv.n} · ${nv.titre}`;
    $$("[data-onglet]").forEach(b => b.setAttribute("aria-checked", String(b.dataset.onglet === onglet)));
    majProfil();
    const zone = $(".articles");
    zone.innerHTML = "";
    for (const a of ARTICLES[onglet]) {
      const { possede, porte } = etatArticle(onglet, a);
      const carte = document.createElement("div");
      carte.className = "article" + (porte ? " porte" : "");
      let apercu;
      if (onglet === "acc") apercu = `<span class="mascotte-place apercu-acc" data-acc="${a.id}" data-humeur="neutre"></span>`;
      else if (onglet === "fond") apercu = `<span class="apercu-fond" data-fond="${a.id}"></span>`;
      else apercu = `<span class="apercu-joker">${ICONE_JOKER[a.id]}</span>`;
      carte.innerHTML = `<div class="apercu">${apercu}</div><strong></strong><span class="petit description"></span><span class="petit detail"></span><button class="bouton bouton-petit" type="button"></button>`;
      $("strong", carte).textContent = a.nom;
      $(".description", carte).textContent = a.texte;
      const detail = $(".detail", carte), bouton = $("button", carte);
      const verrou = a.niveau && nv.n < a.niveau;
      const manque = a.prix - S.points.solde;
      if (onglet === "joker") {
        detail.textContent = `Tu en as : ${S.jokers[a.id]}`;
        bouton.textContent = `★ ${fmt(a.prix)}`;
        if (manque > 0) { bouton.setAttribute("aria-disabled", "true"); detail.textContent += ` · il te manque ${fmt(manque)} points`; }
        bouton.setAttribute("aria-label", `Acheter ${a.nom} pour ${fmt(a.prix)} points`);
      } else if (porte) {
        bouton.textContent = onglet === "acc" ? "Porté ✓" : "Choisi ✓";
        bouton.classList.add("bouton-blanc");
        bouton.setAttribute("aria-disabled", "true");
      } else if (possede) {
        bouton.textContent = onglet === "acc" ? "Mettre" : "Choisir";
        bouton.classList.add("bouton-blanc");
      } else if (verrou) {
        bouton.textContent = `Niveau ${a.niveau} requis`;
        bouton.setAttribute("aria-disabled", "true");
        detail.textContent = `${fmt(a.prix)} points, à partir du niveau ${a.niveau}`;
      } else {
        bouton.textContent = `★ ${fmt(a.prix)}`;
        if (manque > 0) { bouton.setAttribute("aria-disabled", "true"); detail.textContent = `Il te manque ${fmt(manque)} points`; }
        bouton.setAttribute("aria-label", `Acheter ${a.nom} pour ${fmt(a.prix)} points`);
      }
      bouton.addEventListener("click", () => action(a, { possede, porte, verrou, manque }));
      zone.appendChild(carte);
    }
    // les aperçus de mascotte reçoivent leur dessin
    const modele = $("#modele-mascotte");
    $$(".apercu-acc", zone).forEach(p => p.appendChild(modele.content.cloneNode(true)));
  }

  function action(a, { possede, porte, verrou, manque }) {
    if (onglet !== "joker" && porte) return;
    if (onglet !== "joker" && possede) {
      S.boutique[onglet] = a.id;
      D.enregistrer();
      appliquer();
      D.Son.jouer("clic");
      remplir();
      return;
    }
    if (verrou) { D.Son.jouer("mauvaise"); D.toast(`Atteins le niveau ${a.niveau} pour débloquer cet article.`); return; }
    if (manque > 0) { D.Son.jouer("mauvaise"); D.toast(`Il te manque ${fmt(manque)} points : joue encore un peu !`); return; }
    S.points.solde -= a.prix;
    if (onglet === "joker") {
      S.jokers[a.id] += a.quantite;
      D.toast(`${a.nom} : acheté !`);
    } else {
      S.boutique.possede.push(a.id);
      S.boutique[onglet] = a.id;   // on l'équipe tout de suite
      appliquer();
      D.toast(`${a.nom} : acheté et ${onglet === "acc" ? "porté" : "choisi"} !`);
    }
    D.enregistrer();
    D.Son.jouer("exact");
    D.confettis();
    remplir();
  }

  $$("[data-onglet]").forEach(b => b.addEventListener("click", () => { D.Son.jouer("clic"); onglet = b.dataset.onglet; remplir(); }));

  appliquer();
  window.DevineBoutique = { ouvrir, crediter, bouclier, utiliserJoker, majProfil, niveau, appliquer, ARTICLES, NIVEAUX };
})();
