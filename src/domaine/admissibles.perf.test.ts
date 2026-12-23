import { readFileSync } from 'node:fs';
import { communesAdmissibles } from './admissibles';
import type { Commune, Point, TupleCommune } from './types';

const lire = (f: string) => JSON.parse(readFileSync(`public/donnees/${f}`, 'utf8'));

it('lettre S réelle, train + avion, en moins de 50 ms', () => {
  const communes: Commune[] = (lire('communes/S.json') as TupleCommune[]).map(([code, nom, lat, lon, pop, dep]) => ({ code, nom, lat, lon, pop, dep }));
  const versPoints = (t: [number, number][]): Point[] => t.map(([lat, lon]) => ({ lat, lon }));
  const p = {
    communes, depart: { lat: 47.2184, lon: -1.5536 }, gares: versPoints(lire('gares.json')), aeroports: versPoints(lire('aeroports.json')),
    exclues: [], reglages: { rayonKm: null, duree: 'semaine' as const, transports: ['train' as const, 'avion' as const] },
  };
  communesAdmissibles(p); // échauffement
  const t0 = performance.now();
  const a = communesAdmissibles(p);
  const ms = performance.now() - t0;
  expect(a.communes.length).toBeGreaterThan(500);
  expect(a.communes.length).toBeLessThan(communes.length);
  expect(ms).toBeLessThan(50);
});
