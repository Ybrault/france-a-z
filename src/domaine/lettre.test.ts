import { lettreDeCommune } from './lettre';

it.each([
  ['Angers', 'A'], ['Épinal', 'E'], ['Le Mans', 'M'], ["Les Sables-d'Olonne", 'S'],
  ['La Londe-les-Maures', 'L'], ["L'Haÿ-les-Roses", 'H'], ['L’Isle-Adam', 'I'],
  ['Saint-Malo', 'S'], ['Œuilly', 'O'], ['Les Ulis', 'U'], ['Y', 'Y'],
  ['Lens', 'L'], ['Laon', 'L'], ["Île-d'Yeu", 'I'], ['Ézy-sur-Eure', 'E'],
])('%s → %s', (nom, lettre) => expect(lettreDeCommune(nom)).toBe(lettre));
