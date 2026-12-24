import { raisonDuTri } from './tri';
import type { Reglages } from './types';

const r = (plus: Partial<Reglages> = {}): Reglages => ({ rayonKm: null, duree: 'weekend', transports: ['voiture'], ...plus });
const clair = (t: string) => t.replace(/\s/g, ' ');

it.each([
  ['réglages de départ, toute la France', r({ popMin: 1000 }), 50, null, '1 000 habitants ou plus · à 50 km ou plus'],
  ['rayon et distance minimale', r({ popMin: 1000 }), 50, 150, '1 000 habitants ou plus · entre 50 et 150 km'],
  ['rayon seul', r({ popMin: 0 }), 0, 150, 'à 150 km au plus'],
  ['deux bornes de taille', r({ popMin: 2000, popMax: 100000 }), 0, null, 'de 2 000 à 100 000 habitants'],
  ['sans les grandes villes', r({ popMax: 100000 }), 0, null, '100 000 habitants au plus'],
  ['train', r({ transports: ['train'] }), 0, null, 'en train'],
  ['train et vélo', r({ transports: ['train', 'velo'] }), 0, null, 'en train et à vélo'],
  ['train et voiture : la gare ne compte plus', r({ transports: ['train', 'voiture'] }), 0, null, ''],
  ['aucun filtre', r(), 0, null, ''],
])('%s', (_, reglages, min, rayon, attendu) => {
  expect(clair(raisonDuTri(reglages, min, rayon))).toBe(attendu);
});

it('ne peut couper une ligne qu’entre deux raisons', () => {
  expect(raisonDuTri(r({ popMin: 1000 }), 50, null).split(' ')).toHaveLength(2);
});
