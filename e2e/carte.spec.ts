import { expect, test } from '@playwright/test';
import { simulerReseau } from './reseau';

test.use({ reducedMotion: 'reduce' });

test('carte détaillée : la commune tirée est au centre de la carte', async ({ page }) => {
  await simulerReseau(page);
  // Fond de carte vide mais valide : seule la mise en place de la carte compte ici.
  await page.route('https://tiles.openfreemap.org/styles/**', (route) => route.fulfill({ json: { version: 8, sources: {}, layers: [] } }));
  await page.addInitScript(() => {
    const commune = { code: '44001', nom: 'Abbaretz', lat: 47.55, lon: -1.53, pop: 2000, dep: '44' };
    const reglages = { rayonKm: 150, duree: 'weekend', transports: ['voiture'], minKm: 0 };
    const A = { commune, ecartees: [], relances: 0, reglages, rayonEffectifKm: 150, faite: false };
    localStorage.setItem('faz.defi', JSON.stringify({ version: 1, state: { depart: { lat: 47.2184, lon: -1.5536, libelle: 'Nantes' }, lettres: { A } } }));
  });
  await page.goto('/tirage');
  await expect(page.locator('.carte-locale--prete')).toBeVisible();
  await expect(page.locator('.carte-locale')).not.toContainText(/use |map|toggle/i); // MapLibre parle anglais par défaut
  await expect(page.locator('.carte-locale [aria-label="Map"]')).toHaveCount(0);
  await expect(async () => {
    const carte = (await page.locator('.carte-locale').boundingBox())!;
    const punaise = (await page.locator('.carte-locale__punaise').boundingBox())!;
    expect(Math.abs(punaise.x + punaise.width / 2 - (carte.x + carte.width / 2))).toBeLessThan(4);
    // La pointe touche le centre : elle est 14 px sous la tête.
    expect(Math.abs(punaise.y + punaise.height + 14 - (carte.y + carte.height / 2))).toBeLessThan(4);
  }).toPass({ timeout: 5000 });
});

for (const [largeur, hauteur] of [[951, 669], [1024, 768], [1280, 720], [1440, 900], [1880, 920]] as const) {
  test(`réglages du tirage à ${largeur} × ${hauteur} : carte entière et bouton visibles sans défiler`, async ({ page }) => {
    await simulerReseau(page);
    await page.addInitScript(() => {
      localStorage.setItem('faz.defi', JSON.stringify({ version: 1, state: { depart: { lat: 47.2184, lon: -1.5536, libelle: 'Nantes' }, lettres: {} } }));
    });
    await page.setViewportSize({ width: largeur, height: hauteur });
    await page.goto('/tirage');
    await expect(page.getByRole('button', { name: /Tirer ma commune/ })).toBeInViewport({ ratio: 1 });
    await expect.poll(async () => {
      const b = (await page.locator('.tirage__carte .carte__fond').boundingBox())!;
      return b.y >= 0 && b.y + b.height <= hauteur;
    }).toBe(true);
  });
}

test('punaise tout au nord : sa tête n’est pas coupée par le cadre de la carte', async ({ page }) => {
  await simulerReseau(page);
  await page.addInitScript(() => {
    const commune = { code: '59183', nom: 'Dunkerque', lat: 51.035, lon: 2.377, pop: 86000, dep: '59' };
    const reglages = { rayonKm: 600, duree: 'libre', transports: ['voiture'], minKm: 0 };
    const D = { commune, ecartees: [], relances: 0, reglages, rayonEffectifKm: 600, faite: true };
    localStorage.setItem('faz.defi', JSON.stringify({ version: 1, state: { depart: { lat: 47.2184, lon: -1.5536, libelle: 'Nantes' }, lettres: { D } } }));
  });
  await page.goto('/alphabet');
  const carte = page.locator('.alphabet__carte .carte');
  const tete = (await carte.locator('.carte__punaise-corps').first().boundingBox())!;
  const cadre = (await carte.boundingBox())!;
  // Elle dépasse bien du cadre : la carte doit donc laisser voir ce qui déborde.
  expect(tete.y).toBeLessThan(cadre.y);
  await expect(carte).toHaveCSS('overflow', 'visible');
});

test('iPhone Duo ouvert : aucun réglage ne dépasse sous le bouton de tirage', async ({ page }) => {
  await page.setViewportSize({ width: 951, height: 669 });
  await page.addInitScript(() => localStorage.setItem('faz.defi', JSON.stringify({ state: { depart: { lat: 47.2184, lon: -1.5536, libelle: 'Nantes' }, lettres: {} }, version: 1 })));
  await page.goto('/tirage');
  const bouton = page.getByRole('button', { name: /Tirer ma commune/ });
  await expect(bouton).toBeInViewport({ ratio: 1 });
  await expect.poll(() => bouton.evaluate((b) => {
    const r = b.getBoundingClientRect();
    return [0.1, 0.5, 0.9].every((x) => document.elementFromPoint(r.left + r.width * x, (r.bottom + innerHeight) / 2)?.closest('.reglages__action'));
  })).toBe(true);
});
