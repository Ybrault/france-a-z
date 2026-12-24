import { expect, test } from '@playwright/test';
import { simulerReseau } from './reseau';

for (const [largeur, hauteur] of [[320, 568], [393, 852], [852, 393], [768, 1024], [1440, 900]] as const) {
  test(`tirage en ${largeur} × ${hauteur} : le compte et la raison du tri se lisent, sans chevaucher le nom`, async ({ page }) => {
    await simulerReseau(page);
    await page.setViewportSize({ width: largeur, height: hauteur });
    await page.addInitScript(() => localStorage.setItem('faz.defi', JSON.stringify({ version: 1, state: { depart: { lat: 47.2184, lon: -1.5536, libelle: 'Nantes' }, lettres: {} } })));
    await page.goto('/tirage');
    await page.getByRole('button', { name: 'Tirer ma commune en A' }).click();
    await expect(page.locator('.animation[data-phase="defile"]')).toBeVisible();
    await expect(page.locator('.animation__compte')).toContainText(/en lice sur \d/);
    await expect(page.locator('.animation__tri')).toContainText('1\u202f000\u00a0habitants\u00a0ou\u00a0plus');
    const [nom, compte, passer] = await page.evaluate(() => ['.animation__nom', '.animation__compte', '.animation__passer'].map((s) => document.querySelector(s)!.getBoundingClientRect().toJSON() as DOMRect));
    expect(nom!.bottom).toBeLessThanOrEqual(compte!.top);
    expect(compte!.bottom).toBeLessThanOrEqual(passer!.top);
    if (process.env.CAPTURES) await page.waitForTimeout(700).then(() => page.screenshot({ path: `${process.env.CAPTURES}/tri-${largeur}.png` }));
  });
}
