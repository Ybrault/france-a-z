import { mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { garderAnciens } from './garder-anciens';

const SITE = 'https://exemple.test/';
const LE_24 = new Date('2026-12-24T12:00:00Z');
const version = async (...noms: string[]) => {
  const dossier = await mkdtemp(`${tmpdir()}/anciens-`);
  for (const nom of noms) await writeFile(`${dossier}/${nom}`, `neuf ${nom}`);
  return dossier;
};
const enLigne = (fichiers: Record<string, string>) =>
  (async (url: string) => {
    const nom = new URL(url).pathname.replace('/assets/', '');
    return nom in fichiers ? new Response(fichiers[nom]) : new Response('', { status: 404 });
  }) as unknown as typeof fetch;
const lireListe = async (dossier: string) => JSON.parse(await readFile(`${dossier}/versions.json`, 'utf8')) as Record<string, string>;

it('garde les fichiers de la version en ligne, sans toucher aux nouveaux', async () => {
  const dossier = await version('index-NEUF1234.js', 'commun-AAAA1111.css');
  const hier = '2026-12-23T12:00:00.000Z';
  const liste = JSON.stringify({ 'index-VIEUX123.js': hier, 'commun-AAAA1111.css': hier });
  const bilan = await garderAnciens(SITE, dossier, LE_24, enLigne({ 'versions.json': liste, 'index-VIEUX123.js': 'vieux', 'commun-AAAA1111.css': 'vieux' }));
  expect(bilan).toEqual({ actuels: 2, gardes: ['index-VIEUX123.js'], perdus: [] });
  expect(await readFile(`${dossier}/index-VIEUX123.js`, 'utf8')).toBe('vieux');
  expect(await readFile(`${dossier}/commun-AAAA1111.css`, 'utf8')).toBe('neuf commun-AAAA1111.css');
  // L'ancien garde sa date : il partira bien au bout de sept jours, même avec une mise en ligne par jour.
  expect(await lireListe(dossier)).toEqual({ 'index-NEUF1234.js': LE_24.toISOString(), 'commun-AAAA1111.css': LE_24.toISOString(), 'index-VIEUX123.js': hier });
});

it('laisse partir les fichiers de plus de sept jours, et tout nom inattendu', async () => {
  const dossier = await version('index-NEUF1234.js');
  const liste = JSON.stringify({ 'index-VIEUX123.js': '2026-12-16T12:00:00.000Z', '../index-MECHANT1.js': LE_24.toISOString(), 'page.html': LE_24.toISOString() });
  const bilan = await garderAnciens(SITE, dossier, LE_24, enLigne({ 'versions.json': liste, 'index-VIEUX123.js': 'vieux' }));
  expect(bilan.gardes).toEqual([]);
  expect((await readdir(dossier)).sort()).toEqual(['index-NEUF1234.js', 'versions.json']);
});

it('première fois, sans liste : retrouve les anciens fichiers en partant de l’accueil', async () => {
  const dossier = await version('index-NEUF1234.js');
  const site = {
    '/': '<script src="/assets/index-VIEUX123.js"></script>',
    'index-VIEUX123.js': 'import("./Carte-VIEUX456.js"); "assets/style-VIEUX789.css"',
    'Carte-VIEUX456.js': 'import "./index-VIEUX123.js"; new Worker("ouvrier-VIEUX000.mjs")',
    'style-VIEUX789.css': 'src: url(/assets/police-VIEUXABC.woff2)',
    'ouvrier-VIEUX000.mjs': '',
    'police-VIEUXABC.woff2': 'police',
  };
  const { gardes, perdus } = await garderAnciens(SITE, dossier, LE_24, enLigne(site));
  expect(gardes.sort()).toEqual(Object.keys(site).slice(1).sort());
  expect(perdus).toEqual([]);
});

it('site en panne : la mise en ligne s’arrête au lieu de perdre les anciens fichiers', async () => {
  const dossier = await version('index-NEUF1234.js');
  const panne = (async () => new Response('', { status: 503 })) as unknown as typeof fetch;
  await expect(garderAnciens(SITE, dossier, LE_24, panne)).rejects.toThrow('503');
});
