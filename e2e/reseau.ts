import type { Page } from '@playwright/test';

/** Remplace toutes les sources extérieures par des réponses fixes : le parcours ne dépend d'aucun service tiers. */
export async function simulerReseau(page: Page, { fichesPretes = false } = {}): Promise<{ inattendues: string[]; collectes: string[] }> {
  const inattendues: string[] = [];
  const collectes: string[] = [];
  page.on('request', (r) => {
    if (/wikidata|wikipedia|overpass/.test(new URL(r.url()).host)) collectes.push(r.url());
  });

  // Fiches préparées servies avec le site : absentes par défaut, pour exercer la collecte en direct.
  await page.route('**/donnees/fiches/*.json', (route) => {
    if (!fichesPretes) return route.fulfill({ status: 404, body: '' });
    const debut = /fiches\/(\w+)\.json/.exec(route.request().url())![1];
    const fiche = {
      p: 'Fiche préparée à l’avance.', b: { gentile: 'Testois', superficieKm2: 12.3, site: 'https://exemple.fr/' },
      m: [{ nom: 'Chez Simone', type: 'Restaurant', lat: 47.3, lon: -1.4 }],
    };
    return route.fulfill({ json: { v: '2026-12-23T12:00:00.000Z', f: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`${debut}${i}`, fiche])) } });
  });

  await page.route(/^https?:\/\/(?!localhost)/, (route) => {
    inattendues.push(route.request().url());
    return route.abort();
  });
  // Fond de carte détaillé : coupé, la carte de France reste affichée.
  await page.route('https://tiles.openfreemap.org/**', (route) => route.abort());

  await page.route('https://api-adresse.data.gouv.fr/search/**', (route) =>
    route.fulfill({
      json: {
        features: [
          { properties: { label: 'Nantes' }, geometry: { coordinates: [-1.5536, 47.2184] } },
          { properties: { label: 'Rue de Nantes 35000 Rennes' }, geometry: { coordinates: [-1.68, 48.1] } },
        ],
      },
    }),
  );

  await page.route('https://query.wikidata.org/sparql**', (route) => {
    const requete = new URL(route.request().url()).searchParams.get('query') ?? '';
    const bindings = requete.includes('schema:about')
      ? [{ article: { value: 'https://fr.wikipedia.org/wiki/Commune_de_test' } }]
      : requete.includes('wdt:P19')
        ? [{ pLabel: { value: 'Jeanne Exemple' }, pDescription: { value: 'navigatrice française' } }]
        : [{ fLabel: { value: 'Le Film du parcours' }, annee: { value: '1999' } }];
    return route.fulfill({ json: { results: { bindings } } });
  });

  await page.route('https://fr.wikipedia.org/api/rest_v1/page/summary/**', (route) =>
    route.fulfill({
      json: {
        extract: 'Commune de test, connue pour son marché et ses bords de Loire.',
        content_urls: { desktop: { page: 'https://fr.wikipedia.org/wiki/Commune_de_test' } },
      },
    }),
  );

  await page.route('https://overpass-api.de/api/interpreter', (route) =>
    route.fulfill({
      json: {
        elements: [
          { type: 'node', id: 1, lat: 47.3, lon: -1.4, tags: { name: 'Musée du parcours', tourism: 'museum' } },
          { type: 'node', id: 2, lat: 47.3, lon: -1.41, tags: { name: 'Château du test', historic: 'castle' } },
          { type: 'node', id: 3, lat: 47.3, lon: -1.42, tags: { name: 'Jardin des essais', leisure: 'park' } },
          { type: 'node', id: 4, lat: 47.3, lon: -1.43, tags: { name: 'Chez Simone', amenity: 'restaurant', cuisine: 'french' } },
          { type: 'node', id: 5, lat: 47.3, lon: -1.44, tags: { name: 'Hôtel de la Gare', tourism: 'hotel' } },
        ],
      },
    }),
  );

  return { inattendues, collectes };
}
