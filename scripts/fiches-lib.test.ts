import type { ElementOsm } from '../src/fiche/construire';
import type { Commune } from '../src/domaine/types';
import { carresAutour, couperExtrait, enBref, grilleLieux, meilleurs, adressePhoto, photoUtile } from './fiches-lib';

const commune: Commune = { code: '85004', nom: 'Angles', lat: 46.4078, lon: -1.4006, pop: 3115, dep: '85' };
const lieu = (id: number, km: number, tags: Record<string, string>): ElementOsm => ({ type: 'node', id, lat: commune.lat + km / 111.195, lon: commune.lon, tags: { name: `L${id}`, ...tags } });

it('coupe un long texte à la fin d’une phrase', () => {
  const texte = `${'Une phrase courte. '.repeat(80)}`;
  const coupe = couperExtrait(texte, 200);
  expect(coupe.length).toBeLessThanOrEqual(200);
  expect(coupe.endsWith('courte.')).toBe(true);
});

it('ne coupe pas après une abréviation ni une initiale', () => {
  expect(couperExtrait('Le village fut fondé par J. Martin en 1200 dans la vallée. Il est resté petit depuis.', 62)).toBe('Le village fut fondé par J. Martin en 1200 dans la vallée.');
  expect(couperExtrait('Elle date du XIe s. av. J.-C. selon les historiens de la région entière', 40)).toMatch(/…$/);
});

it('nettoie les espaces et les parenthèses vidées par l’extraction', () => {
  expect(couperExtrait('Angles ( ) est une  commune (, ) de Vendée .\n\nElle est belle.', 500)).toBe('Angles est une commune de Vendée. Elle est belle.');
});

it('garde les lieux dans les mêmes rayons que la collecte en direct', () => {
  const lieux = grilleLieux([
    lieu(1, 2, { amenity: 'restaurant' }), lieu(2, 4, { amenity: 'restaurant' }),
    lieu(3, 4, { tourism: 'hotel' }), lieu(4, 6, { tourism: 'hotel' }),
    lieu(5, 11, { tourism: 'museum' }), lieu(6, 13, { tourism: 'museum' }),
    lieu(7, 2, { historic: 'church' }), lieu(8, 4, { historic: 'church' }),
  ]).autour(commune);
  expect(lieux.map((l) => l.id).sort()).toEqual([1, 3, 5, 7]);
});

it('un même lieu présent dans deux carrés ne compte qu’une fois', () => {
  expect(grilleLieux([lieu(1, 1, { amenity: 'bar' }), lieu(1, 1, { amenity: 'bar' })]).autour(commune)).toHaveLength(1);
});

it('indique tous les carrés dont une commune dépend', () => {
  expect(carresAutour({ ...commune, lat: 46.95, lon: -1.02 }).sort()).toEqual(['46_-1', '46_-2', '47_-1', '47_-2']);
  expect(carresAutour({ ...commune, lat: 46.5, lon: -1.5 })).toEqual(['46_-2']);
});

it('en bref : valeurs propres, unités comprises, rien d’inventé', () => {
  expect(enBref({ code: '1', gentile: 'burgien', site: 'http://www.x.fr' }, [{ jLabel: 'Namur', paysLabel: 'Belgique' }, { jLabel: 'Q12' }], 2386, [198.4, 262]))
    .toEqual({ gentile: 'Burgien', superficieKm2: 23.9, altitudesM: [198, 262], site: 'http://www.x.fr/', jumelages: ['Namur (Belgique)'] });
  expect(enBref(undefined, [])).toBeUndefined();
  expect(enBref({ code: '1', site: 'javascript:alert(1)' }, [], undefined, [0, 88000])).toBeUndefined();
});

it('classe par notoriété décroissante', () => {
  expect(meilleurs([{ sl: '3', n: 'b' }, { sl: '53', n: 'a' }, { sl: '10', n: 'c' }], 2).map((x) => x.n)).toEqual(['a', 'c']);
});

it('écarte les blasons, logos et cartes : ce ne sont pas des photos de la commune', () => {
  const u = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/';
  expect(photoUtile(`${u}Angles_-_Eglise.jpg/960px-Angles_-_Eglise.jpg`)).toBe(true);
  for (const f of ['Blason_ville_fr_Angles.svg/960px-Blason_ville_fr_Angles.svg.png', 'Logo_Angles.png/960px-Logo_Angles.png', 'Map_commune_FR_insee_code_85004.png/960px-x.png', 'Coat_of_arms_of_X.jpg/960px-x.jpg'])
    expect(photoUtile(u + f)).toBe(false);
  // Wikimédia sert les vignettes depuis « thumb » et les originaux depuis « upload ».
  const v = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/12/Morisel_1.JPG/960px-Morisel_1.JPG';
  expect(photoUtile(v)).toBe(true);
  expect(photoUtile('https://thumb.wikimedia.org.exemple.fr/a.jpg')).toBe(false);
  expect(adressePhoto(`${v}?utm_source=fr.wikipedia.org`)).toBe(v);
  expect(photoUtile(null)).toBe(false);
});
