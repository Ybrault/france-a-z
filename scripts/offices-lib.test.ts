import type { Office } from '../src/donnees/offices';
import type { Commune } from '../src/domaine/types';
import { courriel, deDatatourisme, deOsm, lireCsv, rattacher, reunir, siteDe, telephone } from './offices-lib';

const angles: Commune = { code: '85004', nom: 'Angles', lat: 46.4078, lon: -1.4006, pop: 3115, dep: '85' };
const office = (plus: Partial<Office> = {}): Office => ({ nom: 'Office de Tourisme', lat: 46.408, lon: -1.4, ...plus });

it('téléphone : une seule écriture, rien si le numéro est incomplet ou étranger', () => {
  for (const t of ['+33 1 39 30 72 72', '+33 (0)1 39 30 72 72', '01.39.30.72.72', '0033139307272', '01 39 30 72 72 ; 06 00 00 00 00']) expect(telephone(t)).toBe('01 39 30 72 72');
  for (const t of ['+334 67446310 00', '3949', '+41 22 000 00 00', '', undefined]) expect(telephone(t)).toBeUndefined();
});

it('e-mail et site : adresses utilisables seulement, réseaux sociaux à défaut', () => {
  expect(courriel(' mailto:x')).toBeUndefined();
  expect(courriel('Accueil@Office.fr; autre@office.fr')).toBe('accueil@office.fr');
  expect(siteDe('#http://www.facebook.com/x/<>http://www.office.com/')).toBe('http://www.office.com/');
  expect(siteDe('#https://www.facebook.com/x/')).toBe('https://www.facebook.com/x/');
  expect(siteDe('#javascript:alert(1)')).toBeUndefined();
});

it('DATAtourisme : un office répété par producteur ne compte qu’une fois', () => {
  const l = ['OFFICE DE TOURISME DU SARTENAIS', 'core#LocalTouristOffice', '41.6', '8.9', ' 21 avenue X ', '20110#Propriano', '', 'A', '', '', '#http://a.fr/', '', '', 'id1'];
  expect(deDatatourisme([l, [...l.slice(0, 7), 'B', ...l.slice(8)]], new Map([['id1', { tel: '+33 4 95 76 01 49' }]]))).toEqual([
    { nom: 'Office de Tourisme du Sartenais', lat: 41.6, lon: 8.9, adresse: '21 avenue X', cp: '20110', ville: 'Propriano', tel: '04 95 76 01 49', site: 'http://a.fr/' },
  ]);
});

it('OpenStreetMap : complète les contacts, ajoute les absents, écarte ce qui n’est pas un office', () => {
  const noeud = (name: string, lat: number, tags = {}) => ({ type: 'node' as const, id: 1, lat, lon: -1.4, tags: { name, ...tags } });
  const osm = deOsm([noeud('Office de tourisme', 46.4085, { phone: '0251975612' }), noeud('Office de tourisme', 47), noeud('Vinci Autoroutes', 46.4), noeud('Panneau office tourisme', 46.4)]);
  expect(osm).toHaveLength(2);
  const r = reunir([office({ site: 'https://a.fr/' })], osm);
  expect(r).toHaveLength(2);
  expect(r[0]).toMatchObject({ site: 'https://a.fr/', tel: '02 51 97 56 12' });
});

it('rattachement : sur place d’abord, sinon le plus proche qui a un contact', () => {
  const voisin = office({ nom: 'Voisin', lat: 46.5, ville: 'Luçon', tel: '02 00 00 00 00' });
  const muet = office({ nom: 'Muet', lat: 46.45, ville: 'Ailleurs' });
  expect(rattacher([angles], [voisin, office({ ville: 'ANGLES', site: 'https://a.fr/' })]).get('85004')).toEqual([[expect.objectContaining({ ville: 'ANGLES' }), 0]]);
  expect(rattacher([angles], [voisin, muet]).get('85004')).toEqual([[voisin, 10]]);
  expect(rattacher([angles], []).size).toBe(0);
});

it('DATAtourisme : la famille « information » n’est gardée que si le nom est celui d’un office', () => {
  const ligne = (nom: string, i: number) => [nom, 'core#TouristInformationCenter', '46', '1', '', '85750#Angles', '', '', '', '', '', '', '', String(i)];
  const noms = ['Bureau de tourisme d’Angles', 'Point Info Tourisme', 'Syndicat d’initiative', 'Allassac Taxi', 'Mairie', 'Bordeaux Services Tourisme'];
  expect(deDatatourisme(noms.map(ligne), new Map()).map((o) => o.nom)).toEqual(noms.slice(0, 3));
});

it('rattachement : arrondissements, et adresse seule complétée par un office joignable', () => {
  const paris: Commune = { code: '75056', nom: 'Paris', lat: 48.8589, lon: 2.347, pop: 2e6, dep: '75' };
  const eiffel = office({ lat: 48.855, lon: 2.29, ville: 'Paris 15e Arrondissement', site: 'https://a.fr/' });
  expect(rattacher([paris], [eiffel]).get('75056')).toEqual([[eiffel, 0]]);
  const sansContact = office({ ville: 'Angles', adresse: '1 place' });
  const voisin = office({ lat: 46.5, ville: 'Luçon', tel: '02 00 00 00 00' });
  expect(rattacher([angles], [voisin, sansContact, office()]).get('85004')).toEqual([[sansContact, 0], [voisin, 10]]);
});

it('CSV : guillemets doublés, virgules et retours à la ligne, même coupés entre deux morceaux', async () => {
  async function* flux() { yield 'a,"b, ""x"'; yield '"\nsuite",c\n1,2,3'; }
  const l: string[][] = [];
  for await (const x of lireCsv(flux())) l.push(x);
  expect(l).toEqual([['a', 'b, "x"\nsuite', 'c'], ['1', '2', '3']]);
});
