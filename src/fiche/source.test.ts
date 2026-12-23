import type { Commune } from '../domaine/types';
import { CLE_CACHE, oublierFichesPretes, prechargerFiche, sourceFiches } from './source';

const commune: Commune = { code: '85004', nom: 'Angles', lat: 46.4078, lon: -1.4006, pop: 3115, dep: '85' };
const json = (corps: unknown) => new Response(JSON.stringify(corps));
const lie = (v: string) => ({ value: v });

const corps: string[] = [];
function simuler(pannes: { wikidata?: boolean; wikipedia?: boolean; osm?: boolean; osmUneFois?: boolean; osmRemarque?: boolean } = {}, pretes?: unknown) {
  oublierFichesPretes();
  const appels: string[] = [];
  corps.length = 0;
  let essaisOsm = 0;
  vi.stubGlobal('fetch', vi.fn(async (url: string | URL, init?: RequestInit) => {
    const u = String(url);
    appels.push(u);
    if (u.includes('/donnees/fiches/')) return pretes === undefined ? new Response('', { status: 404 }) : json(pretes);
    if (u.includes('query.wikidata.org')) {
      if (pannes.wikidata) throw new TypeError('réseau');
      const requete = decodeURIComponent(u);
      if (requete.includes('P915')) return json({ results: { bindings: [{ fLabel: lie('Le Film'), annee: lie('1998') }] } });
      if (requete.includes('P19')) return json({ results: { bindings: [{ pLabel: lie('Jeanne Martin'), pDescription: lie('peintre') }] } });
      return json({ results: { bindings: [{ article: lie('https://fr.wikipedia.org/wiki/Angles_(Vend%C3%A9e)') }] } });
    }
    if (u.includes('wikipedia.org')) {
      if (pannes.wikipedia) return new Response('', { status: 500 });
      return json({ extract: 'Angles est une commune.', content_urls: { desktop: { page: 'https://fr.wikipedia.org/wiki/Angles_(Vend%C3%A9e)' } }, thumbnail: { source: 'https://upload.wikimedia.org/a.jpg' } });
    }
    if (u.includes('overpass')) {
      essaisOsm += 1;
      corps.push(String(init?.body ?? ''));
      if (pannes.osmRemarque) return json({ remark: 'runtime error: Query timed out', elements: [] });
      if (pannes.osm || (pannes.osmUneFois && essaisOsm === 1)) return new Response('<html>erreur</html>', { status: 504 });
      return json({ elements: [{ type: 'node', id: 1, lat: 46.408, lon: -1.4, tags: { amenity: 'restaurant', name: 'Auberge de Moricq' } }] });
    }
    throw new Error(`appel inattendu : ${u}`);
  }));
  return appels;
}

it('assemble Wikipédia, Wikidata et OpenStreetMap', async () => {
  simuler();
  const f = await sourceFiches.obtenir(commune);
  expect(f.presentation).toBe('Angles est une commune.');
  expect(f.personnalites).toEqual([{ nom: 'Jeanne Martin', role: 'peintre' }]);
  expect(f.tournages).toEqual([{ titre: 'Le Film', annee: 1998 }]);
  expect(f.manger[0].nom).toBe('Auberge de Moricq');
  expect(f.manquantes).toEqual([]);
});

it('commune déjà sortie : aucun nouvel appel', async () => {
  simuler();
  await sourceFiches.obtenir(commune);
  const appels = simuler();
  const f = await sourceFiches.obtenir(commune);
  expect(appels.filter((u) => u.startsWith('http'))).toEqual([]);
  expect(f.manger[0].nom).toBe('Auberge de Moricq');
});

it('une source en panne : fiche partielle, source signalée, pas mise en cache', async () => {
  simuler({ osm: true });
  const f = await sourceFiches.obtenir(commune);
  expect(f.presentation).toBe('Angles est une commune.');
  expect(f.manger).toEqual([]);
  expect(f.manquantes).toEqual(['OpenStreetMap']);
  expect(localStorage.getItem(CLE_CACHE + commune.code)).toBeNull();
});

it('toutes les sources en panne : fiche vide, jamais d’exception', async () => {
  simuler({ wikidata: true, wikipedia: true, osm: true });
  const f = await sourceFiches.obtenir(commune);
  expect(f.manquantes).toEqual(['Wikidata', 'Wikipédia', 'OpenStreetMap']);
  expect(f.aFaire).toEqual([]);
});

it('cache abîmé ou trop ancien : ignoré', async () => {
  localStorage.setItem(CLE_CACHE + commune.code, '{oups');
  simuler();
  expect((await sourceFiches.obtenir(commune)).manger).toHaveLength(1);
  const vieux = { ...(JSON.parse(localStorage.getItem(CLE_CACHE + commune.code)!)), verifieeLe: '2020-01-01T00:00:00.000Z' };
  localStorage.setItem(CLE_CACHE + commune.code, JSON.stringify(vieux));
  const appels = simuler();
  await sourceFiches.obtenir(commune);
  expect(appels.length).toBeGreaterThan(0);
});

it('n’envoie que le code INSEE et les coordonnées de la commune', async () => {
  const appels = simuler();
  await sourceFiches.obtenir(commune);
  expect(appels.filter((u) => u.startsWith('http')).every((u) => /query\.wikidata\.org|fr\.wikipedia\.org|overpass-api\.de/.test(u))).toBe(true);
});

it('OpenStreetMap en panne une fois : second essai, fiche complète', async () => {
  const appels = simuler({ osmUneFois: true });
  const f = await sourceFiches.obtenir(commune);
  expect(appels.filter((u) => u.includes('overpass'))).toHaveLength(2);
  expect(f.manger[0].nom).toBe('Auberge de Moricq');
  expect(f.manquantes).toEqual([]);
});

it('chaque famille de lieux a sa propre limite : les restaurants ne chassent pas les sites à voir', async () => {
  simuler();
  await sourceFiches.obtenir(commune);
  const requete = new URLSearchParams(corps[0]).get('data') ?? '';
  expect(requete.match(/out center tags \d+;/g)).toHaveLength(4);
});

it('Overpass répond « délai dépassé » avec une liste vide : traité comme une panne, pas comme « aucune adresse »', async () => {
  simuler({ osmRemarque: true });
  const f = await sourceFiches.obtenir(commune);
  expect(f.manquantes).toEqual(['OpenStreetMap']);
  expect(localStorage.getItem(CLE_CACHE + commune.code)).toBeNull();
});

const pretes = { v: '2026-12-23T12:00:00.000Z', f: { '85004': { p: 'Fiche prête.', m: [{ nom: 'Auberge prête', type: 'Restaurant', lat: 46.4, lon: -1.4 }] } } };

it('fiche préparée à l’avance : affichée sans interroger aucun service extérieur', async () => {
  const appels = simuler({}, pretes);
  const f = await sourceFiches.obtenir(commune);
  expect(f).toMatchObject({ code: '85004', presentation: 'Fiche prête.', verifieeLe: pretes.v, manquantes: [] });
  expect(f.manger[0].nom).toBe('Auberge prête');
  expect(appels).toEqual([expect.stringContaining('donnees/fiches/8500.json')]);
});

it('commune absente du fichier préparé, ou fichier abîmé : collecte en direct', async () => {
  simuler({}, { v: pretes.v, f: {} });
  expect((await sourceFiches.obtenir(commune)).presentation).toBe('Angles est une commune.');
  localStorage.clear();
  simuler({}, '<html>');
  expect((await sourceFiches.obtenir(commune)).presentation).toBe('Angles est une commune.');
});

it('préchargement au tirage : la fiche n’est pas demandée deux fois', async () => {
  const appels = simuler({}, pretes);
  prechargerFiche(commune);
  await sourceFiches.obtenir(commune);
  expect(appels).toHaveLength(1);
});

it('appli hors connexion : une fiche déjà lue reste lisible, même ancienne', async () => {
  vi.stubEnv('VITE_APPLI', 'oui');
  try {
    simuler({}, { v: '2026-01-02', f: { '85004': { p: 'Angles, port du marais.' } } });
    await sourceFiches.obtenir(commune);
    simuler({ wikidata: true, osm: true });
    expect((await sourceFiches.obtenir(commune)).presentation).toBe('Angles, port du marais.');
  } finally {
    vi.unstubAllEnvs();
  }
});
