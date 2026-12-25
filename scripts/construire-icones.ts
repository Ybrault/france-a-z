/** Fabrique les icônes de l'appli (PNG) à partir d'un dessin HTML, avec la police du site. Lancer : npm run donnees:icones */
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { JOUR, dessin, dessinSimple } from './dessin-icone';

const police = readFileSync('node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2').toString('base64');

const icone = (taille: number, contenu: string, { fond = JOUR.fond, echelle = 1, arrondi = 0 } = {}) => `<!doctype html><style>
@font-face { font-family: F; src: url(data:font/woff2;base64,${police}); font-weight: 100 900; }
body { margin: 0; } svg { display: block; }
</style><svg width="${taille}" height="${taille}" viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="${arrondi}" fill="${fond}"/>
<g transform="translate(512 512) scale(${echelle}) translate(-512 -512)">${contenu}</g></svg>`;
const dessinAppli = dessin(JOUR);

const navigateur = await chromium.launch();
for (const [nom, taille, html] of [
  // Même dessin sous l'ancien nom : Google et les favoris le demandent encore.
  ['favicon-48', 48, icone(48, dessinSimple, { arrondi: 190 })],
  ['onglet-48', 48, icone(48, dessinSimple, { arrondi: 190 })],
  ['onglet-96', 96, icone(96, dessinSimple, { arrondi: 190 })],
  ['icone-192', 192, icone(192, dessinAppli, { arrondi: 190 })],
  ['icone-512', 512, icone(512, dessinAppli, { arrondi: 190 })],
  // iOS arrondit lui-même ; Android rogne en rond la version « masque ».
  ['apple-touch-icon', 180, icone(180, dessinAppli)],
  ['icone-masque-512', 512, icone(512, dessinAppli, { echelle: 0.65 })],
] as const) {
  const page = await navigateur.newPage({ viewport: { width: taille, height: taille } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `public/icones/${nom}.png`, omitBackground: true });
  await page.close();
}
await navigateur.close();
console.log('Icônes écrites dans public/icones');
