# Devine l'âge 🎂

Un site de jeux « Devine… » en français. L'accueil affiche une case par jeu. Cinq jeux sont jouables. **Devine l'âge** : on voit la photo et le nom d'une personne, et on devine l'âge qu'elle avait sur cette photo. **Plus ou moins** : deux cartes côte à côte ; la valeur de la première est affichée, il faut dire si la deuxième est au-dessus ou en dessous (pays les plus peuplés, âge des stars). Une partie dure 10 questions ; une erreur ne l'arrête pas, mais elle remet la série à zéro. **Devine le drapeau** : un grand drapeau et 4 noms de pays au choix, 10 drapeaux par partie, pour le monde entier ou un seul continent (classement de l'ONU) ; on gagne plus de points en répondant vite. **Devine le pays** : la silhouette d'un pays et 4 noms au choix ; après la réponse, une petite carte du monde montre où il est, avec son drapeau. Les mauvaises réponses viennent souvent des pays voisins. **Devine l'animal** : la photo d'un animal et 4 noms au choix, 10 animaux par partie, dans 6 catégories (ferme et maison, savane et désert, jungle, mers et banquise, forêts et montagnes, petites bêtes) ou toutes mélangées ; après chaque réponse, une anecdote « Le savais-tu ? » s'affiche sur la photo (Entrée ou « Suivant » pour passer).

**Ce qui donne envie de rester**, dans tous les jeux : chaque bonne réponse d'affilée joue une note un peu plus aiguë, une flamme grandit dans la pastille « Série », et une grande annonce salue les paliers (série de 3, de 5, de 8, 10 d'affilée). À la fin, l'écran dit ce qu'il manque pour l'étoile suivante ou pour battre le record, et le bouton « Rejouer » appelle.

**Points et boutique** : chaque partie ajoute son score à une **cagnotte**, affichée à l'accueil avec ton **niveau** (de Débutant à Devin suprême). Les points se dépensent dans la **Boutique** : accessoires pour la mascotte, fonds d'écran, thèmes d'interface (Bonbon, Rétro carré, Néon), effets de victoire (étoiles, cœurs, pièces d'or), et jokers (50/50 dans Devine le drapeau, le pays et l'animal, bouclier qui protège ta série dans tous les jeux, points ×2 pour la partie suivante). Dans chaque jeu, une case **« Catégorie drôle » mystère** (nom barré, prix affiché : 2 000 puis 3 000, 4 000 et 5 000 points) s'ouvre comme un cadeau et révèle une catégorie tirée au sort parmi celles pas encore gagnées : Devine l'âge (photos floues, têtes à l'envers), Plus ou moins (superficie et densité des pays), Devine le drapeau (drapeaux d'animaux, zoom mystère, noir et blanc), Devine le pays (pays tournés, zoom mystère), Devine l'animal (animaux bizarres, cache-cache avec des volets qui s'ouvrent un à un, zoom mystère, photos floues ; répondre tôt rapporte jusqu'à +100). Dans Devine l'âge, ces catégories ont une vraie contrainte : le nom (et la description qui donnerait la réponse) est caché ; avec le flou ou le zoom, il apparaît quand l'image devient nette, et répondre avant rapporte plus (×2 tant que c'est très flou, ×1,5 ensuite) ; les têtes à l'envers rapportent ×1,5. Dépenser ne fait pas baisser le niveau, et chaque nouveau niveau offre un bouclier. Les nouveaux joueurs reçoivent 1 000 points de bienvenue. Tout est gardé dans le navigateur (localStorage), comme les records et les badges.
Il est coloré, rapide et se joue en parties de 2 à 5 minutes, sur ordinateur, téléphone et tablette.

- **120 personnes**, 60 femmes et 60 hommes, de toutes nationalités, en deux grands choix. **Personnes célèbres** : on choisit ensuite une catégorie (Tous, Sport, Musique, Cinéma et télé, Internet, Divers ou Personnages historiques, c'est-à-dire de grandes figures de l'histoire avec une photo de leur époque). **Inconnus** : la partie se lance tout de suite, avec des personnes réelles mais peu connues (il faut deviner rien qu'au visage).
- **Parcours** : Accueil (les cases) → Devine l'âge → Personnes célèbres (puis une catégorie) ou Inconnus → la partie commence. Le mode (Classique, Contre-la-montre ou Survie) se choisit en haut de l'écran Devine l'âge.
- **4 modes** : Classique (10 stars), Contre-la-montre (60 secondes), Survie (3 cœurs) et Défi du jour (les mêmes 5 stars pour tout le monde).
- **Points** : 100 pour l'âge exact, puis 80, 60, 45, 30, 20 et 10 selon l'écart. Une série de bonnes réponses multiplie les points par 1,5 puis par 2. Le jeu compte aussi les étoiles, les records et 4 badges.
- La bonne réponse est **l'âge le jour de la photo**. Il est calculé automatiquement à partir de la date de naissance et de la date de la photo (`date_photo`). Après chaque réponse, le jeu montre aussi la date de la photo et l'âge actuel (ou l'année du décès). Pour quelques photos anciennes, seule l'année est connue : les deux âges possibles comptent alors comme exacts.

---

## Ce qu'il y a dans le dossier

| Fichier ou dossier | À quoi ça sert |
|---|---|
| `index.html` | La page du jeu (c'est elle qu'on ouvre) |
| `style.css` | Les couleurs, les formes, les animations |
| `js/game.js` | L'accueil, Devine l'âge et les outils communs (sons, badges, écran de fin, Poki) |
| `js/plusmoins.js` | Plus ou moins |
| `js/drapeau.js` | Devine le drapeau |
| `js/forme.js` | Devine le pays (silhouettes) |
| `data/formes.json` | Pour chaque pays de Devine le pays : le dessin de sa silhouette, sa place sur la carte du monde, ses voisins (copie automatique dans `data/formes.js`) ; le jeu fabrique l'image lui-même |
| `js/animal.js` | Devine l'animal (catégories, anecdotes, cache-cache) |
| `data/animaux.json` | Les 84 animaux : nom, catégorie, anecdote, nom anglais, photo, auteur, licence (fabriqué par `outils/animaux/construire.py`, copie dans `data/animaux.js`) |
| `js/boutique.js` | Cagnotte, niveaux et boutique (prix des articles et seuils des niveaux en haut du fichier) |
| `data/pays.json` | Les 193 pays de Plus ou moins et de Devine le drapeau : nom, population 2025 (Banque mondiale), continent (ONU), drapeau, licence (copie automatique dans `data/pays.js`) |
| `data/personnalites.json` | La liste des personnalités : nom, catégorie, date de naissance, description, identifiant Wikidata, photo, date de la photo, auteur, licence, lien |
| `data/personnalites.js` | Une copie automatique de la liste. Elle sert quand on ouvre `index.html` sans serveur. |
| `images/` | Les photos (WebP, 400 × 400, moins de 40 Ko chacune), le logo, `drapeaux/` (drapeaux des pays), `formes/` (petite carte du monde et deux silhouettes d'exemple), `animaux/` (photos de Devine l'animal, 560 × 460 au plus) et `ui/` pour les icônes |
| `fonts/` | La police Fredoka (licence libre OFL) |
| `sons/` | Les 5 bruitages (fabriqués avec sfxr) |
| `outils/verifier-dates.js` | Revérifie les dates de naissance sur Wikidata |
| `outils/photos.tsv` + `.github/workflows/ressources.yml` | Le téléchargement automatique des photos depuis Wikimedia Commons (fait par GitHub) |
| `outils/animaux/` + `.github/workflows/animaux.yml` | Devine l'animal : la liste des animaux et leurs anecdotes ; GitHub cherche les photos dans Wikidata, vérifie toutes leurs licences et les range sur la branche `animaux-bruts` ; `construire.py` les réduit et écrit `data/animaux.json` |

Le jeu ne se connecte à aucun autre site, sauf au SDK de Poki. Si ce dernier ne charge pas (bloqueur de pub ou jeu hébergé ailleurs que sur Poki), le jeu marche quand même.

---

## Les étapes, dans l'ordre

### 1. Jouer tout de suite
Ouvre l'adresse Render du jeu (voir l'étape 3). Tu peux aussi double-cliquer sur `index.html` après avoir récupéré le dossier sur ton ordinateur (étape 4).

### 2. Le code est sur GitHub
Tout est dans le dépôt **annelaureriaudsimon-web/Mon-age**. Chaque modification y est enregistrée, et on peut revenir en arrière à tout moment.

### 3. Mettre le jeu en ligne avec Render (gratuit)
1. Va sur dashboard.render.com, puis **New → Static Site**.
2. Choisis le dépôt **Mon-age**.
3. Laisse **Build Command** vide.
4. Dans **Publish Directory**, écris `.` (un point).
5. Clique sur **Create Static Site**. Au bout d'une minute, Render donne une adresse en `onrender.com`.

Ensuite, chaque fois que le dépôt GitHub change, Render remet le jeu à jour tout seul.

### 4. Récupérer le jeu sur ton ordinateur (GitHub Desktop)
1. Installe **GitHub Desktop** (desktop.github.com) et connecte-toi avec ton compte GitHub.
2. Va dans **File → Clone repository**, choisis **Mon-age** et un dossier sur ton ordinateur, puis clique sur **Clone**.
3. Le dossier du jeu est maintenant sur ton ordinateur.

### 5. Modifier le jeu (Visual Studio Code)
1. Installe **Visual Studio Code** (code.visualstudio.com).
2. Dans GitHub Desktop, clique sur **Open in Visual Studio Code**.
3. Pour voir le jeu pendant que tu le modifies, installe l'extension **Live Server**. Fais ensuite un clic droit sur `index.html`, puis **Open with Live Server**.
4. Quelques exemples de modifications faciles :
   - **Changer une description** : dans `data/personnalites.json`, modifie le texte de `"description"`.
   - **Changer le nombre de questions du mode Classique** : dans `js/game.js`, ligne `classique: { nom: "Classique", nb: 10, …`.
   - **Changer les couleurs** : en haut de `style.css`, dans `:root`.
5. Une fois tes modifications faites, retourne dans GitHub Desktop. Écris un petit résumé en bas à gauche, clique sur **Commit to main**, puis sur **Push origin**. Render mettra le jeu à jour.

Si tu modifies `data/personnalites.json`, lance aussi `node outils/verifier-dates.js` (étape 6). Cela met à jour la copie `data/personnalites.js`.

### 6. Revérifier les dates de naissance (de temps en temps)
Il faut **Node.js** (gratuit, sur nodejs.org). Dans Visual Studio Code, ouvre **Terminal → New Terminal**, puis tape :

```
node outils/verifier-dates.js
```

Le script compare chaque date de naissance avec Wikidata et signale les décès récents. Une personne décédée reste dans le jeu, puisque la bonne réponse est son âge sur la photo. Pour appliquer les corrections (dates mises à jour, dates de décès ajoutées), tape :

```
node outils/verifier-dates.js --corriger
```

### 7. Ajouter ou remplacer une personnalité
1. Ajoute une ligne dans `data/personnalites.json`, en copiant le modèle d'une autre personnalité. La photo doit venir de **Wikimedia Commons**, sous licence CC BY, CC BY-SA, CC0 ou domaine public. Note l'auteur, la licence, le lien et la **date de la photo** (champ `date_photo`, au format AAAA-MM-JJ, ou AAAA-MM, ou AAAA si on ne connaît que l'année, indiqué sur la page Commons de la photo). C'est elle qui donne la bonne réponse.
2. Ajoute aussi une ligne dans `outils/photos.tsv`, au format `identifiant-1` + tabulation + nom exact du fichier sur Commons. GitHub téléchargera la photo tout seul sur la branche `ressources-brutes`.
3. Recadre la photo en carré de 400 × 400 (Photopea, par exemple), puis convertis-la en WebP de moins de 40 Ko (Squoosh, par exemple). Enregistre-la sous `images/identifiant.webp`.
4. S'il n'y a pas de photo, le jeu affiche un avatar coloré avec les initiales.

### 8. Envoyer le jeu à Poki
Tout est préparé dans **POKI.md** : le texte de présentation, la liste des fichiers à envoyer et les points à vérifier. Tu dois créer ton compte sur developers.poki.com et envoyer le jeu toi-même.

---

## Liste de vérification (à tester toi-même)

**Sur ordinateur (Chrome ou Firefox)**
- [ ] Le jeu s'affiche en moins de 3 secondes, et le logo apparaît pendant le chargement.
- [ ] Les 4 modes se jouent jusqu'au bout, avec ou sans catégorie choisie.
- [ ] Tout se joue au clavier : Tab pour se déplacer, flèches pour l'âge, Entrée pour valider, Échap pour la pause.
- [ ] Le bouton son coupe le son et s'en souvient après un rechargement de la page.
- [ ] Après une partie, le meilleur score et les badges sont toujours là quand on recharge la page.
- [ ] L'écran Crédits liste bien toutes les photos.
- [ ] Plus ou moins : les 2 thèmes se lancent ; flèche haut = plus, flèche bas = moins ; la partie s'arrête après 10 questions, même avec des erreurs.
- [ ] Devine le drapeau : les 6 zones se lancent ; les touches 1 à 4 répondent ; la bonne réponse s'affiche en vert après une erreur.
- [ ] Devine le pays : les 6 zones se lancent ; après chaque réponse, la petite carte montre le pays et son drapeau ; l'Océanie n'a que 7 pays.
- [ ] Boutique : la cagnotte de l'accueil augmente après chaque partie ; un achat baisse la cagnotte mais pas le niveau ; l'accessoire et le fond restent après un rechargement.
- [ ] Catégories drôles : la case mystère montre seulement son prix ; l'ouvrir lance l'animation du cadeau et ajoute la catégorie gagnée dans le jeu ; quand tout est gagné, la case mystère disparaît.

**Sur téléphone (en portrait puis en paysage)**
- [ ] Le jeu remplit tout l'écran, sans bande blanche ni défilement.
- [ ] Le curseur se règle bien au doigt, et les boutons + et − accélèrent quand on reste appuyé.
- [ ] Les photos et les textes restent lisibles.
- [ ] Le son marche après le premier toucher (c'est normal qu'il soit muet avant).

**Dans Microsoft Edge**
- [ ] Le jeu s'ouvre, les polices et les photos s'affichent.
- [ ] Une partie complète fonctionne, avec les confettis et la secousse.
- [ ] Avec le bloqueur de pub d'Edge activé, le jeu fonctionne toujours.

---

## Crédits
- Dates de naissance : Wikidata (CC0).
- Populations des pays : Banque mondiale, Indicateurs du développement dans le monde (SP.POP.TOTL), année 2025, licence CC BY 4.0.
- Drapeaux : Wikimedia Commons, domaine public (drapeau d'Oman : licence OGL-om 1.0).
- Superficies : CIA World Factbook (domaine public, version factbook.json en CC0), sauf le Maroc (sans le Sahara occidental) et la Palestine : Banque mondiale (AG.SRF.TOTL.K2, CC BY 4.0). Les chiffres récents de la Banque mondiale ont été écartés car plusieurs sont faux (Canada, Croatie, Norvège, Monaco…).
- Formes des pays : Natural Earth 1:50m (domaine public), via le paquet npm world-atlas. Frontières reconnues par l'ONU : la Crimée est rendue à l'Ukraine, le Somaliland à la Somalie et le nord de Chypre à Chypre ; les îles lointaines (Alaska, Hawaï, Guyane, Canaries…) et les très petits pays ne sont pas montrés. Pour refaire les formes : `cd outils/formes && npm install && npm run formes`.
- Continents : classement géographique M49 de la Division de statistique des Nations unies (le Kosovo, absent de cette liste, est rangé en Europe).
- Photos : Wikimedia Commons. Chaque auteur et chaque licence sont listés dans le jeu (écran **Crédits**) et dans `data/personnalites.json`.
- Police Fredoka : SIL Open Font License (`fonts/OFL.txt`).
- Icônes : Kenney (kenney.nl), CC0 (`images/ui/LICENCE-Kenney.txt`). Le cœur et la mascotte ont été dessinés pour le jeu.
- Bruitages : fabriqués avec sfxr (bibliothèque jsfxr).
