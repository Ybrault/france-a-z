import type { Commune } from '../domaine/types';
import { construireFiche, type Faits } from './construire';
import { cheminFiches, compacter, deplier } from './pretes';

const commune: Commune = { code: '85004', nom: 'Angles', lat: 46.4078, lon: -1.4006, pop: 3115, dep: '85' };
const date = '2026-12-23T12:00:00.000Z';
const faits: Faits = {
  wikipedia: { extrait: 'Angles est une commune.', page: 'https://fr.wikipedia.org/wiki/Angles', image: 'https://upload.wikimedia.org/a.jpg' },
  personnes: [{ nom: 'Jeanne Martin', role: 'peintre' }],
  tournages: [{ titre: 'Le Film', annee: 1998 }],
  osm: [
    { type: 'node', id: 1, lat: 46.408, lon: -1.4, tags: { amenity: 'restaurant', name: 'Auberge', cuisine: 'french' } },
    { type: 'way', id: 2, center: { lat: 46.48, lon: -1.4 }, tags: { tourism: 'museum', name: 'Musée' } },
    { type: 'node', id: 3, lat: 46.408, lon: -1.41, tags: { tourism: 'hotel', name: 'Hôtel' } },
  ],
  enBref: { gentile: 'Angloises et Anglois', superficieKm2: 35.2, altitudesM: [2, 41], site: 'https://www.angles.fr/', jumelages: ['Bretten (Allemagne)'] },
  manquantes: [],
};

it('une fiche compactée puis dépliée est identique', () => {
  const fiche = construireFiche(commune, faits, date);
  expect(fiche.enBref?.gentile).toBe('Angloises et Anglois');
  expect(deplier('85004', JSON.parse(JSON.stringify(compacter(fiche))), date)).toEqual(fiche);
});

it('une fiche vide ne prend presque pas de place et se déplie correctement', () => {
  const vide = construireFiche(commune, { wikipedia: null, personnes: [], tournages: [], osm: [], manquantes: [] }, date);
  expect(JSON.stringify(compacter(vide))).toBe('{}');
  expect(deplier('85004', {}, date)).toEqual(vide);
});

it('les communes voisines partagent un fichier, Corse comprise', () => {
  expect(cheminFiches('85004')).toBe('fiches/8500.json');
  expect(cheminFiches('2A004')).toBe('fiches/2A00.json');
});
