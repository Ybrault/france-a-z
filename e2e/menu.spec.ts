import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { simulerReseau } from './reseau';

test.use({ reducedMotion: 'reduce' });
const LONGUE = '128 bis rue du Faubourg-Saint-Honoré 75008 Paris';

for (const [largeur, theme] of [[320, 'clair'], [402, 'sombre'], [1280, 'clair']] as const) {
  test(`menu à ${largeur} px, thème ${theme} : entier à l’écran, lisible, sur tous les écrans`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 740 });
    await simulerReseau(page);
    await page.addInitScript(({ libelle, theme }) => {
      localStorage.setItem('faz.theme', theme);
      const commune = { code: '44001', nom: 'Abbaretz', lat: 47.55, lon: -1.53, pop: 2000, dep: '44' };
      const reglages = { rayonKm: 150, duree: 'weekend', transports: ['voiture'], minKm: 0 };
      const A = { commune, ecartees: [], relances: 0, reglages, rayonEffectifKm: 150, faite: false };
      localStorage.setItem('faz.defi', JSON.stringify({ version: 1, state: { depart: { lat: 48.8566, lon: 2.3522, libelle }, lettres: { A } } }));
    }, { libelle: LONGUE, theme });
    for (const chemin of ['/', '/depart', '/tirage', '/alphabet', '/fiche/44001', '/comment-ca-marche']) {
      await page.goto(chemin);
      // L'écran arrive à la demande et peut prendre le focus : on attend qu'il soit là.
      await expect(page.locator('main h1')).toBeVisible();
      const menu = page.getByRole('button', { name: 'Menu' });
      await expect(page.locator('.menu__panneau')).toBeHidden();
      await menu.click();
      const panneau = page.locator('.menu__panneau');
      await expect(panneau).toBeVisible();
      // Le panneau s'agrandit en s'ouvrant : on mesure une fois en place.
      await expect(panneau).toHaveCSS('transform', 'none');
      const defauts = await panneau.evaluate((e) => {
        const liste: string[] = [];
        const p = e.getBoundingClientRect();
        if (p.left < 0 || p.right > innerWidth || p.bottom > innerHeight) liste.push('le panneau sort de l’écran');
        if (document.documentElement.scrollWidth > innerWidth) liste.push('la page s’élargit');
        for (const c of e.querySelectorAll('a, button')) {
          const r = c.getBoundingClientRect();
          if (r.height < 43.5) liste.push(`trop petit pour le doigt : ${c.textContent}`);
          if (c.scrollWidth > c.clientWidth + 1) liste.push(`texte coupé : ${c.textContent}`);
          if (!c.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))) liste.push(`recouvert : ${c.textContent}`);
        }
        return liste;
      });
      expect(defauts, chemin).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(panneau).toBeHidden();
      // Et non toBeFocused : l'outil d'accessibilité ouvre un autre onglet, la fenêtre n'est plus active.
      expect(await menu.evaluate((e) => e === document.activeElement), `${chemin} : le focus revient au bouton`).toBe(true);
      await menu.click();
      await expect(panneau).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).include('.menu').analyze();
      expect(violations.map((v) => v.id), chemin).toEqual([]);
    }
  });
}

test('le menu ouvert pendant le chargement de l’écran ne se referme pas tout seul', async ({ page }) => {
  await simulerReseau(page);
  let laisserPasser = () => {};
  const attente = new Promise<void>((r) => { laisserPasser = r; });
  await page.route(/assets\/Depart-.*\.js/, async (route) => { await attente; await route.continue(); });
  await page.goto('/depart', { waitUntil: 'commit' });
  const panneau = page.locator('.menu__panneau');
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(panneau).toBeVisible();
  laisserPasser();
  await expect(page.getByRole('combobox')).toBeVisible();
  await page.waitForTimeout(400);
  await expect(panneau).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panneau).toBeHidden();
});

test('le menu se referme quand le clavier en sort', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari ne parcourt pas les liens avec Tab par défaut');
  await simulerReseau(page);
  await page.goto('/comment-ca-marche');
  const panneau = page.locator('.menu__panneau');
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.keyboard.press('Tab');
  await expect(panneau.getByRole('link', { name: 'Accueil' })).toBeFocused();
  await expect(panneau).toBeVisible();
  await panneau.getByRole('link', { name: 'Comment ça marche' }).focus();
  await expect(panneau).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(panneau).toBeHidden();
});
