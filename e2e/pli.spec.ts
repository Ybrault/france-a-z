import { expect, test, type Page } from '@playwright/test';
import { simulerReseau } from './reseau';

/** iPhone Duo à demi ouvert, dans l'appli : deux pages de part et d'autre du pli. Rien à lire ni à toucher sur le pli. */
const DEBUT = 472;
const FIN = 513;
const ECRANS = ['/', '/depart', '/tirage', '/tirage#b', '/alphabet', '/fiche/44001', '/comment-ca-marche', '/mentions', '/confidentialite'];

test.use({ reducedMotion: 'reduce' });

async function preparer(page: Page, pli: 'livre' | 'table') {
  await page.setViewportSize(pli === 'livre' ? { width: 985, height: 693 } : { width: 693, height: 985 });
  await simulerReseau(page);
  await page.addInitScript(({ pli, DEBUT, FIN }) => {
    document.addEventListener('DOMContentLoaded', () => {
      const h = document.documentElement;
      h.classList.add('appli');
      h.dataset.pli = pli;
      h.style.setProperty('--pli-debut', `${DEBUT}px`);
      h.style.setProperty('--pli-fin', `${FIN}px`);
      h.style.setProperty('--bord-droit', '84px');
    });
    const commune = { code: '44001', nom: 'Abbaretz', lat: 47.55, lon: -1.53, pop: 2000, dep: '44' };
    const reglages = { rayonKm: 150, duree: 'weekend', transports: ['voiture'], minKm: 0 };
    const A = { commune, ecartees: [], relances: 0, reglages, rayonEffectifKm: 150, faite: location.hash === '#b' };
    localStorage.setItem('faz.defi', JSON.stringify({ version: 1, state: { depart: { lat: 47.2184, lon: -1.5536, libelle: 'Nantes' }, lettres: { A } } }));
  }, { pli, DEBUT, FIN });
}

/** Textes et commandes visibles qui touchent le pli ou débordent de l'écran. */
const surLePli = (page: Page, pli: 'livre' | 'table', selecteur: string) =>
  page.evaluate(({ pli, selecteur, DEBUT, FIN }) => {
    const liste: string[] = [];
    for (const e of document.querySelectorAll<HTMLElement>(selecteur)) {
      if (e.closest('.visuellement-cache, .maplibregl-map')) continue;
      const zone = document.createRange();
      zone.selectNodeContents(e);
      const r = e.matches('button, input, .bouton') ? e.getBoundingClientRect() : zone.getBoundingClientRect();
      if (r.width < 3 || r.height < 3) continue;
      const [a, b] = pli === 'livre' ? [r.left, r.right] : [r.top, r.bottom];
      if (a < FIN - 1 && b > DEBUT + 1) liste.push(`sur le pli : ${e.tagName} ${e.textContent?.slice(0, 30)}`);
    }
    if (document.documentElement.scrollWidth > innerWidth) liste.push('débordement horizontal');
    return liste;
  }, { pli, selecteur, DEBUT, FIN });

test('livre : aucun texte ni aucune commande sur le pli, sur tous les écrans', async ({ page }) => {
  await preparer(page, 'livre');
  for (const chemin of ECRANS) {
    await page.goto('about:blank');
    await page.goto(chemin);
    await expect(page.locator('h1, h2').first()).toBeAttached();
    if (chemin.startsWith('/fiche')) await expect(page.getByRole('navigation', { name: 'Chapitres de la fiche' })).toBeVisible();
    await page.waitForTimeout(150);
    expect(await surLePli(page, 'livre', 'a, button, input, h1, h2, p, li, label, legend'), chemin).toEqual([]);
  }
});

test('table : aucune commande sur le pli, la première action est sous les doigts', async ({ page }) => {
  await preparer(page, 'table');
  for (const chemin of ECRANS.slice(0, 6)) {
    await page.goto('about:blank');
    await page.goto(chemin);
    await expect(page.locator('h1, h2').first()).toBeAttached();
    if (chemin.startsWith('/fiche')) await expect(page.getByRole('navigation', { name: 'Chapitres de la fiche' })).toBeVisible();
    await page.waitForTimeout(150);
    expect(await surLePli(page, 'table', 'a, button, input, h1, h2'), chemin).toEqual([]);
  }
  await page.goto('about:blank');
  await page.goto('/');
  const action = (await page.locator('.accueil .bouton').first().boundingBox())!;
  expect(action.y).toBeGreaterThan(FIN);
  expect(action.y + action.height).toBeLessThan(985);
});

test('livre : sur l’accueil, la carte est en haut de la page droite et la vignette ne la cache pas', async ({ page }) => {
  await preparer(page, 'livre');
  await page.goto('/');
  const carte = (await page.locator('.accueil__carte').boundingBox())!;
  const vignette = (await page.locator('.accueil__vitrine').boundingBox())!;
  expect(carte.y).toBeLessThan(100);
  expect(vignette.y).toBeGreaterThanOrEqual(carte.y + carte.height);
  expect(vignette.y + vignette.height).toBeLessThanOrEqual(693);
});

test('livre : le sommaire mène au chapitre pendant que la couverture reste en place', async ({ page }) => {
  await preparer(page, 'livre');
  await page.goto('/fiche/44001');
  const sommaire = page.getByRole('navigation', { name: 'Chapitres de la fiche' });
  // La position se mesure une fois la fiche arrivée : le sommaire prend sa place sous le nom.
  await expect(sommaire).toBeVisible();
  await expect(sommaire.getByRole('button', { name: 'Bons plans partenaires' })).toHaveCount(0);
  const titre = page.getByRole('heading', { level: 1 });
  const avant = await titre.boundingBox();
  await sommaire.getByRole('button', { name: 'Où dormir' }).click();
  await expect(sommaire.getByRole('button', { name: 'Où dormir' })).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('heading', { name: 'Où dormir' })).toBeInViewport();
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
  expect((await titre.boundingBox())!.y).toBeCloseTo(avant!.y, 0);
});

test('livre : le bouton du tirage reste visible et chaque écran s’ouvre en haut', async ({ page }) => {
  await preparer(page, 'livre');
  await page.goto('/tirage#b');
  await expect(page.getByRole('button', { name: /Tirer ma commune/ })).toBeInViewport({ ratio: 1 });
  // La valeur d'un curseur tient sur une ligne, même quand elle s'allonge.
  const rayon = page.getByRole('slider', { name: 'Rayon' });
  await rayon.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await expect(page.locator('.reglages__valeur').first()).not.toHaveText('150 km');
  for (const valeur of await page.locator('.reglages__valeur').all()) expect((await valeur.boundingBox())!.height).toBeLessThan(45);
  await page.evaluate(() => scrollTo(0, 400));
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(50);
  await page.getByRole('link', { name: 'Mentions et sources' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Mentions et sources' })).toBeInViewport();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});
