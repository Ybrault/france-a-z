/** Fabrique les icônes de l'appli (PNG) à partir d'un dessin HTML, avec la police du site. Lancer : npm run donnees:icones */
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const police = readFileSync('node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2').toString('base64');

/** La France, A dans la Manche et Z en Méditerranée, sans cacher ni la Bretagne ni la Corse. */
const contour = (JSON.parse(readFileSync('src/carte/departements.json', 'utf8')) as { d: string }[]).map((d) => d.d).join('');
const lettre = (l: string, x: number, y: number, couleur: string, corps = 370) =>
  `<text x="${x}" y="${y}" font-family="F" font-weight="850" font-size="${corps}" text-anchor="middle" fill="${couleur}" stroke="#1d2b53" stroke-width="40" stroke-linejoin="round" paint-order="stroke">${l}</text>`;
const territoire = `<path transform="translate(196 150) scale(.79)" d="${contour}" fill="#fff9ee" stroke="#fff9ee" stroke-width="5" stroke-linejoin="round"/>`;
const dessinAppli = `${territoire}${lettre('A', 196, 330, '#ffd23f')}${lettre('Z', 690, 1000, '#ff5a6e')}`;
/** Onglet du navigateur (16 à 32 pixels) : lettres agrandies, sinon illisibles. */
const dessinOnglet = `${territoire}${lettre('A', 240, 400, '#ffd23f', 490)}${lettre('Z', 665, 990, '#ff5a6e', 490)}`;
const icone = (taille: number, dessin: string, { echelle = 1, arrondi = 0 } = {}) => `<!doctype html><style>
@font-face { font-family: F; src: url(data:font/woff2;base64,${police}); font-weight: 100 900; }
body { margin: 0; } svg { display: block; }
</style><svg width="${taille}" height="${taille}" viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="${arrondi}" fill="#1d2b53"/>
<g transform="translate(512 512) scale(${echelle}) translate(-512 -512)">${dessin}</g></svg>`;

const navigateur = await chromium.launch();
for (const [nom, taille, html] of [
  // Même dessin sous l'ancien nom : Google et les favoris le demandent encore.
  ['favicon-48', 48, icone(48, dessinOnglet, { arrondi: 190 })],
  ['onglet-48', 48, icone(48, dessinOnglet, { arrondi: 190 })],
  ['onglet-96', 96, icone(96, dessinOnglet, { arrondi: 190 })],
  ['icone-192', 192, icone(192, dessinAppli, { arrondi: 190 })],
  ['icone-512', 512, icone(512, dessinAppli, { arrondi: 190 })],
  // iOS arrondit lui-même ; Android rogne en rond la version « masque ».
  ['apple-touch-icon', 180, icone(180, dessinAppli)],
  ['icone-masque-512', 512, icone(512, dessinAppli, { echelle: 0.68 })],
] as const) {
  const page = await navigateur.newPage({ viewport: { width: taille, height: taille } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `public/icones/${nom}.png`, omitBackground: true });
  await page.close();
}
await navigateur.close();
console.log('Icônes écrites dans public/icones');
