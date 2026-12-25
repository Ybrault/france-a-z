/** Après le build : écrit les pages en HTML lisible sans JavaScript, le plan du site et la page de repli. Voir src/prerendu.tsx. */
import process from 'node:process';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { PAGES, pagesCommunes, planDuSite, rendre } from '../node_modules/.prerendu/prerendu.js';

const json = async (chemin) => JSON.parse(await readFile(`public/donnees/${chemin}`, 'utf8'));
const lister = (dossier) => readdir(`public/donnees/${dossier}`).then((l) => l.filter((f) => f.endsWith('.json')).map((f) => `${dossier}/${f}`), () => []);
const tous = async (dossier) => Promise.all((await lister(dossier)).map(json));
const points = async (fichier) => (await json(fichier)).map(([lat, lon, nom]) => ({ lat, lon, nom: nom ?? '' }));

const communes = (await tous('communes')).flat().map(([code, nom, lat, lon, pop, dep]) => ({ code, nom, lat, lon, pop, dep }));
const offices = new Map(await Promise.all((await lister('offices')).map(async (f) => [f.slice(8, -5), await json(f)])));
const publiques = pagesCommunes(communes, await tous('fiches'), await points('gares.json'), offices);

const [application, autonome] = await Promise.all(['dist/index.html', 'dist/commune.html'].map((f) => readFile(f, 'utf8')));
await rm('dist/commune.html'); // simple modèle, produit par ce build
await mkdir('dist/commune', { recursive: true });
// GitHub Pages sert 404.html pour les adresses dynamiques (/fiche/…) : l'application vide, qui gère la route.
await writeFile('dist/404.html', application);
for (const page of [...PAGES, ...publiques]) await writeFile(`dist/${page.fichier}`, rendre(page.autonome ? autonome : application, page));
await writeFile('dist/sitemap.xml', planDuSite([...PAGES, ...publiques]));
process.stdout.write(`${PAGES.length} pages et ${publiques.length} pages de communes écrites\n`);
