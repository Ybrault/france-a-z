import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { simulerReseau } from './reseau';

const erreursDe = (page: Page) => {
  const erreurs: string[] = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  page.on('console', (m) => {
    // Les requêtes coupées exprès (fond de carte) s'affichent comme des erreurs de chargement : ce ne sont pas des défauts du site.
    if (m.type() === 'error' && !/Failed to load resource|net::ERR_/.test(m.text())) erreurs.push(m.text());
  });
  return erreurs;
};

async function choisirNantes(page: Page) {
  await page.getByRole('combobox').fill('Nantes');
  await page.getByRole('option', { name: 'Nantes', exact: true }).click();
  await expect(page).toHaveURL(/\/tirage$/);
}

const tirer = (page: Page) => page.getByRole('button', { name: 'Tirer ma commune en A' }).click();
const resultat = (page: Page) => page.getByRole('status').filter({ hasText: 'Ta commune en A' });

test.describe('parcours complet, animations actives', () => {
  test('de l’accueil à la lettre B, puis rechargement', async ({ page }) => {
    const erreurs = erreursDe(page);
    const reseau = await simulerReseau(page);

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('26 lettres.');
    await page.getByRole('link', { name: 'Commencer mon alphabet' }).click();

    await expect(page.getByRole('heading', { name: 'D’où pars-tu ?' })).toBeVisible();
    await choisirNantes(page);

    await tirer(page);
    await page.getByRole('button', { name: 'Passer l’animation' }).click();
    await expect(resultat(page)).toBeVisible();
    await expect(resultat(page)).toContainText('km de Nantes');
    const commune = (await resultat(page).getByRole('heading').getAttribute('aria-label')) ?? (await resultat(page).getByRole('heading').innerText());
    expect(commune.trim().replace(/^(Les?|La|L’|L')\s*/i, '')).toMatch(/^[AÀÂÄ]/i);

    await page.getByRole('link', { name: 'Découvrir la fiche' }).click();
    await expect(page).toHaveURL(/\/fiche\//);
    await expect(page.getByText('Musée du parcours')).toBeVisible();
    await expect(page.getByText('Chez Simone')).toBeVisible();
    await expect(page.getByText('Hôtel de la Gare')).toBeVisible();
    await expect(page.getByText('Jeanne Exemple')).toBeVisible();
    await expect(page.getByText('Le Film du parcours')).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);

    await page.getByRole('button', { name: 'J’ai fait la lettre A' }).click();
    await expect(page).toHaveURL(/\/alphabet$/);
    await expect(page.getByText('1 lettre sur 26')).toBeVisible();
    await expect(page.getByRole('link', { name: /^A.*faite/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /^B.*à tirer/ })).toHaveAttribute('aria-current', 'step');

    await page.reload();
    await expect(page.getByText('1 lettre sur 26')).toBeVisible();
    await expect(page.getByRole('link', { name: /^A.*faite/ })).toBeVisible();

    expect(reseau.inattendues, 'aucun service extérieur non prévu').toEqual([]);
    expect(erreurs, 'aucune erreur dans la console').toEqual([]);
  });
});

test.describe('animations réduites', () => {
  test.use({ reducedMotion: 'reduce' });

  test('le résultat arrive en moins d’une seconde', async ({ page }) => {
    await simulerReseau(page);
    await page.goto('/depart');
    await choisirNantes(page);
    await tirer(page);
    await expect(resultat(page)).toBeVisible({ timeout: 1000 });
  });

  test('fiche préparée à l’avance : affichée sans interroger de service extérieur', async ({ page }) => {
    const reseau = await simulerReseau(page, { fichesPretes: true });
    await page.goto('/depart');
    await choisirNantes(page);
    await tirer(page);
    await page.getByRole('link', { name: 'Découvrir la fiche' }).click();
    await expect(page.getByText('Fiche préparée à l’avance.')).toBeVisible({ timeout: 1000 });
    await expect(page.getByRole('region', { name: 'En bref' })).toContainText('12,3 km²');
    await expect(page.getByText('Chez Simone')).toBeVisible();
    expect(reseau.collectes).toEqual([]);
  });

  test('deux relances, puis plus de bouton', async ({ page }) => {
    await simulerReseau(page);
    await page.goto('/depart');
    await choisirNantes(page);
    await tirer(page);
    await page.getByRole('button', { name: 'Relancer (reste 2)' }).click();
    await page.getByRole('button', { name: 'Relancer (reste 1)' }).click();
    await expect(resultat(page)).toBeVisible();
    await expect(page.getByRole('button', { name: /Relancer/ })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Découvrir la fiche' })).toBeVisible();
  });

  test('parcours entier au clavier', async ({ page }) => {
    await simulerReseau(page);
    await page.goto('/');
    await page.getByRole('link', { name: 'Commencer mon alphabet' }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('combobox').focus();
    await page.keyboard.type('Nantes');
    await expect(page.getByRole('option').first()).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/tirage$/);
    await expect(page.getByRole('button', { name: 'Tirer ma commune en A' })).toBeEnabled();
    await page.getByRole('button', { name: 'Tirer ma commune en A' }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('link', { name: 'Découvrir la fiche' }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'J’ai fait la lettre A' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText('1 lettre sur 26')).toBeVisible();
  });

  test('adresse inconnue : page introuvable avec retour', async ({ page }) => {
    await simulerReseau(page);
    await page.goto('/nimporte-quoi');
    await expect(page.getByRole('heading', { name: 'Page introuvable' })).toBeVisible();
    await page.getByRole('link', { name: 'Retour à l’accueil' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('26 lettres.');
  });

  for (const theme of ['clair', 'sombre'] as const) {
    test(`accessibilité des écrans, thème ${theme}`, async ({ page }) => {
      await simulerReseau(page);
      await page.addInitScript((t) => localStorage.setItem('faz.theme', t), theme);

      const controler = async (ecran: string) => {
        // Les apparitions en fondu faussent la mesure des contrastes : on attend qu'elles soient finies.
        await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))));
        const { violations } = await new AxeBuilder({ page }).analyze();
        const graves = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
        expect(graves.map((v) => `${v.id} : ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`), `écran ${ecran}`).toEqual([]);
      };

      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await controler('accueil');
      await page.goto('/mentions');
      await controler('mentions');
      await page.goto('/confidentialite');
      await controler('confidentialite');
      await page.goto('/comment-ca-marche');
      await controler('comment ça marche');
      await page.goto('/depart');
      await page.getByRole('combobox').fill('Nantes');
      await expect(page.getByRole('option').first()).toBeVisible();
      await controler('départ');
      await page.getByRole('option', { name: 'Nantes', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Tirer ma commune en A' })).toBeEnabled();
      await controler('réglages du tirage');
      await tirer(page);
      await expect(resultat(page)).toBeVisible();
      await controler('résultat du tirage');
      await page.getByRole('link', { name: 'Découvrir la fiche' }).click();
      await expect(page.getByText('Musée du parcours')).toBeVisible();
      await controler('fiche');
      await page.getByRole('button', { name: 'J’ai fait la lettre A' }).click();
      await expect(page.getByText('1 lettre sur 26')).toBeVisible();
      await controler('alphabet');
    });
  }
});

test('pages publiques des communes : liste, fiche, puis tirage', async ({ page }) => {
  await simulerReseau(page);
  const reponse = await page.goto('/communes');
  test.skip(reponse?.status() !== 200 || !(await page.locator('.communes__liste').count()), 'fiches préparées absentes');
  const premiere = page.locator('.communes__liste a').first();
  const nom = await premiere.innerText();
  await premiere.click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(nom.replace(/^Les? /, ''));
  await expect(page.getByRole('region', { name: 'Où manger' })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  await page.getByRole('link', { name: 'Tirer ma commune en A' }).click();
  await expect(page.getByRole('heading', { name: 'D’où pars-tu ?' })).toBeVisible();
});

test.describe('sans JavaScript (moteurs de recherche, robots des IA)', () => {
  test.use({ javaScriptEnabled: false });

  test('accueil, explications et mentions sont lisibles', async ({ page }) => {
    for (const [adresse, texte] of [['/', '26 destinations.'], ['/comment-ca-marche', 'Faut-il créer un compte ou payer ?'], ['/mentions', 'D’où viennent les informations'], ['/confidentialite', 'Ce qui reste sur ton appareil']]) {
      const reponse = await page.goto(adresse);
      expect(reponse?.status()).toBe(200);
      await expect(page.getByText(texte).first()).toBeVisible();
    }
  });
});

test('quitter la page pendant un chargement ne ramène pas en arrière', async ({ page }) => {
  await simulerReseau(page);
  await page.addInitScript(() => localStorage.setItem('faz.defi', JSON.stringify({ version: 1, state: { depart: { lat: 47.2184, lon: -1.5536, libelle: 'Nantes' }, lettres: {} } })));
  await page.route('**/assets/Tirage-*.js', () => {}); // ne répond jamais
  await page.goto('/tirage', { waitUntil: 'commit' });
  await page.waitForRequest('**/assets/Tirage-*.js');
  await page.goto('/mentions');
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/\/mentions$/);
});
