import type { Commune } from '../domaine/types';
import type { FicheCompacte } from '../fiche/pretes';
import { adresse, aLaCommune, choisir, slug, voisines } from './public';

const c = (code: string, nom: string, lat = 46, pop = 3000): Commune => ({ code, nom, lat, lon: -1, pop, dep: code.slice(0, 2) });
const lieu = (nom: string) => ({ nom, type: 'Musée', lat: 46, lon: -1 });
const riche = (n = 5): FicheCompacte => ({ p: 'x'.repeat(400), w: 'https://fr.wikipedia.org/wiki/X', i: 'https://upload.wikimedia.org/x.jpg', a: Array.from({ length: n }, (_, i) => lieu(`L${i}`)), m: [lieu('a'), lieu('b'), lieu('c')], d: [lieu('h')] });

it('adresse lisible et unique, accents et apostrophes compris', () => {
  expect(slug(c('85004', 'Angles'))).toBe('angles-85004');
  expect(slug(c('29232', 'Châteauneuf-d’Œuf l\'Évêque'))).toBe('chateauneuf-d-oeuf-l-eveque-29232');
  expect(adresse(c('2A004', 'Ajaccio'))).toBe('/commune/ajaccio-2a004');
});

it('« à » contracté avec l’article du nom', () => {
  expect(['Angles', 'Le Havre', 'Les Herbiers', 'La Rochelle', 'L’Isle-Adam'].map(aLaCommune)).toEqual(['à Angles', 'au Havre', 'aux Herbiers', 'à La Rochelle', 'à L’Isle-Adam']);
});

it('ne garde que les communes assez remplies, les plus riches d’abord, dans la limite donnée', () => {
  const communes = [c('01001', 'A'), c('01002', 'B', 46, 90000), c('01003', 'C'), c('01004', 'D')];
  const fiches = new Map<string, FicheCompacte>([['01001', riche()], ['01002', riche()], ['01003', { ...riche(), i: undefined }], ['01004', riche(1)]]);
  expect(choisir(communes, fiches, 10).map((x) => x.code)).toEqual(['01002', '01001']);
  expect(choisir(communes, fiches, 1).map((x) => x.code)).toEqual(['01002']);
});

it('communes voisines : les plus proches, jamais elle-même', () => {
  const liste = [c('1', 'A', 46), c('2', 'B', 46.5), c('3', 'C', 46.1), c('4', 'D', 48)];
  expect(voisines(liste[0], liste, 2).map((x) => x.code)).toEqual(['3', '2']);
});
