import { chercherAdresse } from './adresse';

vi.mock('./charger', () => ({
  chargerCommunes: vi.fn(async (l: string) =>
    l === 'N' ? [{ code: '44109', nom: 'Nantes', lat: 47.2184, lon: -1.5536, pop: 320000, dep: '44' }, { code: '54395', nom: 'Nancy', lat: 48.69, lon: 6.18, pop: 104000, dep: '54' }] : [],
  ),
}));

const reponse = (features: unknown[]) => new Response(JSON.stringify({ features }));
const f = (label: string, lon: number, lat: number) => ({ properties: { label }, geometry: { coordinates: [lon, lat] } });

it('interroge l’API Adresse', async () => {
  const fetchSimule = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => reponse([f('Nantes', -1.5536, 47.2184)]));
  vi.stubGlobal('fetch', fetchSimule);
  expect(await chercherAdresse('Nantes')).toEqual([{ libelle: 'Nantes', lat: 47.2184, lon: -1.5536 }]);
  expect(fetchSimule.mock.calls[0][0]).toBe('https://api-adresse.data.gouv.fr/search/?q=Nantes&limit=5');
});

it('moins de 3 caractères : aucun appel', async () => {
  const fetchSimule = vi.fn();
  vi.stubGlobal('fetch', fetchSimule);
  expect(await chercherAdresse('Na')).toEqual([]);
  expect(fetchSimule).not.toHaveBeenCalled();
});

it('écarte les résultats hors métropole', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => reponse([f('Saint-Denis, La Réunion', 55.45, -20.88), f('Saint-Denis', 2.35, 48.93)])));
  expect((await chercherAdresse('Saint-Denis')).map((r) => r.libelle)).toEqual(['Saint-Denis']);
});

it.each([
  ['erreur réseau', () => Promise.reject(new TypeError('réseau'))],
  ['erreur serveur', async () => new Response('', { status: 503 })],
])('%s : bascule sur les communes embarquées', async (_nom, impl) => {
  vi.stubGlobal('fetch', vi.fn(impl));
  expect(await chercherAdresse('nan')).toEqual([
    { libelle: 'Nantes (44)', lat: 47.2184, lon: -1.5536 },
    { libelle: 'Nancy (54)', lat: 48.69, lon: 6.18 },
  ]);
});

it('une recherche annulée ne bascule pas et ne renvoie rien', async () => {
  const controle = new AbortController();
  controle.abort();
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new DOMException('annulé', 'AbortError'))));
  expect(await chercherAdresse('Nantes', controle.signal)).toEqual([]);
});

it('API muette : repli sur les communes embarquées après 4 secondes', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', vi.fn((_: unknown, init?: RequestInit) => new Promise((_, rejeter) => init?.signal?.addEventListener('abort', () => rejeter(new DOMException('annulé', 'AbortError'))))));
  const attente = chercherAdresse('Nantes');
  await vi.advanceTimersByTimeAsync(4100);
  vi.useRealTimers();
  const lieux = await attente;
  expect(lieux.map((l) => l.libelle)).toContain('Nantes (44)');
});
