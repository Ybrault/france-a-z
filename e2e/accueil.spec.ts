import { expect, test, type Page } from '@playwright/test';
import { simulerReseau } from './reseau';

/** Accueil du site et de l'appli : tout l'essentiel tient sur le premier écran, sans rien couper ni cacher. */
const TELEPHONES = [
  ['iPhone SE', 375, 667, 20, 0],
  ['iPhone 13 mini', 375, 812, 50, 34],
  ['iPhone 17 et 17 Pro', 402, 874, 62, 34],
  ['iPhone Air', 420, 912, 68, 34],
  ['iPhone 17 Pro Max', 440, 956, 62, 34],
] as const;

test.use({ reducedMotion: 'reduce' });

async function ouvrir(page: Page, largeur: number, hauteur: number, haut: number, bas: number, commence: boolean, appli = true) {
  await page.setViewportSize({ width: largeur, height: hauteur });
  await simulerReseau(page);
  await page.addInitScript(({ haut, bas, commence, appli }) => {
    document.addEventListener('DOMContentLoaded', () => {
      const h = document.documentElement;
      h.classList.toggle('appli', appli);
      h.style.setProperty('--bord-haut', `${haut}px`);
      h.style.setProperty('--bord-bas', `${bas}px`);
    });
    if (!commence) return;
    const commune = { code: '44001', nom: 'Abbaretz', lat: 47.55, lon: -1.53, pop: 2000, dep: '44' };
    const reglages = { rayonKm: 150, duree: 'weekend', transports: ['voiture'], minKm: 0 };
    const A = { commune, ecartees: [], relances: 0, reglages, rayonEffectifKm: 150, faite: true };
    localStorage.setItem('faz.defi', JSON.stringify({ version: 1, state: { depart: { lat: 47.2184, lon: -1.5536, libelle: 'Nantes' }, lettres: { A } } }));
  }, { haut, bas, commence, appli });
  await page.goto('/');
  await expect(page.locator('.accueil__carte svg')).toBeVisible();
  // Mesurer une fois l'apparition terminée : chaque élément arrive en glissant.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity));
}

for (const [nom, largeur, hauteur, haut, bas] of TELEPHONES) {
  test(`${nom} : titre, carte entière, vignette et bouton tiennent sur le premier écran`, async ({ page }) => {
    for (const commence of [false, true]) {
      await page.goto('about:blank');
      await ouvrir(page, largeur, hauteur, haut, bas, commence);
      const boite = async (s: string) => (await page.locator(s).first().boundingBox())!;
      const [marque, titre, carte, vignette, bouton, theme] = [
        await boite('.marque'), await boite('.accueil h1'), await boite('.accueil__carte .carte__fond'), await boite('.accueil__vitrine'),
        await boite('.accueil .bouton'), await boite('.bascule-theme'),
      ];
      const basDe = (b: { y: number; height: number }) => b.y + b.height;
      expect(marque.y, 'marque sous l’encoche').toBeGreaterThanOrEqual(haut);
      // La marque et le bouton clair ou sombre forment une seule barre.
      expect(Math.abs(marque.y + marque.height / 2 - (theme.y + theme.height / 2)), 'marque et bouton de thème alignés').toBeLessThanOrEqual(3);
      expect(carte.y, 'carte sous le titre').toBeGreaterThanOrEqual(basDe(titre));
      expect(carte.height, 'carte assez grande').toBeGreaterThan(hauteur * 0.24);
      await expect(page.locator('.accueil__vitrine'), 'vignette visible sans animation').toHaveCSS('opacity', '1');
      expect(await page.locator('.accueil__vitrine').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).b), 'vignette un peu penchée').toBeLessThan(-0.02);
      expect(vignette.y, 'la vignette ne cache pas la carte').toBeGreaterThanOrEqual(basDe(carte) - 2);
      // La vignette va avec la carte : elle ne descend pas se coller au bouton.
      expect(bouton.y - basDe(vignette), 'espace entre vignette et bouton').toBeGreaterThanOrEqual(hauteur > 850 ? 36 : 10);
      expect(bouton.y, 'le bouton ne cache pas la vignette').toBeGreaterThanOrEqual(basDe(vignette));
      expect(basDe(bouton), 'bouton au-dessus de la barre du bas').toBeLessThanOrEqual(hauteur - bas);
      expect(bouton.y, 'bouton sous le pouce').toBeGreaterThan(hauteur * 0.75);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'aucun débordement').toBe(true);
    }
  });
}

test('le texte de présentation et les trois étapes restent lisibles en faisant défiler', async ({ page }) => {
  await ouvrir(page, 402, 874, 62, 34, false);
  await page.locator('.accueil__etapes li').last().scrollIntoViewIfNeeded();
  await expect(page.locator('.accueil__promesse')).toBeVisible();
  await expect(page.locator('.accueil__etapes li').last()).toBeInViewport({ ratio: 1 });
});

for (const [nom, largeur, hauteur] of [['iPhone Duo déplié à plat', 951, 669], ['iPad 11 pouces', 834, 1210], ['iPad 13 pouces', 1032, 1376], ['iPad 13 pouces couché', 1376, 1032]] as const) {
  test(`${nom} : la vignette ne cache pas la carte et tout est visible sans défiler`, async ({ page }) => {
    await ouvrir(page, largeur, hauteur, 24, 20, false);
    const carte = (await page.locator('.accueil__carte .carte__fond').boundingBox())!;
    const vignette = (await page.locator('.accueil__vitrine').boundingBox())!;
    const dessous = vignette.y >= carte.y + carte.height - 2;
    const aCote = vignette.x + vignette.width <= carte.x + 2;
    expect(dessous || aCote, 'vignette à côté ou au-dessous de la carte').toBe(true);
    expect(carte.width, 'carte assez grande').toBeGreaterThan(300);
    for (const b of [carte, vignette, (await page.locator('.accueil .bouton').boundingBox())!]) expect(b.y + b.height).toBeLessThanOrEqual(hauteur);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'aucun débordement').toBe(true);
  });
}

/** Sur le site, la vignette cachait la moitié ouest de la France. */
test('site : la vignette ne cache jamais la carte, quelle que soit la fenêtre', async ({ page }) => {
  await ouvrir(page, 1280, 720, 0, 0, false, false);
  for (const [largeur, hauteur] of [[320, 568], [360, 640], [390, 664], [639, 900], [640, 900], [768, 1024], [899, 700], [900, 700], [1024, 768], [1280, 720], [1440, 900], [1880, 920], [2560, 1300]] as const) {
    await page.setViewportSize({ width: largeur, height: hauteur });
    const mesurer = () => page.evaluate(() => {
      const [c, v, b] = ['.accueil__carte .carte__fond', '.accueil__vitrine', '.accueil .bouton'].map((s) => document.querySelector(s)!.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect];
      return {
        libre: v.top >= c.bottom - 2 || v.right <= c.left + 2,
        entiere: v.left >= 0 && v.right <= innerWidth && c.left >= 0 && c.right <= innerWidth,
        visible: innerWidth < 900 || Math.max(c.bottom, v.bottom, b.bottom) <= innerHeight,
        deborde: document.documentElement.scrollWidth > innerWidth,
      };
    });
    await expect.poll(mesurer, { message: `${largeur} × ${hauteur}` }).toEqual({ libre: true, entiere: true, visible: true, deborde: false });
  }
});

for (const [largeur, hauteur] of [[320, 568], [390, 844], [768, 1024], [951, 669], [1280, 720], [1440, 900]] as const) {
  test(`site à ${largeur} × ${hauteur} : le badge App Store est entier et centré, juste au-dessus du pied de page`, async ({ page }) => {
    await ouvrir(page, largeur, hauteur, 0, 0, false, false);
    const lien = page.getByRole('link', { name: 'Télécharger ABCDétour dans l’App Store' });
    await expect(lien).toHaveAttribute('href', 'https://apps.apple.com/fr/app/id6851370643');
    await lien.scrollIntoViewIfNeeded();
    const image = lien.locator('img');
    await expect.poll(() => image.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0), { message: 'image chargée' }).toBe(true);
    const [b, contenu, pied] = [(await image.boundingBox())!, (await page.locator('main').boundingBox())!, (await page.locator('.pied').boundingBox())!];
    expect(b.height).toBeGreaterThanOrEqual(40);
    expect(b.width / b.height, 'badge non déformé').toBeCloseTo(126.5 / 40, 1);
    const ecran = await page.evaluate(() => document.documentElement.clientWidth);
    expect(Math.abs(b.x + b.width / 2 - ecran / 2), 'centré').toBeLessThanOrEqual(1);
    expect(b.y - (contenu.y + contenu.height), 'sous le contenu').toBeGreaterThanOrEqual(12);
    expect(pied.y - (b.y + b.height), 'au-dessus du pied de page').toBeGreaterThanOrEqual(0);
  });
}
