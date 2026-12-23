# Abécédétour (dépôt france-a-z)

Site public : visiter la France lettre par lettre. Pour chaque lettre, une commune tirée au sort dans un rayon autour de chez soi, une fiche pour partir, un journal une fois la lettre faite.

## À lire d'abord

- Conception (fait autorité) : `docs/superpowers/specs/2026-12-23-france-a-z-design.md`
- Plans de réalisation : `docs/superpowers/plans/`

## Règles du projet

- Projet personnel. Aucune dépendance à un compte professionnel : Git, Firebase, clé API et e-mail sont personnels (`github.com/Ybrault`).
- Aucun secret dans le dépôt.
- Interface en français, tutoiement.
- Tests d'abord : chaque règle du jeu a son test dans `src/domaine/`.
- Une fiche ne contient jamais un fait sans source.

## Commandes

- `npm run dev` : site en local
- `npm test` : tests unitaires et de composants (Vitest)
- `npm run lint` : ESLint
- `npm run build` : contrôle des types puis build
- `npm run e2e` : parcours complets (Playwright)
- `npm run ios` : construit l'appli et la copie dans le projet Xcode (`npx cap open ios` pour l'ouvrir)
- `npm run donnees:communes | donnees:transports | donnees:carte` : régénère les données embarquées

## Architecture

- `src/domaine/` : règles du jeu, fonctions pures (lettre, distance, communes admissibles, tirage, état du défi).
- `src/donnees/` : chargement des fichiers statiques de `public/donnees/` et recherche d'adresse.
- `src/carte/` : projection, carte SVG, animation du tirage.
- `src/fiche/` : type `Fiche` et interface `SourceFiches`. L'étape 1b remplace `sourceFiches` par la chaîne Firebase + IA.
- `src/ecrans/` : un fichier par écran.
- `src/appli/` : ce qui n'existe que dans l'appli (vibration, partage, position, rappel du jeudi). `enAppli()` est faux sur le site. Les fiches ne sont pas embarquées : l'appli les lit sur abecedetour.fr puis les garde.
- `ios/` : projet Xcode (Capacitor, `fr.abecedetour.app`).
- `scripts/` : construction des données (communes, gares, aéroports, contours).

## Étapes

1a cœur du jeu (fiches d'exemple) · 1b vraies fiches · 2 comptes et journal · 3 partenaires · 4 applis iOS/Android (Capacitor).
