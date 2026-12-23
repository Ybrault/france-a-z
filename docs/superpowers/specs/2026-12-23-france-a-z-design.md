# France de A à Z — document de conception

Date : 2026-12-23 · Statut : validé par Yoann le 2026-12-23

Légende : **[Décidé]** = choix de Yoann. **[Proposé]** = choix de conception par défaut, à corriger si besoin.

## 1. Intention

Proposer à tout le monde un défi de voyage : visiter la France lettre par lettre. Pour chaque lettre, de A à Z, une commune est tirée au sort autour de chez soi. Le site donne de quoi partir (quoi faire, où dormir, où manger, anecdotes) puis sert de carnet de voyage une fois la lettre faite.

L'idée vient d'un format vu en vidéo. Le concept est libre, mais le site n'utilise ni le nom ni l'image de la créatrice.

Le projet est personnel. Yoann quitte son employeur fin décembre 2026 : rien ne doit dépendre d'un compte professionnel, et tout le contexte doit vivre dans ce dépôt pour être repris depuis un autre compte Claude.

## 2. Objectifs, hors périmètre, échecs à éviter

**Objectifs [Décidé]**
- Tirage au sort d'une commune par lettre, dans un rayon choisi, avec durée (weekend, semaine, libre) et transport (train, voiture, avion).
- Animation de tirage marquante sur une carte de France : la punaise se plante à l'endroit tiré, le rayon est visible.
- Fiche par commune : 5 choses à faire, où dormir, où manger, anecdote, population, personnalités, films tournés sur place, autres infos utiles.
- Journal par lettre faite : activités, notes, photos.
- Site public avec comptes, sécurité des comptes soignée.
- Passage rapide en appli iOS et Android.
- Partenariats locaux : réductions (resto, bar…) et publicité liée à la commune tirée.
- Très beau, rapide, testé.

**Hors périmètre [Proposé]**
- Réservation et prix en temps réel (train, avion, hôtel) : liens sortants uniquement.
- Réseau social (fil public, abonnements, commentaires).
- Outre-mer en première version (la carte et le tirage couvrent métropole + Corse).
- Espace partenaire en libre-service (saisie des offres par l'administrateur au début).

**Échecs à éviter**
- Une adresse, une personnalité ou un film inventés sur une fiche.
- Un tirage qui paraît truqué ou qui tombe toujours sur de grandes villes.
- Un rendu générique de gabarit.
- Une dépendance à un compte professionnel.

## 3. Approches

**Contenu des fiches**
- A. Sources libres seules (Wikipédia, Wikidata, OpenStreetMap) : gratuit, fiable, mais sec et inégal.
- B. IA seule : agréable, mais invente sur les petites communes.
- C. Mixte : faits tirés des sources libres, IA qui rédige uniquement à partir de ces faits, résultat gardé par commune. **[Décidé] C.**

**Socle technique**
- Application web React + Firebase, emballée plus tard avec Capacitor pour les stores. **[Proposé], retenu** : un seul code, l'animation de carte est réutilisée telle quelle, Firebase déjà connu (by-qa).
- React Native / Expo dès le départ : rendu natif, mais animation de carte et finesse visuelle plus coûteuses, web moins soigné.
- Site avec serveur maison : plus de contrôle, plus de sécurité à écrire soi-même, sans bénéfice ici.

## 4. Étapes de livraison

1. **Cœur du jeu** : réglages, tirage animé, fiche. Jouable sans compte (progression gardée dans le navigateur). La chaîne de fabrication des fiches fait partie de cette étape : le visiteur sans compte reçoit une identité anonyme Firebase, protégée par App Check, qui porte sa limite quotidienne. Tant que le projet Firebase et la clé API ne sont pas fournis, la chaîne tourne sur l'émulateur local et le site en ligne sert des fiches d'exemple.
2. **Comptes et journal** : inscription, progression en ligne, journal, photos. La progression locale est reprise à l'inscription.
3. **Partenaires** : offres et publicité sur la fiche, saisie par l'administrateur.
4. **Applis iOS et Android** via Capacitor.

Chaque étape a son propre plan de réalisation. Ce document les couvre toutes, avec plus de détail sur l'étape 1.

## 5. Règles du jeu [Proposé]

- **Un défi** = un point de départ et 26 lettres. Le point de départ est fixé pour tout le défi (modifiable dans les réglages).
- **Réglages par lettre** : rayon, durée et transports se choisissent à chaque tirage, préremplis avec ceux de la lettre précédente. On peut faire A sur un weekend en voiture et B sur une semaine en train.
- **Ordre** : A puis B… jusqu'à Z. Une lettre est « faite » quand l'utilisateur la marque comme telle ; la suivante se débloque.
- **Lettre d'une commune** : première lettre du nom officiel, sans accent, en ignorant l'article initial (Le, La, Les, L'). Le Mans compte en M, Les Sables-d'Olonne en S, Saint-Malo en S, Épinal en E.
- **Rayon** : distance à vol d'oiseau depuis le point de départ. Réglable de 10 à 1 000 km, ou « toute la France ».
- **Point de départ** : adresse saisie (complétion via l'API Adresse de l'État) ou position de l'appareil.
- **Lettre absente du rayon** : le rayon est élargi par paliers jusqu'à trouver au moins 3 communes, pour cette lettre seulement, et l'écran le dit clairement.
- **Tirage** : équiprobable entre les communes admissibles, hasard cryptographique du navigateur. Pas de pondération par population.
- **Relance** : 2 relances par lettre, puis la commune est fixée. Une commune déjà écartée ne ressort pas.
- **Durée** : sert à proposer un rayon de départ (weekend ≈ 150 km en voiture, semaine ≈ 500 km) et à doser la fiche (nombre d'idées, élargissement aux alentours). Elle ne filtre pas les communes.
- **Taille de la commune [Décidé le 2026-12-23]** : minimum d'habitants réglable à chaque tirage (aucun, 200, 500, 1 000, 2 000, 5 000, 10 000, 20 000, 50 000), 1 000 par défaut, et option « éviter les grandes villes » (plus de 100 000 habitants). Raison : un hameau de 96 habitants se visite en une heure. Si trop peu de communes assez grandes, le rayon s'élargit comme pour une lettre rare.
- **Minimum de choses à faire [à faire en 1b]** : un score d'intérêt par commune (nombre de sites, restaurants et hébergements OpenStreetMap, existence et longueur de l'article Wikipédia) calculé à la construction des données et embarqué avec les communes, pour filtrer « au moins N choses à faire » avant le tirage, sans appel réseau.
- **Transport** :
  - voiture : aucun filtre ;
  - train : commune à moins de 10 km d'une gare voyageurs (liste ouverte SNCF embarquée) ;
  - vélo [Décidé le 2026-12-23] : seul, aucun filtre mais un rayon proposé plus court (weekend 75 km, semaine 300 km, libre 150 km) ; avec le train, jusqu'à 30 km de la gare au lieu de 10 ; avec un autre transport, les communes à 75 km au plus du départ s'ajoutent. Moins de 50 km du départ : seulement si le vélo est coché ;
  - avion : commune à moins de 60 km d'un aéroport commercial, et à plus de 300 km du départ ;
  - plusieurs transports cochés = union.
  La fiche affiche gare ou aéroport le plus proche, avec lien vers l'itinéraire (SNCF Connect, Google Maps).

## 6. Données des communes

- Source : geo.api.gouv.fr (nom, code INSEE, centre, population, département, région). Arrondissements de Paris, Lyon, Marseille exclus ; la commune entière compte.
- Un script de construction produit un fichier compact par lettre (26 fichiers), chargés à la demande. Le script est rejouable pour mettre à jour.
- Gares et aéroports : fichiers ouverts, embarqués de la même façon.
- Aucune de ces données n'appelle un serveur pendant le tirage : le tirage est instantané et fonctionne hors ligne une fois la lettre chargée.
- Confiance : à l'étape 1 le tirage est entièrement dans le navigateur. À partir de l'étape 2, l'enregistrement d'une lettre passe par le serveur, qui revérifie avec les mêmes données que la commune est admissible (lettre, rayon, transport) et que le nombre de relances est respecté. Une offre partenaire ne s'affiche que pour une lettre ainsi enregistrée.

## 7. Animation du tirage

Carte de France en SVG, tracée à partir des contours des départements (données ouvertes IGN, simplifiées et projetées à la construction). Pas de fond de carte tiers.

Séquence, environ 5 secondes, passable d'un clic :
1. La carte se pose, le point de départ pulse.
2. Le cercle du rayon s'ouvre depuis le départ ; les communes admissibles de la lettre s'allument comme une constellation.
3. La grande lettre du jour s'affiche ; des noms de communes défilent comme un tableau d'affichage de gare, de plus en plus lentement.
4. Les points s'éteignent un à un jusqu'au dernier.
5. La punaise tombe, se plante avec rebond, onde de choc et légère secousse ; la caméra plonge sur la commune ; le nom apparaît lettre par lettre. Sur l'écran de résultat, une carte détaillée de la commune (rues, voisinage ; fond OpenFreeMap / OpenStreetMap, chargé à la demande) prend le relais en survol. [Décidé le 2026-12-23 : zoom jusqu'à la ville, animations plus vivantes sur tout le site : transitions entre écrans, apparitions en cascade, compteurs, radar pendant le tirage.]
6. Actions : « Découvrir la fiche », « Relancer (reste 2) ».

Avec le réglage système « réduire les animations », la séquence est remplacée par un fondu direct sur le résultat. Vibration légère au moment du plantage sur mobile.

## 8. Fiche commune

**Chaîne de fabrication (côté serveur, fonction Firebase)**
1. La fiche existe déjà en base : elle est réutilisée, sans nouvelle collecte complète ni appel à l'IA (voir « Réutilisation et fraîcheur »).
2. Sinon, collecte des faits :
   - Wikipédia FR et Wikidata (via le code INSEE) : résumé, histoire, patrimoine, personnes nées ou liées à la commune, œuvres tournées sur place ;
   - OpenStreetMap : restaurants, bars, hébergements, sites à voir, dans la commune puis dans un rayon de 10 à 20 km si la commune est pauvre en résultats.
3. L'IA (API Claude) rédige la fiche à partir de ces seuls faits, dans un format structuré. Consignes : ne rien ajouter, écrire « rien trouvé » plutôt que combler, signaler ce qui est « aux alentours » avec la distance.
4. Contrôle automatique : chaque lieu, personne et film cités doit figurer dans les faits collectés, sinon l'élément est retiré. Pour les textes libres (anecdote, spécialité, marché ou fête, meilleure saison), l'IA doit joindre le passage source exact ; si ce passage n'existe pas dans les faits collectés, la rubrique est supprimée plutôt qu'affichée.
5. Enregistrement en base avec sources, date et version. Partagée entre tous les utilisateurs.

**Réutilisation et fraîcheur [Décidé]**

Une commune déjà sortie pour quelqu'un ne coûte plus rien quand elle ressort pour quelqu'un d'autre : la fiche enregistrée est servie telle quelle. Seule vérification au nouveau tirage : les recommandations tiennent toujours.

- Chaque lieu recommandé garde son identifiant OpenStreetMap et la date de sa dernière vérification.
- Au nouveau tirage, si la dernière vérification date de plus de 30 jours, le serveur relit ces lieux par identifiant, en un seul appel léger, sans IA. La fiche s'affiche tout de suite ; la vérification tourne en arrière-plan et corrige l'affichage si besoin.
- Un lieu supprimé, marqué fermé ou désaffecté est retiré de la fiche. Les horaires d'ouverture connus sont affichés, avec la mention « ouvert / fermé aux dates de ton séjour » quand la donnée existe ; sinon « horaires à vérifier ».
- S'il reste moins de 3 adresses dans « où manger » ou « où dormir », la liste est complétée depuis OpenStreetMap, toujours sans IA (nom, type, lien carte).
- L'IA n'est rappelée que si le fond de la fiche change : moins de 3 des 5 choses à faire encore valables, ou fiche d'une ancienne version. Les signalements d'erreur déclenchent une relecture par l'administrateur, pas une régénération automatique.
- Limite connue : OpenStreetMap ne sait pas toujours qu'un établissement a fermé. La fiche affiche la date de dernière vérification et le bouton de signalement.

**Contenu affiché**
- En-tête : nom, département, région, population, distance et temps estimé depuis le départ.
- 5 choses à faire (dans la commune d'abord, alentours ensuite).
- Où manger, où dormir : lieux réels avec type et lien carte.
- L'anecdote.
- Personnalités, films et séries tournés sur place : affichés seulement s'il y en a.
- En plus [Proposé] : spécialité locale, marché ou fête connue, meilleure saison, gare ou aéroport le plus proche.
- Emplacement « Bons plans partenaires » (vide jusqu'à l'étape 3).
- Sources et licences (Wikipédia CC BY-SA, OpenStreetMap ODbL), bouton « Signaler une erreur ».

**Coût et garde-fous**
- Une génération par commune, une seule fois. Modèle rapide et économique par défaut, réglable.
- Limite de générations par utilisateur et par jour, plafond global journalier, alerte de budget. Plafond mensuel : 20 € pour l'IA (proposé, non contesté à la validation ; réglable).
- Plafond atteint ou IA indisponible : la fiche s'affiche en version « faits bruts » (population, lieux OpenStreetMap, résumé Wikipédia), et la rédaction est faite plus tard, à la prochaine visite sous le plafond.
- **[Décidé le 2026-12-23, à la demande de Yoann] Fiches préparées à l'avance** : Wikidata, Wikipédia et OpenStreetMap sont collectés une fois pour toutes les communes (`npm run collecte:wiki`, `collecte:osm`), assemblés par `npm run donnees:fiches` et servis avec le site (`public/donnees/fiches/`, une dizaine de communes par fichier). Le visiteur n'attend plus et n'interroge plus ces services. Une commune non préparée est collectée en direct. Pour rafraîchir : relancer ces trois commandes après avoir vidé `.collecte`.
- OpenStreetMap : interrogation de l'instance publique Overpass, acceptable ici car un seul appel par commune, côté serveur, mis en cache, avec instance de secours et nouvelles tentatives. Si le volume grandit, passage à un extrait préconstruit.
- Pendant la génération (quelques secondes) : la fiche s'affiche tout de suite avec les données déjà connues (population, département, carte), le reste arrive en fondu.

## 9. Comptes et journal (étape 2)

- Connexion : e-mail vérifié avec mot de passe, Google, Apple. Double authentification en option.
- Données : un défi par utilisateur au départ (plusieurs possibles plus tard), une entrée par lettre : commune, dates, statut, notes, liste d'activités cochées, photos.
- Photos : redimensionnées dans le navigateur avant envoi, stockage privé, 30 photos par lettre au plus.
- Vue « Mon alphabet » : les 26 lettres en grille, faites ou à venir, et la carte avec toutes les punaises plantées.
- Partage [Proposé] : image récapitulative d'une lettre à télécharger. Pas de page publique.
- Export et suppression du compte depuis les réglages.

## 10. Partenaires (étape 3)

- Une offre = partenaire, commune ou département visé, type (réduction, publicité), texte, code ou lien, dates de validité.
- Saisie réservée à l'administrateur. Affichage sur la fiche, toujours avec la mention « Sponsorisé » ou « Partenaire ».
- Mesure simple : affichages et clics par offre.
- La prospection commerciale et les contrats sont hors de ce projet logiciel.

## 11. Sécurité et vie privée

- Authentification déléguée à Firebase Auth ; aucun mot de passe géré par le site.
- Règles d'accès de la base et du stockage : chacun ne lit et n'écrit que ses données ; fiches en lecture seule pour le public, écriture par le serveur seul ; offres en écriture par l'administrateur seul. Ces règles sont couvertes par des tests automatiques.
- App Check pour refuser les appels hors site et applis officiels.
- Clé de l'API Claude uniquement côté serveur, dans le gestionnaire de secrets.
- Limitation de débit sur la génération de fiches et sur les signalements.
- En-têtes de sécurité (CSP stricte, HSTS), dépendances surveillées.
- RGPD : hébergement en Europe, données minimales, consentement pour la position, mentions légales, politique de confidentialité, suppression effective des photos à la suppression du compte.

## 12. Direction visuelle [Proposé]

Esprit carnet de voyage éditorial : fond crème, typographie serif pour les titres, encre sombre, touches dorées, une couleur vive réservée à la punaise et aux actions. Carte traitée comme une gravure, départements au trait fin. Grandes lettres de l'alphabet comme élément graphique central. Mode sombre « nuit » pour la carte.

Mobile d'abord : tout se joue au pouce, zones tactiles larges, animations à 60 images par seconde. Une maquette cliquable de l'écran de tirage est montrée à Yoann avant de généraliser le style.

## 13. Socle technique [Proposé]

- React, TypeScript, Vite. Application installable (PWA), puis Capacitor à l'étape 4.
- Firebase : Hosting, Auth, Firestore, Storage, Functions (région Europe), App Check. Les Functions demandent la formule à l'usage (Blaze) avec plafond de budget.
- Toute règle métier sensible côté serveur, pour que les applis réutilisent le même socle.
- Dépôt Git personnel, compte Firebase personnel, clé API Claude personnelle.
- `CLAUDE.md` à la racine : commandes, architecture, décisions, pour reprise depuis un autre compte.

## 14. Qualité

- Tests unitaires : lettre d'une commune, distances, filtre par transport, élargissement du rayon, relances, contrôle des fiches.
- Tests des règles de sécurité sur l'émulateur Firebase.
- Tests de bout en bout en navigateur : parcours complet d'un tirage, fiche, journal, connexion.
- Budget de performance vérifié à chaque livraison : premier affichage sous 2 s en 4G, moins de 200 ko de script au chargement initial, tirage fluide sur téléphone milieu de gamme.
- Accessibilité : clavier, contrastes, lecteur d'écran sur le résultat du tirage.
- Intégration continue : tests et contrôles à chaque envoi de code.

## 15. Laissé au constructeur

Organisation des fichiers, bibliothèques d'animation et de test, format exact des fichiers de communes, schéma détaillé de la base, formulation des consignes de l'IA, paliers d'élargissement du rayon, détails de mise en page.

## 16. À fournir par Yoann

- Nom définitif et nom de domaine (titre de travail : « France de A à Z »).
- Projet Firebase personnel avec formule Blaze, et clé API Claude personnelle (nécessaires pour les fiches ; l'étape 1 peut démarrer avec des fiches d'exemple en attendant).
- Dépôt GitHub personnel : compte https://github.com/Ybrault (dépôt à créer, privé au départ).
- Compte Apple Developer : disponible (confirmé par Yoann). Sert à la connexion Apple dès l'étape 2 et à la publication sur l'App Store.
