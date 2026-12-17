# Envoyer « Devine l'âge » à Poki

C'est toi qui crées ton compte et qui envoies le jeu sur **developers.poki.com**. Voici tout ce qu'il faut.

## Texte de présentation

**Titre :** Devine l'âge

**Description courte (FR) :**
Quel âge avaient les stars sur leur photo ? Regarde bien, règle le curseur et devine l'âge exact des célébrités du sport, de la musique, du cinéma et d'internet !

**Description longue (FR) :**
Devine l'âge est un quiz rapide et coloré. À chaque tour, une personne apparaît : footballeur, chanteuse, acteur, youtubeur, grande figure de l'histoire… ou parfait inconnu ! Devine l'âge qu'elle avait sur la photo avec le grand curseur, puis regarde le compteur révéler la bonne réponse. Plus tu es proche, plus tu marques de points. Enchaîne les bonnes réponses pour doubler ton score !
4 modes de jeu : Classique, Contre-la-montre, Survie et le Défi du jour, le même pour tout le monde. Tu peux aussi choisir une catégorie et débloquer des badges.

**Short description (EN):**
How old were the stars in their photo? Look closely, slide to your guess and find the exact age of famous athletes, singers, actors and creators!

**Contrôles :** souris ou doigt (curseur, boutons + et −). Au clavier : flèches pour régler l'âge, Entrée pour valider, Échap pour la pause.

**Catégories Poki suggérées :** Quiz, Trivia, Casual, Brain.

## Fichiers à envoyer

Fais un fichier .zip qui contient **uniquement** :

```
index.html
style.css
js/game.js
data/personnalites.json
data/personnalites.js
data/pays.json
data/pays.js
js/plusmoins.js
js/drapeau.js
js/forme.js
data/formes.json
data/formes.js
js/animal.js
data/animaux.json
data/animaux.js
js/boutique.js
images/        (photos, logo, drapeaux/, formes/, animaux/ et ui/ avec les icônes)
fonts/
sons/
```

Ne mets **pas** `outils/`, `.github/`, `README.md` ni `POKI.md` dans le zip. Le tout pèse environ 6,5 Mo, bien en dessous des 8 à 10 Mo conseillés par Poki.

**Vignette :** une image carrée d'au moins 628 × 628 pixels, sans texte et sans bordure. Elle a été créée dans Canva (voir le lien dans la conversation). Exporte-la en PNG, en 1080 × 1080.

## Ce qui est déjà en place pour Poki
- Le SDK Poki est chargé depuis le site de Poki. `gameLoadingFinished` est appelé à la fin du chargement.
- `gameplayStart` et `gameplayStop` sont appelés au début et à la fin de chaque partie, ainsi qu'à la pause et à la reprise.
- Une pub (`commercialBreak`) passe entre deux parties, avec le son coupé pendant la pub.
- Si le SDK ne charge pas (bloqueur de pub), le jeu continue normalement.
- Le jeu n'a aucun lien sortant ni aucune autre publicité. Il remplit l'écran en portrait et en paysage, et fonctionne au doigt.

## Avant d'envoyer
- [ ] Teste le jeu avec l'outil de test de Poki (Poki Inspector) une fois ton compte créé.
- [ ] Vérifie que le logo affiché au chargement est bien celui que tu veux.
- [ ] Lis les conditions de Poki pour les développeurs. Les photos sont toutes sous licence libre, et l'écran Crédits indique l'auteur et la licence de chacune.
