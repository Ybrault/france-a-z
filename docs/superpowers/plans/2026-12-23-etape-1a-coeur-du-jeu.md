# Étape 1a — Cœur du jeu (site jouable, fiches d'exemple) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un site jouable sans compte : choisir un départ, régler rayon/durée/transport, lancer le tirage animé sur la carte de France, lire une fiche, marquer la lettre faite, suivre son alphabet.

**Architecture:** Application React monopage, sans serveur. Les règles du jeu sont des fonctions pures dans `src/domaine/`, testées seules. Les données (communes par lettre, gares, aéroports, contours) sont produites par des scripts dans `scripts/` et servies en fichiers statiques. Les fiches passent par une interface `SourceFiches` : l'étape 1a branche des fiches d'exemple et une version « faits bruts », l'étape 1b (plan séparé) y branchera la chaîne Firebase + IA sans toucher aux écrans.

**Tech Stack:** Node 24, Vite, React 19, TypeScript strict, react-router, zustand (persistance localStorage), d3-geo, motion (animations), Vitest + Testing Library, Playwright, ESLint, Lighthouse CI, GitHub Actions. Polices auto-hébergées : Fraunces (titres), Inter (texte).

**Spec:** `docs/superpowers/specs/2026-12-23-france-a-z-design.md`

**Hors de ce plan :** chaîne de fabrication des fiches (1b), comptes et journal (étape 2), partenaires (3), applis (4).

## Global Constraints

- Aucune dépendance à un compte professionnel : identité Git `ybrault@live.fr`, dépôt distant `github.com/Ybrault/france-a-z` (privé), aucun secret dans le dépôt.
- Textes de l'interface en français, tutoiement.
- Métropole + Corse uniquement (départements 01 à 95, 2A, 2B). Arrondissements municipaux exclus.
- Lettre d'une commune : première lettre du nom, sans accent, article initial ignoré (Le, La, Les, L').
- Rayon : 10 à 1 000 km à vol d'oiseau, ou toute la France (`null`).
- Relances : 2 par lettre. Une commune écartée ne ressort pas pour cette lettre.
- Tirage équiprobable, hasard `crypto.getRandomValues`.
- Train : commune à 10 km au plus d'une gare voyageurs. Avion : à 60 km au plus d'un aéroport commercial et à plus de 300 km du départ. Plusieurs transports = union. Voiture = aucun filtre.
- Lettre sans assez de communes : rayon élargi (×1,5 par palier, puis toute la France) jusqu'à au moins 3 communes, pour cette lettre seulement, et affiché.
- Rayon proposé par défaut : weekend 150 km, semaine 500 km, libre 300 km.
- `prefers-reduced-motion` : pas de séquence animée, fondu direct sur le résultat.
- Budget : premier affichage sous 2 s en 4G, script initial sous 200 ko compressé, données de communes chargées par lettre à la demande.
- Direction visuelle : carnet de voyage éditorial, fond crème, serif pour les titres, encre sombre, touches dorées, une couleur vive réservée à la punaise et aux actions. Mobile d'abord.
- Attribution visible : OpenStreetMap (ODbL), Wikipédia (CC BY-SA), IGN, Etalab.
- Chaque tâche se termine par un commit. Messages en français, format `type: description`.

## Review Focus

1. Noms pièges pour la lettre : « L'Haÿ-les-Roses » → H, « Œuilly » → O, « Les Ulis » → U, « Y » → Y, « Lens » → L (pas un article), « La Londe-les-Maures » → L. Test en tâche 2.
2. Avion seul avec rayon sous 300 km, ou départ isolé (Ouessant, Corse) avec petit rayon : l'élargissement doit toujours aboutir, jamais boucler ni renvoyer zéro commune. Test en tâche 4.
3. Moins de communes admissibles que de relances (1 ou 2 seulement) : la relance se désactive au lieu de retirer la même commune ou de planter. Test en tâche 5.
4. Données locales abîmées ou d'une ancienne version dans le navigateur : l'appli repart sur un défi vierge sans écran blanc. Test en tâche 6.
5. Position refusée ou API Adresse injoignable : on peut toujours choisir son départ en cherchant une commune dans les données embarquées. Test en tâche 9.
6. Double appui sur « Tirer » ou « Relancer » pendant l'animation : un seul tirage compté. Test en tâche 8.

---

## File Structure

```
scripts/
  construire-communes.ts     geo.api.gouv.fr → public/donnees/communes/{A..Z}.json
  construire-transports.ts   gares SNCF + aéroports → public/donnees/gares.json, aeroports.json
  construire-carte.ts        contours départements → src/carte/departements.json
src/
  domaine/
    types.ts                 Commune, Point, Transport, Duree, Reglages
    lettre.ts                lettreDeCommune
    geo.ts                   distanceKm
    admissibles.ts           communesAdmissibles (rayon, transports, élargissement)
    tirage.ts                tirer, hasardCrypto
    defi.ts                  magasin du défi (zustand + persistance)
  donnees/
    charger.ts               chargerCommunes(lettre), chargerGares, chargerAeroports
    adresse.ts               chercherAdresse (API Adresse) + repli local
  carte/
    projection.ts            projection partagée script/appli
    CarteFrance.tsx          carte SVG, cercle, points, punaise
    AnimationTirage.tsx      séquence animée
  fiche/
    types.ts                 Fiche, SourceFiches
    sourceExemple.ts         fiches d'exemple + faits bruts
    exemples/*.json
  ecrans/
    Accueil.tsx  Depart.tsx  Tirage.tsx  FicheCommune.tsx  Alphabet.tsx
  style/
    jetons.css               couleurs, typographie, espacements
  App.tsx  main.tsx
e2e/
  parcours.spec.ts
CLAUDE.md  README.md  .github/workflows/ci.yml
```

Types partagés (`src/domaine/types.ts`), utilisés par toutes les tâches :

```ts
export type Point = { lat: number; lon: number };
export type Commune = { code: string; nom: string; lat: number; lon: number; pop: number; dep: string };
export type Transport = 'voiture' | 'train' | 'avion';
export type Duree = 'weekend' | 'semaine' | 'libre';
export type Reglages = { rayonKm: number | null; duree: Duree; transports: Transport[] };
export type Lettre = 'A' | 'B' | /* … */ 'Z';
```

Fichier de communes : tableau de tuples `[code, nom, lat, lon, pop, dep]`, lat/lon arrondis à 4 décimales.

---

### Task 1: Socle du projet

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `eslint.config.js`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/style/jetons.css`, `src/domaine/types.ts`, `.github/workflows/ci.yml`, `CLAUDE.md`, `README.md`, `.gitignore`
- Test: `src/App.test.tsx`

**Interfaces:**
- Produces: commandes `npm run dev`, `npm test`, `npm run lint`, `npm run build`, `npm run e2e` ; types de `src/domaine/types.ts` ci-dessus ; variables CSS `--creme`, `--encre`, `--or`, `--punaise`, `--police-titre`, `--police-texte`.

- [ ] **Step 1:** Créer le projet Vite React TypeScript (strict), installer les dépendances de la pile, configurer Vitest (jsdom) et ESLint.
- [ ] **Step 2:** Test `App affiche le titre du site` : rendu de `<App />`, `getByRole('heading', { level: 1 })` existe. Le lancer, constater l'échec.
- [ ] **Step 3:** `App.tsx` avec routeur (`/`, `/depart`, `/tirage`, `/fiche/:code`, `/alphabet`) et écrans vides ; `jetons.css` avec les variables ; polices via `@fontsource`.
- [ ] **Step 4:** `npm test` et `npm run build` passent.
- [ ] **Step 5:** `ci.yml` : sur chaque push, `npm ci`, lint, tests, build. `CLAUDE.md` : but du projet, commandes, architecture, lien vers spec et plans, règle « aucun compte professionnel ».
- [ ] **Step 6:** Commit `chore: socle du projet`.

### Task 2: Lettre d'une commune

**Files:**
- Create: `src/domaine/lettre.ts`
- Test: `src/domaine/lettre.test.ts`

**Interfaces:**
- Produces: `lettreDeCommune(nom: string): Lettre`

- [ ] **Step 1:** Tests, un cas par ligne :

```ts
it.each([
  ['Angers', 'A'], ['Épinal', 'E'], ['Le Mans', 'M'], ['Les Sables-d\'Olonne', 'S'],
  ['La Londe-les-Maures', 'L'], ['L\'Haÿ-les-Roses', 'H'], ['L’Isle-Adam', 'I'],
  ['Saint-Malo', 'S'], ['Œuilly', 'O'], ['Les Ulis', 'U'], ['Y', 'Y'],
  ['Lens', 'L'], ['Laon', 'L'], ['Île-d\'Yeu', 'I'], ['Ézy-sur-Eure', 'E'],
])('%s → %s', (nom, lettre) => expect(lettreDeCommune(nom)).toBe(lettre));
```

- [ ] **Step 2:** Lancer, constater l'échec.
- [ ] **Step 3:** Implémenter : retirer un article initial seulement s'il est suivi d'une espace (`Le `, `La `, `Les `) ou d'une apostrophe droite ou courbe (`L'`), décomposer les ligatures (Œ → OE, Æ → AE), retirer les accents (NFD), prendre la première lettre A–Z en majuscule.
- [ ] **Step 4:** Tests verts.
- [ ] **Step 5:** Commit `feat: lettre d'une commune`.

### Task 3: Données des communes

**Files:**
- Create: `scripts/construire-communes.ts`, `public/donnees/communes/{A..Z}.json`, `src/donnees/charger.ts`
- Test: `scripts/construire-communes.test.ts`, `src/donnees/charger.test.ts`

**Interfaces:**
- Consumes: `lettreDeCommune`
- Produces: `chargerCommunes(lettre: Lettre): Promise<Commune[]>` (mémorise par lettre) ; commande `npm run donnees:communes`.

- [ ] **Step 1:** Tests de la transformation pure `versFichiers(brut: CommuneApi[]): Record<Lettre, TupleCommune[]>` : une commune sans centre est écartée ; un département hors métropole (971, 976…) est écarté ; « Le Mans » se range dans M ; coordonnées arrondies à 4 décimales ; tri alphabétique dans chaque lettre.
- [ ] **Step 2:** Constater l'échec.
- [ ] **Step 3:** Script : appel unique `https://geo.api.gouv.fr/communes?fields=nom,code,centre,population,codeDepartement&type=commune-actuelle`, transformation, écriture des 26 fichiers.
- [ ] **Step 4:** Lancer le script. Vérifier : 26 fichiers, total entre 34 000 et 35 500 communes, chaque lettre non vide, plus gros fichier sous 250 ko compressé.
- [ ] **Step 5:** Test de `chargerCommunes` avec `fetch` simulé : convertit les tuples en `Commune`, un second appel pour la même lettre ne refait pas de requête. Implémenter.
- [ ] **Step 6:** Commit `feat: données des communes par lettre` (fichiers générés inclus).

### Task 4: Communes admissibles

**Files:**
- Create: `src/domaine/geo.ts`, `src/domaine/admissibles.ts`, `scripts/construire-transports.ts`, `public/donnees/gares.json`, `public/donnees/aeroports.json`
- Modify: `src/donnees/charger.ts` (ajout `chargerGares`, `chargerAeroports`)
- Test: `src/domaine/geo.test.ts`, `src/domaine/admissibles.test.ts`

**Interfaces:**
- Produces:

```ts
distanceKm(a: Point, b: Point): number
type Admissibles = { communes: Commune[]; rayonEffectifKm: number | null; elargi: boolean };
communesAdmissibles(p: {
  communes: Commune[]; depart: Point; reglages: Reglages;
  gares: Point[]; aeroports: Point[]; exclues: string[];   // codes INSEE déjà écartés
}): Admissibles
chargerGares(): Promise<Point[]>   chargerAeroports(): Promise<Point[]>
```

- [ ] **Step 1:** Tests `distanceKm` : Paris (48.8566, 2.3522) – Marseille (43.2965, 5.3698) = 661 km à ±2 ; même point = 0.
- [ ] **Step 2:** Tests `communesAdmissibles` sur un petit jeu de communes fabriqué :
  - voiture, rayon 50 : seules les communes à 50 km ou moins ;
  - `rayonKm: null` : toutes ;
  - train : seules celles à 10 km ou moins d'une gare ;
  - avion : à 60 km ou moins d'un aéroport et à plus de 300 km du départ ;
  - train + avion : union ; voiture cochée avec d'autres : aucun filtre ;
  - `exclues` retirées ;
  - 1 seule commune dans le rayon : `elargi: true`, `rayonEffectifKm` supérieur au rayon demandé, au moins 3 communes ;
  - avion seul, rayon 100 : élargi jusqu'à dépasser 300 km, résultat non vide ;
  - moins de 3 communes existent dans tout le jeu : renvoie ce qui existe avec `rayonEffectifKm: null`, sans boucle infinie ;
  - jeu vide : `communes: []`, pas d'exception.
- [ ] **Step 3:** Constater l'échec, implémenter (haversine ; filtre rayon puis transports puis exclues ; paliers ×1,5 jusqu'à 1 000 km puis `null`).
- [ ] **Step 4:** Script transports : gares depuis le jeu ouvert SNCF « Gares de voyageurs », aéroports depuis OurAirports (`iso_country = FR`, `scheduled_service = yes`, métropole et Corse). Sortie : tableaux `[lat, lon]`. Vérifier : plus de 2 500 gares, entre 30 et 80 aéroports.
- [ ] **Step 5:** Tests verts. Mesure : `communesAdmissibles` sur la lettre S réelle (la plus fournie) avec train + avion sous 50 ms ; sinon indexer les gares par grille.
- [ ] **Step 6:** Commit `feat: communes admissibles, rayon et transports`.

### Task 5: Tirage et relances

**Files:**
- Create: `src/domaine/tirage.ts`
- Test: `src/domaine/tirage.test.ts`

**Interfaces:**
- Produces:

```ts
type Hasard = () => number;                 // [0, 1)
hasardCrypto: Hasard
tirer(communes: Commune[], hasard?: Hasard): Commune   // lève une erreur si liste vide
RELANCES_MAX = 2
peutRelancer(relancesFaites: number, admissiblesRestantes: number): boolean
```

- [ ] **Step 1:** Tests : avec `hasard` fixé à 0, 0.5, 0.999 renvoie le premier, le milieu, le dernier ; 30 000 tirages sur 3 communes avec `hasardCrypto` : chacune entre 31 % et 36 % ; liste vide lève ; `peutRelancer(2, 10)` faux ; `peutRelancer(1, 0)` faux ; `peutRelancer(0, 1)` vrai.
- [ ] **Step 2:** Constater l'échec, implémenter (`hasardCrypto` sur `Uint32`, sans biais de modulo).
- [ ] **Step 3:** Tests verts. Commit `feat: tirage équiprobable et relances`.

### Task 6: Magasin du défi

**Files:**
- Create: `src/domaine/defi.ts`
- Test: `src/domaine/defi.test.ts`

**Interfaces:**
- Produces:

```ts
type EtatLettre = {
  commune: Commune | null; ecartees: string[]; relances: number;
  reglages: Reglages; rayonEffectifKm: number | null; faite: boolean; faiteLe?: string;
};
type Defi = { version: 1; depart: (Point & { libelle: string }) | null; lettres: Partial<Record<Lettre, EtatLettre>> };
useDefi(): Defi & {
  lettreCourante(): Lettre | null;             // première lettre non faite, null si Z faite
  definirDepart(d: Point & { libelle: string }): void;
  reglagesProposes(): Reglages;                // ceux de la lettre précédente, sinon weekend/150/voiture
  enregistrerTirage(l: Lettre, c: Commune, r: Reglages, rayonEffectifKm: number | null): void;
  relancer(l: Lettre, c: Commune, rayonEffectifKm: number | null): void;  // écarte l'ancienne, relances + 1
  marquerFaite(l: Lettre): void;
  reinitialiser(): void;
}
```

Clé localStorage : `faz.defi`.

- [ ] **Step 1:** Tests : défi vierge → `lettreCourante()` = A ; après `marquerFaite('A')` → B ; `marquerFaite('B')` alors que A n'est pas faite est ignoré ; `relancer` ajoute l'ancienne commune à `ecartees` et refuse une 3ᵉ relance ; `reglagesProposes()` reprend ceux de la dernière lettre tirée ; persistance relue après recréation du magasin ; contenu localStorage illisible (`"{"`) ou `version: 0` → défi vierge, sans exception.
- [ ] **Step 2:** Constater l'échec, implémenter avec zustand `persist` et une fonction de migration qui valide la forme.
- [ ] **Step 3:** Tests verts. Commit `feat: magasin du défi persistant`.

### Task 7: Carte de France

**Files:**
- Create: `scripts/construire-carte.ts`, `src/carte/departements.json`, `src/carte/projection.ts`, `src/carte/CarteFrance.tsx`
- Test: `src/carte/projection.test.ts`, `src/carte/CarteFrance.test.tsx`

**Interfaces:**
- Produces:

```ts
LARGEUR = 1000; HAUTEUR = 1000
projeter(p: Point): [x: number, y: number]            // repère du SVG
rayonEnPixels(depart: Point, km: number): number
<CarteFrance depart? points? cercleKm? punaise? zoomSur? nuit? />
// depart: Point ; points: Point[] ; cercleKm: number | null ; punaise: Point ; zoomSur: string (code département)
```

- [ ] **Step 1:** `projection.ts` : `geoConicConformal` (parallèles 44 et 49, centre 3° E / 46,5° N), ajustée sur le contour de la métropole + Corse dans 1000 × 1000 avec 20 px de marge. Paramètres figés dans le fichier pour que script et appli donnent les mêmes pixels.
- [ ] **Step 2:** Tests projection : Paris, Brest, Strasbourg, Nice, Ajaccio tombent dans le cadre ; Brest a un x inférieur à Strasbourg ; Lille a un y inférieur à Perpignan ; `rayonEnPixels(Paris, 100)` égale la distance en pixels entre Paris et un point 100 km au nord, à 2 % près.
- [ ] **Step 3:** Script carte : contours des départements (jeu ouvert IGN Admin Express ou `france-geojson`), simplification, projection, sortie `{ code, nom, d }[]` (chemins SVG, 1 décimale). Vérifier : 96 départements, fichier sous 60 ko compressé.
- [ ] **Step 4:** Tests composant : 96 `<path>` ; avec `depart` et `cercleKm=100`, un `<circle>` de rayon attendu ; `cercleKm=null` → pas de cercle ; `punaise` rendue avec `role="img"` et libellé accessible ; `points` rendus dans un seul élément (performance).
- [ ] **Step 5:** Implémenter. Style gravure : traits fins encre sur crème, variante `nuit`.
- [ ] **Step 6:** Tests verts. Commit `feat: carte de France projetée`.

### Task 8: Écran de tirage et animation — point de validation visuelle

**Files:**
- Create: `src/carte/AnimationTirage.tsx`, `src/ecrans/Tirage.tsx`
- Test: `src/ecrans/Tirage.test.tsx`

**Interfaces:**
- Consumes: `useDefi`, `chargerCommunes`, `chargerGares`, `chargerAeroports`, `communesAdmissibles`, `tirer`, `peutRelancer`, `CarteFrance`
- Produces: `<AnimationTirage admissibles depart cercleKm resultat onFin passer />` ; route `/tirage`.

- [ ] **Step 1:** Tests de l'écran (données simulées, animations réduites) :
  - affiche la lettre courante et les réglages proposés (rayon 10–1000 + « toute la France », durée, transports) ;
  - « Tirer » affiche une commune de la bonne lettre, sa distance et son département ;
  - si élargi : texte « Rayon élargi à N km pour cette lettre » ;
  - « Relancer (reste 2) » puis « (reste 1) », puis bouton absent ; la commune écartée ne revient pas ;
  - deux appuis rapprochés sur « Tirer » : un seul `enregistrerTirage` ;
  - une seule commune admissible : pas de bouton « Relancer » ;
  - le résultat est annoncé dans une zone `aria-live`.
- [ ] **Step 2:** Constater l'échec, implémenter l'écran sans la séquence (fondu direct).
- [ ] **Step 3:** Implémenter la séquence de la spec, section 7, en 6 temps, environ 5 s, passable d'un appui : carte posée et départ qui pulse → cercle qui s'ouvre et constellation → grande lettre et défilement de noms qui ralentit → extinction des points → chute de la punaise avec rebond, ombre et zoom sur le département → actions. Vibration courte au plantage si disponible. Animer uniquement `transform` et `opacity`.
- [ ] **Step 4:** Tests verts. Vérifier à la main sur mobile simulé : 60 images par seconde, aucun saut de mise en page.
- [ ] **Step 5:** Commit `feat: tirage animé`.
- [ ] **Step 6:** **Arrêt : montrer l'écran à Yoann.** Sa validation du style (couleurs, typographie, rythme de l'animation) conditionne les tâches 9 à 11. Corrections intégrées ici avant de continuer.

### Task 9: Point de départ

**Files:**
- Create: `src/donnees/adresse.ts`, `src/ecrans/Depart.tsx`, `src/ecrans/Accueil.tsx`
- Test: `src/donnees/adresse.test.ts`, `src/ecrans/Depart.test.tsx`

**Interfaces:**
- Produces: `chercherAdresse(q: string, signal?: AbortSignal): Promise<{ libelle: string; lat: number; lon: number }[]>` ; `chercherCommuneLocale(q: string): Promise<…même forme…>` ; routes `/` et `/depart`.

- [ ] **Step 1:** Tests `adresse` : appelle `https://api-adresse.data.gouv.fr/search/?q=…&limit=5` ; moins de 3 caractères → aucun appel ; erreur réseau → bascule sur `chercherCommuneLocale` ; résultat hors métropole écarté.
- [ ] **Step 2:** Tests écran : saisie avec suggestions navigables au clavier ; « Utiliser ma position » demandée seulement à l'appui ; position refusée → message et champ de saisie toujours utilisable ; API en panne → suggestions de communes locales ; choix validé → `definirDepart` puis navigation vers `/tirage`.
- [ ] **Step 3:** Constater l'échec, implémenter. Accueil : promesse du site en une phrase, grande lettre A, bouton « Commencer mon alphabet » (ou « Reprendre à la lettre X » si un défi existe).
- [ ] **Step 4:** Tests verts. Commit `feat: point de départ et accueil`.

### Task 10: Fiche commune

**Files:**
- Create: `src/fiche/types.ts`, `src/fiche/sourceExemple.ts`, `src/fiche/exemples/*.json`, `src/ecrans/FicheCommune.tsx`
- Test: `src/fiche/sourceExemple.test.ts`, `src/ecrans/FicheCommune.test.tsx`

**Interfaces:**
- Produces:

```ts
type Lieu = { nom: string; type: string; lat: number; lon: number; osmId?: string; distanceKm?: number; horaires?: string };
type Fiche = {
  code: string; niveau: 'complete' | 'faits-bruts';
  aFaire: { titre: string; texte: string; lieu?: Lieu }[];      // 5 au plus
  manger: Lieu[]; dormir: Lieu[];
  anecdote?: string; personnalites: { nom: string; role: string }[]; tournages: { titre: string; annee?: number }[];
  specialite?: string; evenement?: string; saison?: string;
  transport: { gare?: { nom: string; distanceKm: number }; aeroport?: { nom: string; distanceKm: number } };
  sources: { libelle: string; url: string }[]; verifieeLe: string;
};
interface SourceFiches { obtenir(commune: Commune): Promise<Fiche>; }
sourceFiches: SourceFiches     // export unique que l'étape 1b remplacera
```

- [ ] **Step 1:** Tests source : une commune avec exemple renvoie `niveau: 'complete'` ; une autre renvoie `niveau: 'faits-bruts'` avec listes vides, jamais d'exception.
- [ ] **Step 2:** Rédiger 6 fiches d'exemple à partir de faits vérifiables et sourcés (une grande ville, une ville moyenne, quatre villages), chacune avec ses sources.
- [ ] **Step 3:** Tests écran : en-tête immédiat (nom, département, population, distance) avant l'arrivée de la fiche ; rubriques « Personnalités » et « Tournages » absentes si vides ; lieux « aux alentours » avec distance ; liens itinéraire (Google Maps, SNCF Connect si gare) ; emplacement « Bons plans partenaires » présent et vide ; sources et bouton « Signaler une erreur » (lien courriel en 1a) ; niveau faits bruts → bandeau « Fiche en cours de rédaction » ; bouton « J'ai fait cette lettre » appelle `marquerFaite`.
- [ ] **Step 4:** Constater l'échec, implémenter.
- [ ] **Step 5:** Tests verts. Commit `feat: fiche commune et fiches d'exemple`.

### Task 11: Mon alphabet

**Files:**
- Create: `src/ecrans/Alphabet.tsx`
- Test: `src/ecrans/Alphabet.test.tsx`

**Interfaces:**
- Consumes: `useDefi`, `CarteFrance`

- [ ] **Step 1:** Tests : 26 cases ; lettres faites avec nom de commune et lien vers la fiche ; lettre courante mise en avant avec lien vers `/tirage` ; lettres à venir verrouillées et non cliquables ; carte avec une punaise par lettre tirée ; Z faite → écran de fin ; « Recommencer » demande confirmation avant `reinitialiser`.
- [ ] **Step 2:** Constater l'échec, implémenter.
- [ ] **Step 3:** Tests verts. Commit `feat: mon alphabet`.

### Task 12: Parcours complet, performance, accessibilité

**Files:**
- Create: `e2e/parcours.spec.ts`, `playwright.config.ts`, `lighthouserc.json`, `public/manifest.webmanifest`
- Modify: `.github/workflows/ci.yml`, `index.html`

- [ ] **Step 1:** Parcours Playwright, mobile et bureau : accueil → départ « Nantes » (API Adresse simulée) → tirage de A → fiche → « J'ai fait cette lettre » → alphabet montre A faite et B courante → rechargement de la page : état conservé.
- [ ] **Step 2:** Second parcours : deux relances puis bouton absent. Troisième : animations réduites, résultat visible en moins d'une seconde.
- [ ] **Step 3:** Contrôle d'accessibilité automatique (axe) sur les 5 écrans : zéro violation sérieuse ; parcours complet faisable au clavier.
- [ ] **Step 4:** Lighthouse CI sur le build : performance mobile ≥ 90, accessibilité ≥ 95, LCP < 2 s, script initial < 200 ko compressé. Découper le code par route et précharger la lettre courante si le budget n'est pas tenu.
- [ ] **Step 5:** En-têtes de sécurité prêts pour l'hébergement (CSP sans `unsafe-inline` pour les scripts), manifeste d'application installable, page des mentions et attributions.
- [ ] **Step 6:** CI : ajout e2e et Lighthouse. Tout vert.
- [ ] **Step 7:** Commit `test: parcours complet, budgets de performance et accessibilité`.

---

## Suite

Plan 1b : chaîne de fabrication des fiches (Firebase Functions, Wikipédia/Wikidata/OpenStreetMap, API Claude, contrôle des sources, réutilisation et vérification à 30 jours, plafonds). Il remplace seulement `sourceFiches`. Prérequis : projet Firebase personnel en formule Blaze et clé API Claude personnelle.
