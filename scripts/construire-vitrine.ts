import { readFile, writeFile } from 'node:fs/promises';
import { LETTRES, type TupleCommune } from '../src/domaine/types';

/** Communes montrées sur l'accueil pour faire comprendre le principe. Le script échoue si un nom n'existe pas dans les données. */
const VITRINE: Record<string, string[]> = {
  A: ['Annecy', 'Arles', 'Amiens', 'Ajaccio'], B: ['Bordeaux', 'Biarritz', 'Besançon', 'Bayeux'], C: ['Colmar', 'Carcassonne', 'Cannes', 'Cahors'],
  D: ['Dijon', 'Dinan', 'Deauville', 'Dunkerque'], E: ['Étretat', 'Épinal', 'Évian-les-Bains', 'Embrun'], F: ['Fontainebleau', 'Fréjus', 'Foix', 'Figeac'],
  G: ['Grenoble', 'Granville', 'Gordes', 'Giverny'], H: ['Honfleur', 'Hyères', 'Le Havre', 'Hendaye'], I: ['Issoire', "L'Île-d'Yeu", 'Istres', 'Illiers-Combray'],
  J: ['Josselin', 'Joigny', 'Jonzac', 'Jumièges'], K: ['Kembs', 'Kerlouan', 'Kervignac', 'Kingersheim'], L: ['Lyon', 'Lille', 'Lourdes', 'Locronan'],
  M: ['Marseille', 'Metz', 'Menton', 'Le Mans'], N: ['Nantes', 'Nice', 'Nîmes', 'Narbonne'], O: ['Orléans', 'Obernai', 'Orange', 'Oloron-Sainte-Marie'],
  P: ['Paris', 'Pau', 'Perpignan', 'Pornic'], Q: ['Quimper', 'Quiberon', 'Quimperlé', 'Questembert'], R: ['Rennes', 'Reims', 'Rouen', 'La Rochelle'],
  S: ['Strasbourg', 'Saint-Malo', 'Sarlat-la-Canéda', 'Sète'], T: ['Toulouse', 'Tours', 'Troyes', 'Toulon'], U: ['Uzès', 'Ussel', 'Uzerche', 'Les Ulis'],
  V: ['Versailles', 'Vannes', 'Vichy', 'Valence'], W: ['Wissembourg', 'Wimereux', 'Wasselonne', 'Wattrelos'], X: ['Xertigny', 'Xaintrailles', 'Xonrupt-Longemer', 'Xanton-Chassenon'],
  Y: ['Yvoire', 'Yvetot', 'Yssingeaux', 'Yport'], Z: ['Zonza', 'Zicavo', 'Zuydcoote', 'Zillisheim'],
};

const sortie: Record<string, { nom: string; lat: number; lon: number }[]> = {};
const absents: string[] = [];
for (const l of LETTRES) {
  const communes = JSON.parse(await readFile(new URL(`../public/donnees/communes/${l}.json`, import.meta.url), 'utf8')) as TupleCommune[];
  sortie[l] = [];
  for (const nom of VITRINE[l]) {
    // En cas d'homonymes, la plus peuplée.
    const trouvee = communes.filter((c) => c[1] === nom).sort((a, b) => b[4] - a[4])[0];
    if (!trouvee) absents.push(`${l} : ${nom}`);
    else sortie[l].push({ nom, lat: trouvee[2], lon: trouvee[3] });
  }
}
if (absents.length > 0) throw new Error(`Communes absentes des données :\n${absents.join('\n')}`);
await writeFile(new URL('../src/donnees/vitrine.json', import.meta.url), JSON.stringify(sortie));
console.log('Vitrine : 26 lettres, 4 communes chacune.');
