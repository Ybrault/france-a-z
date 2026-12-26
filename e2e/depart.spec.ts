import { expect, test } from '@playwright/test';
import { simulerReseau } from './reseau';

test.use({ geolocation: { latitude: 48.8566, longitude: 2.3522 }, permissions: ['geolocation'], reducedMotion: 'reduce' });

const LONGUE = '128 bis rue du Faubourg-Saint-Honoré 75008 Paris';

test('après « Utiliser ma position », on change de départ depuis l’accueil, sans perdre ses réglages', async ({ page }) => {
  await simulerReseau(page);
  await page.goto('/depart');
  await page.getByRole('button', { name: 'Utiliser ma position' }).click();
  await expect(page).toHaveURL(/\/tirage$/);

  // On revient plus tard : l'accueil mène droit au tirage.
  await page.goto('/');
  await page.getByRole('link', { name: 'Commencer mon alphabet' }).click();
  await expect(page).toHaveURL(/\/tirage$/);
  await page.getByRole('radio', { name: 'Semaine' }).check({ force: true });
  await page.getByRole('slider', { name: 'Taille de la commune' }).fill('0');

  const changer = page.getByRole('link', { name: 'Départ ma position Changer' });
  await expect(changer).toBeVisible();
  await changer.click();
  await expect(page.getByText('Départ actuel')).toContainText('ma position');
  await expect(page.getByRole('combobox')).toHaveValue('');
  await page.getByRole('combobox').fill('Nantes');
  await page.getByRole('option', { name: 'Nantes', exact: true }).click();

  await expect(page).toHaveURL(/\/tirage$/);
  await expect(page.getByRole('link', { name: 'Départ Nantes Changer' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Semaine' })).toBeChecked();
  await expect(page.getByRole('slider', { name: 'Taille de la commune' })).toHaveValue('0');

  await page.getByRole('button', { name: 'Tirer ma commune en A' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Ta commune en A' })).toContainText('km de Nantes');
  await page.getByRole('link', { name: 'Départ Nantes Changer' }).click();
  await page.getByRole('button', { name: 'Garder ce départ' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Ta commune en A' })).toContainText('km de Nantes');

  // Du menu : effacer le départ ramène à la saisie, sans toucher aux lettres.
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Réinitialiser' }).click();
  await expect(page).toHaveURL(/\/depart$/);
  await expect(page.getByText('Départ actuel')).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('Départ actuel')).toHaveCount(0);
  await page.getByRole('combobox').fill('Nantes');
  await page.getByRole('option', { name: 'Nantes', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Ta commune en A' })).toBeVisible();
});

for (const largeur of [null, 320, 375]) {
  test(`une longue adresse de départ ne déborde pas${largeur ? ` (écran de ${largeur} px)` : ''}`, async ({ page }) => {
    if (largeur) await page.setViewportSize({ width: largeur, height: 700 });
    await simulerReseau(page);
    await page.addInitScript((libelle) => {
      localStorage.setItem('faz.defi', JSON.stringify({ state: { depart: { lat: 48.8566, lon: 2.3522, libelle }, lettres: {} }, version: 1 }));
    }, LONGUE);
    for (const chemin of ['/tirage', '/depart']) {
      await page.goto(chemin);
      const lien = chemin === '/tirage' ? page.getByRole('link', { name: /^Départ .* Changer$/ }) : page.getByRole('button', { name: 'Garder ce départ' });
      await expect(lien).toBeVisible();
      const { haut, droite, page: large } = await lien.evaluate((e) => {
        const c = e.getBoundingClientRect();
        return { haut: c.height, droite: c.right, page: document.documentElement.scrollWidth - innerWidth };
      });
      expect(large, `${chemin} : la page ne s’élargit pas`).toBeLessThanOrEqual(0);
      expect(droite).toBeLessThanOrEqual(page.viewportSize()!.width);
      expect(haut, 'assez haut pour le doigt').toBeGreaterThanOrEqual(43.5);
    }
  });
}
