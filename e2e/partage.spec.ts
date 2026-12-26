import { expect, test } from '@playwright/test';
import { simulerReseau } from './reseau';

for (const largeur of [320, 1280]) {
  test(`partager depuis la fiche à ${largeur} px, sans feuille de partage : le message est copié et le bouton le dit`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 740 });
    await simulerReseau(page);
    await page.addInitScript(() => {
      const commune = { code: '44001', nom: 'Abbaretz', lat: 47.55, lon: -1.53, pop: 2000, dep: '44' };
      const reglages = { rayonKm: 150, duree: 'weekend', transports: ['voiture'], minKm: 0 };
      const A = { commune, ecartees: [], relances: 0, reglages, rayonEffectifKm: 150, faite: false };
      localStorage.setItem('faz.defi', JSON.stringify({ version: 1, state: { depart: { lat: 48.8566, lon: 2.3522, libelle: 'Paris' }, lettres: { A } } }));
      Object.defineProperty(navigator, 'share', { value: undefined });
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t: string) => { document.documentElement.dataset.copie = t; } } });
    });
    await page.goto('/fiche/44001');
    await page.getByRole('button', { name: 'Partager' }).click();
    const bouton = page.getByRole('button', { name: 'Message copié, à coller où tu veux' });
    await expect(bouton).toBeVisible();
    expect(await bouton.evaluate((e) => e.scrollWidth <= e.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const copie = await page.evaluate(() => document.documentElement.dataset.copie);
    expect(copie).toBe('Ma lettre A : Abbaretz (Loire-Atlantique). Et toi, où le hasard t’emmène ? https://abcdetour.fr');
    await expect(page.getByRole('button', { name: 'Partager' })).toBeVisible();
    await expect(page.getByText(/bientôt|partenaires/i)).toHaveCount(0);
  });
}
