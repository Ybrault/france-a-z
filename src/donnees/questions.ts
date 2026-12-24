/** Questions fréquentes : affichées sur « Comment ça marche » et reprises dans les données structurées pour les moteurs. */
export const QUESTIONS: { q: string; r: string }[] = [
  { q: 'Qu’est-ce qu’ABCDétour ?', r: 'ABCDétour est un site gratuit pour visiter la France de A à Z. Pour chaque lettre de l’alphabet, il tire au sort une commune à découvrir, à la distance que tu choisis, et te donne de quoi partir : lieux à voir, où manger, où dormir et comment y aller.' },
  { q: 'Comment se passe le tirage ?', r: 'Tu indiques ton point de départ, la distance maximale, la durée du séjour et ton moyen de transport. Le hasard choisit ensuite une commune dont le nom commence par la lettre du moment. Tu avances dans l’ordre, de A à Z.' },
  { q: 'Et si la commune tirée ne me plaît pas ?', r: 'Tu peux relancer le tirage deux fois par lettre. Après, il faut jouer le jeu !' },
  { q: 'Que se passe-t-il s’il n’y a aucune commune avec cette lettre près de chez moi ?', r: 'Pour les lettres rares comme W, X ou Y, le rayon s’élargit automatiquement jusqu’à trouver assez de communes. Le site te prévient quand cela arrive.' },
  { q: 'Peut-on éviter les très petits villages ?', r: 'Oui. Dans les réglages, tu peux fixer un nombre minimum d’habitants, et écarter les grandes villes si tu préfères la campagne.' },
  { q: 'Peut-on faire l’alphabet à vélo ?', r: 'Oui. Coche « Vélo » seul : le tirage propose alors des communes plus proches, et tu règles la distance. Coche « Train » et « Vélo » pour aller plus loin : le tirage accepte alors les communes jusqu’à 30 km d’une gare, au lieu de 10, et tu finis le trajet à vélo. Les distances sont à vol d’oiseau.' },
  { q: 'Faut-il créer un compte ou payer ?', r: 'Non. ABCDétour est gratuit, sans compte et sans publicité. Ta progression reste sur ton appareil.' },
  { q: 'D’où viennent les informations sur les communes ?', r: 'De données ouvertes : INSEE et IGN pour les communes, Wikipédia et Wikidata pour la présentation, OpenStreetMap pour les lieux à voir, les restaurants et les hébergements.' },
];
