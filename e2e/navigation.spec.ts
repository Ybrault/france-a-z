import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { simulerReseau } from './reseau';

test.use({ reducedMotion: 'reduce' });
const commune = { code: '44001', nom: 'Abbaretz', lat: 47.55, lon: -1.53, pop: 2000, dep: '44' };
const reglages = { rayonKm: 150, duree: 'weekend', transports: ['voiture'], minKm: 0 };
async function partie(page: Page) {
  await simulerReseau(page);
  await page.addInitScript((A) => {
    if (localStorage.getItem('faz.defi')) return;
    localStorage.setItem('faz.defi', JSON.stringify({ version: 1, state: { depart: { lat: 48.8566, lon: 2.3522, libelle: 'Paris' }, lettres: { A } } }));
  }, { commune, ecartees: [], relances: 0, reglages, rayonEffectifKm: 150, faite: false });
}
const retour = (page: Page) => page.getByRole('button', { name: 'Retour' });

test('retour ramène à l’écran d’où l’on vient', async ({ page }) => {
  await partie(page);
  await page.goto('/');
  await expect(retour(page)).toHaveCount(0);
  await page.getByRole('link', { name: 'Reprendre à la lettre A' }).click();
  await page.getByRole('link', { name: 'Découvrir la fiche' }).click();
  await expect(page).toHaveURL(/\/fiche\/44001$/);
  await retour(page).click();
  await expect(page).toHaveURL(/\/tirage$/);
  // Changer de départ ne laisse pas d'écran en double derrière soi.
  await page.getByRole('link', { name: /Changer$/ }).click();
  await page.getByRole('button', { name: 'Garder ce départ' }).click();
  await expect(page).toHaveURL(/\/tirage$/);
  await retour(page).click();
  await expect(page).toHaveURL(/\/$/);
});

test('arrivée directe sur un écran : retour remonte d’un cran, la marque mène à l’accueil', async ({ page }) => {
  await partie(page);
  await page.goto('/fiche/44001');
  await retour(page).click();
  await expect(page).toHaveURL(/\/alphabet$/);
  await page.getByRole('link', { name: 'ABCDétour, accueil' }).click();
  await expect(page).toHaveURL(/\/$/);
});

for (const largeur of [320, 402, 1280]) {
  test(`barre du haut à ${largeur} px : même place partout, rien dessous ni dessus`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 740 });
    await partie(page);
    for (const chemin of ['/depart', '/tirage', '/alphabet', '/fiche/44001', '/comment-ca-marche', '/mentions', '/confidentialite']) {
      await page.goto(chemin);
      await expect(page.locator('main h1')).toBeAttached();
      const defauts = await page.evaluate(() => {
        const liste: string[] = [];
        const boite = (s: string) => document.querySelector(s)?.getBoundingClientRect();
        const r = boite('.navigation__retour')!, m = boite('.menu__bouton')!, titre = boite('.navigation__marque, .tirage__entete .surtitre');
        if (r.top !== m.top || r.height !== m.height) liste.push('retour et menu désalignés');
        if (r.width < 43.5 || r.height < 43.5) liste.push('retour trop petit');
        const largeurPage = document.documentElement.clientWidth;
        if (Math.abs(r.left - (largeurPage - m.right)) > 1) liste.push('marges différentes');
        if (titre && (titre.left < r.right || titre.right > m.left)) liste.push('titre sur un bouton');
        if (titre && Math.abs((titre.left + titre.right) / 2 - largeurPage / 2) > 2) liste.push('titre décentré');
        for (const e of document.querySelectorAll('main h1:not(.visuellement-cache), main .surtitre, main p')) {
          const b = e.getBoundingClientRect();
          if (e.closest('.tirage__entete') || b.width === 0) continue;
          if (b.top < r.bottom && b.bottom > r.top && b.left < r.right && b.right > r.left) liste.push(`recouvre : ${e.textContent?.slice(0, 30)}`);
        }
        for (const e of document.querySelectorAll('.pastille span')) {
          if (e.scrollWidth > e.clientWidth || e.getBoundingClientRect().height > 60 || getComputedStyle(e).whiteSpace !== 'nowrap') liste.push(`pastille coupée : ${e.textContent}`);
        }
        return liste;
      });
      expect(defauts, chemin).toEqual([]);
    }
    const { violations } = await new AxeBuilder({ page }).include('.navigation').analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  });
}
