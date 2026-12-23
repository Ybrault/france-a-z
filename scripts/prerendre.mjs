/** Après le build : écrit les pages en HTML lisible sans JavaScript, le plan du site et la page de repli. Voir src/prerendu.tsx. */
import { readFile, writeFile } from 'node:fs/promises';
import { PAGES, planDuSite, rendre } from '../node_modules/.prerendu/prerendu.js';

const modele = await readFile('dist/index.html', 'utf8');
// GitHub Pages sert 404.html pour les adresses dynamiques (/fiche/…) : l'application vide, qui gère la route.
await writeFile('dist/404.html', modele);
for (const page of PAGES) await writeFile(`dist/${page.fichier}`, rendre(modele, page));
await writeFile('dist/sitemap.xml', planDuSite());
