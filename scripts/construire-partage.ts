/** Image affichée quand on partage le site (1200 × 630), avec la carte, les couleurs et les polices du site. Lancer : npm run donnees:partage */
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { projeter } from '../src/carte/projection';
import type { Point } from '../src/domaine/types';

const police = (nom: string) => readFileSync(`node_modules/@fontsource-variable/${nom}.woff2`).toString('base64');
const departements = JSON.parse(readFileSync('src/carte/departements.json', 'utf8')) as { d: string }[];
const vitrine = JSON.parse(readFileSync('src/donnees/vitrine.json', 'utf8')) as Record<string, (Point & { nom: string })[]>;
const TEINTES = ['#ffe8a3', '#bdeee2', '#ffcdc7', '#d2d8ff', '#dcf3b6'];

// Une ville par lettre, la plus éloignée des punaises déjà posées : les lettres restent lisibles.
const poses: { l: string; x: number; y: number }[] = [];
for (const [l, villes] of Object.entries(vitrine)) {
  const ecart = ([x, y]: [number, number]) => Math.min(...poses.map((p) => Math.hypot(p.x - x, p.y - y)), 2000);
  const [x, y] = villes.map(projeter).sort((a, b) => ecart(b) - ecart(a))[0]!;
  if (ecart([x, y]) > 58) poses.push({ l, x, y });
}
const punaise = ({ l, x, y }: { l: string; x: number; y: number }) =>
  `<g transform="translate(${x} ${y})"><path d="M0 0C-7-14-21-24-21-41a21 21 0 1 1 42 0C21-24 7-14 0 0Z" fill="#de2f47" stroke="#fff9ee" stroke-width="3"/><text y="-32" text-anchor="middle" font-family="F" font-weight="800" font-size="25" fill="#fff">${l}</text></g>`;

const html = `<!doctype html><html lang="fr"><style>
@font-face { font-family: F; src: url(data:font/woff2;base64,${police('fraunces/files/fraunces-latin-wght-normal')}); font-weight: 100 900; }
@font-face { font-family: F; font-style: italic; src: url(data:font/woff2;base64,${police('fraunces/files/fraunces-latin-wght-italic')}); font-weight: 100 900; }
@font-face { font-family: I; src: url(data:font/woff2;base64,${police('inter/files/inter-latin-wght-normal')}); font-weight: 100 900; }
body { margin: 0; width: 1200px; height: 630px; background: #fff9ee; color: #1d2b53; font-family: F; position: relative; overflow: hidden; }
p { margin: 0; white-space: nowrap; } b, i.d { color: #de2f47; } svg { position: absolute; right: 24px; top: 12px; }
.t { position: absolute; left: 64px; top: 58px; }
.m { font-size: 42px; font-weight: 750; } .h { font-size: 74px; font-weight: 700; line-height: 1.12; letter-spacing: -.02em; }
.a { margin-top: 22px; font-size: 38px; font-style: italic; font-weight: 500; } .c { margin-top: 26px; font: 400 27px/1.5 I; color: #55608a; }
.u { display: inline-block; margin-top: 34px; padding: 16px 34px; border-radius: 99px; background: #ffd23f; font-size: 32px; font-weight: 750; }
</style><div class="t"><p class="m">Abécé<i class="d">détour</i></p><p class="h" style="margin-top:30px"><b>26</b> lettres.</p><p class="h"><b>26</b> destinations.</p>
<p class="a">Découvre la France de A à Z.</p><p class="c">Une lettre, une commune tirée au sort.</p><p class="u">abecedetour.fr</p></div>
<svg width="606" height="606" viewBox="0 -60 1000 1060">${departements.map((d, i) => `<path d="${d.d}" fill="${TEINTES[(i * 3) % 5]}" stroke="#1d2b53" stroke-opacity=".35" stroke-width="1.2"/>`).join('')}${poses.sort((a, b) => a.y - b.y).map(punaise).join('')}</svg></html>`;

const navigateur = await chromium.launch();
const page = await navigateur.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: 'public/icones/partage.jpg', type: 'jpeg', quality: 88 });
await navigateur.close();
console.log(`Image de partage écrite, ${poses.length} lettres`);
