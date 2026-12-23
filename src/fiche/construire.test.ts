import { construireFiche, type ElementOsm, type Faits } from './construire';
import type { Commune } from '../domaine/types';

const commune: Commune = { code: '85004', nom: 'Angles', lat: 46.4078, lon: -1.4006, pop: 3115, dep: '85' };
const osm = (id: number, tags: Record<string, string>, km = 0.3): ElementOsm => ({ type: 'node', id, lat: commune.lat + km / 111.195, lon: commune.lon, tags });
const vide: Faits = { wikipedia: null, personnes: [], tournages: [], osm: [], manquantes: [] };
const maintenant = '2026-12-23T12:00:00.000Z';

it('sans aucun fait : fiche vide mais valide, jamais d’invention', () => {
  const f = construireFiche(commune, vide, maintenant);
  expect(f).toMatchObject({ code: '85004', niveau: 'faits-bruts', aFaire: [], manger: [], dormir: [], personnalites: [], tournages: [], verifieeLe: maintenant });
  expect(f.presentation).toBeUndefined();
  expect(f.anecdote).toBeUndefined();
  expect(f.sources).toEqual([]);
});

it('reprend le résumé et l’image de Wikipédia, avec la source', () => {
  const f = construireFiche(commune, { ...vide, wikipedia: { extrait: 'Angles est une commune de Vendée.', page: 'https://fr.wikipedia.org/wiki/Angles_(Vend%C3%A9e)', image: 'https://upload.wikimedia.org/x.jpg' } }, maintenant);
  expect(f.presentation).toBe('Angles est une commune de Vendée.');
  expect(f.image).toEqual({ url: 'https://upload.wikimedia.org/x.jpg', page: 'https://fr.wikipedia.org/wiki/Angles_(Vend%C3%A9e)' });
  expect(f.sources).toContainEqual({ libelle: 'Wikipédia (CC BY-SA)', url: 'https://fr.wikipedia.org/wiki/Angles_(Vend%C3%A9e)' });
});

it('classe les lieux OpenStreetMap par rubrique, avec libellé français et identifiant', () => {
  const f = construireFiche(commune, {
    ...vide,
    osm: [
      osm(1, { amenity: 'restaurant', name: 'Auberge de Moricq', cuisine: 'french', opening_hours: 'Tu-Su 12:00-14:00' }),
      osm(2, { tourism: 'hotel', name: 'Hôtel du Marais' }),
      osm(3, { historic: 'castle', name: 'Tour de Moricq', wikidata: 'Q1' }),
      osm(4, { tourism: 'camp_site', name: 'Camping Atlantique' }),
      osm(5, { amenity: 'bar', name: 'Le Comptoir' }),
    ],
  }, maintenant);
  expect(f.manger.map((l) => [l.nom, l.type])).toEqual([['Auberge de Moricq', 'Restaurant'], ['Le Comptoir', 'Bar']]);
  expect(f.manger[0]).toMatchObject({ osmId: 'node/1', detail: 'Cuisine française', horaires: 'Tu-Su 12:00-14:00' });
  expect(f.dormir.map((l) => l.type)).toEqual(['Hôtel', 'Camping']);
  expect(f.aFaire).toEqual([expect.objectContaining({ titre: 'Tour de Moricq', texte: 'Château' })]);
  expect(f.sources).toContainEqual({ libelle: 'OpenStreetMap (ODbL)', url: 'https://www.openstreetmap.org/copyright' });
});

it('au plus 5 choses à faire, les lieux reconnus d’abord, sans doublon de nom', () => {
  const f = construireFiche(commune, {
    ...vide,
    osm: [
      osm(1, { tourism: 'artwork', name: 'Fresque' }), osm(2, { tourism: 'viewpoint', name: 'Belvédère' }),
      osm(3, { tourism: 'museum', name: 'Musée du Marais', wikipedia: 'fr:Musée' }), osm(4, { leisure: 'park', name: 'Parc' }),
      osm(5, { historic: 'church', name: 'Église Notre-Dame' }), osm(6, { historic: 'church', name: 'Église Notre-Dame' }),
      osm(7, { tourism: 'attraction', name: 'Moulin' }), osm(8, { historic: 'memorial', name: 'Monument aux morts' }),
    ],
  }, maintenant);
  expect(f.aFaire).toHaveLength(5);
  expect(f.aFaire[0].titre).toBe('Musée du Marais');
  expect(f.aFaire.map((a) => a.titre).filter((t) => t === 'Église Notre-Dame')).toHaveLength(1);
  expect(f.aFaire.map((a) => a.titre)).not.toContain('Monument aux morts');
});

it('signale la distance des lieux aux alentours (plus de 2 km)', () => {
  const f = construireFiche(commune, { ...vide, osm: [osm(1, { tourism: 'museum', name: 'Musée voisin' }, 8), osm(2, { amenity: 'restaurant', name: 'Chez Paul' }, 0.4)] }, maintenant);
  expect(f.aFaire[0].lieu?.distanceKm).toBe(8);
  expect(f.aFaire[0].texte).toBe('Musée · à 8 km');
  expect(f.manger[0].distanceKm).toBeUndefined();
});

it('écarte les lieux sans nom ou marqués fermés', () => {
  const f = construireFiche(commune, { ...vide, osm: [osm(1, { amenity: 'restaurant' }), osm(2, { 'disused:amenity': 'restaurant', name: 'Fermé' }), osm(3, { amenity: 'restaurant', name: 'Ouvert' })] }, maintenant);
  expect(f.manger.map((l) => l.nom)).toEqual(['Ouvert']);
});

it('personnalités : libellé français obligatoire, 6 au plus', () => {
  const personnes = [{ nom: 'Q28062426', role: '' }, { nom: 'Jeanne Martin', role: 'peintre française' }, ...Array.from({ length: 8 }, (_, i) => ({ nom: `Personne ${i}`, role: 'écrivain' }))];
  const f = construireFiche(commune, { ...vide, personnes }, maintenant);
  expect(f.personnalites).toHaveLength(6);
  expect(f.personnalites[0]).toEqual({ nom: 'Jeanne Martin', role: 'peintre française' });
  expect(f.sources).toContainEqual({ libelle: 'Wikidata (CC0)', url: 'https://www.wikidata.org/' });
});

it('tournages : titre et année, sans doublon', () => {
  const f = construireFiche(commune, { ...vide, tournages: [{ titre: 'Le Film', annee: 1998 }, { titre: 'Le Film', annee: 1998 }, { titre: 'Q42' }] }, maintenant);
  expect(f.tournages).toEqual([{ titre: 'Le Film', annee: 1998 }]);
});

it('reporte les sources qui n’ont pas répondu', () => {
  expect(construireFiche(commune, { ...vide, manquantes: ['OpenStreetMap'] }, maintenant).manquantes).toEqual(['OpenStreetMap']);
});

it('site d’un lieu : adresse web sûre seulement, protocole ajouté s’il manque', () => {
  const f = construireFiche(commune, {
    ...vide,
    osm: [
      osm(1, { amenity: 'bar', name: 'A', website: 'www.a.fr' }, 0.1), osm(2, { amenity: 'bar', name: 'B', website: 'javascript:alert(1)' }, 0.2),
      osm(3, { amenity: 'bar', name: 'C', website: 'https://c.fr/menu' }, 0.3), osm(4, { amenity: 'bar', name: 'D', website: 'voir facebook' }, 0.4),
    ],
  }, maintenant);
  expect(Object.fromEntries(f.manger.map((l) => [l.nom, l.site]))).toEqual({ A: 'https://www.a.fr/', B: undefined, C: 'https://c.fr/menu', D: undefined });
});
