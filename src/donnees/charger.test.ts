import { chargerCommunes, viderCache } from './charger';

beforeEach(() => viderCache());

it('convertit les tuples en communes et mémorise par lettre', async () => {
  const fetchSimule = vi.fn<(url: string) => Promise<Response>>(async () => new Response(JSON.stringify([['49007', 'Angers', 47.47, -0.55, 157000, '49']])));
  vi.stubGlobal('fetch', fetchSimule);
  const a = await chargerCommunes('A');
  expect(a).toEqual([{ code: '49007', nom: 'Angers', lat: 47.47, lon: -0.55, pop: 157000, dep: '49' }]);
  await chargerCommunes('A');
  expect(fetchSimule).toHaveBeenCalledTimes(1);
  expect(String(fetchSimule.mock.calls[0][0])).toContain('/donnees/communes/A.json');
});

it('ne garde pas en mémoire un chargement raté', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 500 })));
  await expect(chargerCommunes('B')).rejects.toThrow();
  vi.stubGlobal('fetch', vi.fn(async () => new Response('[]')));
  await expect(chargerCommunes('B')).resolves.toEqual([]);
});
