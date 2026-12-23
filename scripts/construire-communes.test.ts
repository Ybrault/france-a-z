import { versFichiers, type CommuneApi } from './communes-lib';

const c = (nom: string, code: string, dep: string, lon = 2.123456, lat = 47.987654): CommuneApi => ({
  nom, code, centre: { coordinates: [lon, lat] }, population: 100, codeDepartement: dep,
});

it('écarte une commune sans centre', () => {
  const r = versFichiers([{ nom: 'Angers', code: '49007', codeDepartement: '49', population: 1 }]);
  expect(r.A).toHaveLength(0);
});

it('écarte les départements hors métropole', () => {
  const r = versFichiers([c('Basse-Terre', '97105', '971'), c('Mamoudzou', '97611', '976'), c('Ajaccio', '2A004', '2A')]);
  expect(r.B).toHaveLength(0);
  expect(r.M).toHaveLength(0);
  expect(r.A.map((t) => t[1])).toEqual(['Ajaccio']);
});

it('range Le Mans dans M', () => {
  expect(versFichiers([c('Le Mans', '72181', '72')]).M[0][1]).toBe('Le Mans');
});

it('arrondit les coordonnées à 4 décimales, ordre lat puis lon', () => {
  const t = versFichiers([c('Angers', '49007', '49')]).A[0];
  expect(t).toEqual(['49007', 'Angers', 47.9877, 2.1235, 100, '49']);
});

it('trie par ordre alphabétique sans article ni accent', () => {
  const r = versFichiers([c('Épinal', '88160', '88'), c('Les Écrennes', '77147', '77'), c('Eaubonne', '95203', '95')]);
  expect(r.E.map((t) => t[1])).toEqual(['Eaubonne', 'Les Écrennes', 'Épinal']);
});
