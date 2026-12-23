/** Fabrique les icônes de l'appli (PNG) à partir d'un dessin HTML, avec la police du site. Lancer : npm run donnees:icones */
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const police = readFileSync('node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2').toString('base64');

// `marge` : part du dessin gardée au centre (les icônes « maskable » sont rognées par le système).
const page_ = (taille: number, marge: number) => `<!doctype html><style>
@font-face { font-family: F; src: url(data:font/woff2;base64,${police}); font-weight: 100 900; }
html, body { margin: 0; }
.i { width: ${taille}px; height: ${taille}px; background: #1d2b53; display: grid; place-items: center; position: relative; overflow: hidden; }
.a { font: 800 ${taille * 0.74 * marge}px/1 F; color: #fff9ee; transform: translateY(-4%); }
.p { position: absolute; width: ${taille * 0.2 * marge}px; aspect-ratio: 1; border-radius: 50%; background: #de2f47; box-shadow: 0 0 0 ${taille * 0.035 * marge}px #ffd23f;
     left: calc(50% + ${taille * 0.19 * marge}px); top: calc(50% - ${taille * 0.36 * marge}px); }
</style><div class="i"><span class="a">A</span><span class="p"></span></div>`;

const navigateur = await chromium.launch();
for (const [nom, taille, marge] of [['icone-192', 192, 1], ['icone-512', 512, 1], ['icone-masque-512', 512, 0.72], ['apple-touch-icon', 180, 0.9], ['favicon-48', 48, 1]] as const) {
  const page = await navigateur.newPage({ viewport: { width: taille, height: taille } });
  await page.setContent(page_(taille, marge));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `public/icones/${nom}.png` });
  await page.close();
}
await navigateur.close();
console.log('Icônes écrites dans public/icones');
