import { expect, test, type Page } from '@playwright/test';
import { simulerReseau } from './reseau';

/** En fin de page, rien ne doit rester posé sur les liens du bas : ni bouton flottant, ni couverture de fiche. */
test.use({ reducedMotion: 'reduce' });

const TAILLES = [
  { nom: 'petit téléphone', width: 320, height: 640 },
  { nom: 'téléphone', width: 402, height: 874 },
  { nom: 'ordinateur', width: 1280, height: 800 },
  { nom: 'appli téléphone', width: 402, height: 874, appli: true },
  { nom: 'iPad en largeur', width: 1180, height: 820, appli: true },
  { nom: 'iPad en hauteur', width: 820, height: 1180, appli: true },
  { nom: 'iPhone Duo ouvert', width: 985, height: 693, appli: true },
  { nom: 'iPhone Duo en livre', width: 985, height: 693, appli: true, pli: 'livre' },
  { nom: 'iPhone Duo en table', width: 693, height: 985, appli: true, pli: 'table' },
];

async function preparer(page: Page, t: (typeof TAILLES)[number], faite: boolean, nom = 'Abbaretz') {
  await page.setViewportSize(t);
  await simulerReseau(page);
  await page.addInitScript(({ t, faite, nom }) => {
    document.addEventListener('DOMContentLoaded', () => {
      const h = document.documentElement;
      if (t.appli) h.classList.add('appli');
      if (!t.pli) return;
      h.dataset.pli = t.pli;
      h.style.setProperty('--pli-debut', '472px');
      h.style.setProperty('--pli-fin', '513px');
    });
    const commune = { code: '44001', nom, lat: 47.55, lon: -1.53, pop: 2000, dep: '44' };
    const reglages = { rayonKm: 150, duree: 'weekend', transports: ['voiture'], minKm: 0 };
    const A = { commune, ecartees: [], relances: 0, reglages, rayonEffectifKm: 150, faite };
    localStorage.setItem('faz.defi', JSON.stringify({ version: 1, state: { depart: { lat: 47.2184, lon: -1.5536, libelle: 'Nantes' }, lettres: { A } } }));
  }, { t, faite, nom });
}

/** La gare et l'office de tourisme arrivent après la fiche et l'allongent : on ne mesure la fin qu'une fois tout en place. */
async function ficheComplete(page: Page) {
  await expect(page.getByText('Gare la plus proche')).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Office de tourisme/ })).toBeVisible();
}

const enBas = (page: Page) =>
  page.evaluate(async () => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const defauts: string[] = [];
    if (document.documentElement.scrollWidth > innerWidth) defauts.push('débordement horizontal');
    for (const e of document.querySelectorAll('.pied > *, .fiche__sources a, .fiche__annuler button, .fiche__action .bouton')) {
      const r = e.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) continue;
      for (const x of [r.left + 2, (r.left + r.right) / 2, r.right - 2]) {
        const dessus = document.elementFromPoint(x, (r.top + r.bottom) / 2);
        if (dessus && !e.contains(dessus) && !dessus.contains(e)) { defauts.push(`recouvert par ${dessus.className} : ${e.textContent}`); break; }
      }
    }
    return defauts;
  });

for (const t of TAILLES) {
  test(`${t.nom} : aucun élément posé sur le bas de page`, async ({ page }) => {
    await preparer(page, t, false);
    for (const chemin of ['/', '/depart', '/tirage', '/alphabet', '/comment-ca-marche', '/fiche/44001']) {
      await page.goto(chemin);
      await expect(page.locator('main h1, main h2').first()).toBeVisible();
      if (chemin.startsWith('/fiche')) await ficheComplete(page);
      expect(await enBas(page), chemin).toEqual([]);
    }
    // Pendant la lecture, l'action reste sous le pouce ; en fin de fiche, elle ne couvre rien.
    const action = page.getByRole('button', { name: 'J’ai fait la lettre A' });
    // Sur deux pages, la couverture reste en place : le bouton retour ne passe pas sur la lettre.
    const croise = await page.evaluate(() => {
      const [a, b] = ['.navigation__retour', '.fiche__lettre'].map((q) => document.querySelector(q)!.getBoundingClientRect());
      return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    });
    expect(croise, 'retour posé sur la lettre').toBe(false);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(action).toBeInViewport({ ratio: 1 });
    const debut = (await action.boundingBox())!;
    expect(t.height - debut.y - debut.height).toBeLessThan(40);
  });

  test(`${t.nom} : lettre cochée, l’annulation est lisible en fin de fiche`, async ({ page }) => {
    await preparer(page, t, true);
    await page.goto('/fiche/44001');
    await ficheComplete(page);
    expect(await enBas(page)).toEqual([]);
    await expect(page.getByRole('button', { name: 'Je ne l’ai pas encore faite' })).toBeInViewport({ ratio: 1 });
  });
}

// Couverture à gauche : nom, partage, chapitres et action tiennent sans rien couper, même avec un nom à rallonge.
for (const t of TAILLES.filter((x) => x.appli && x.width > 900)) {
  for (const nom of ['La Chapelle-des-Marais', 'Saint-Remy-en-Bouzemont-Saint-Genest-et-Isson']) {
    test(`${t.nom} : couverture entière avec ${nom}`, async ({ page }) => {
      await preparer(page, t, false, nom);
      await page.goto('/fiche/44001');
      await expect(page.getByRole('navigation', { name: 'Chapitres de la fiche' })).toBeVisible();
      const cache = await page.locator('.fiche__titre').evaluate((e) => e.scrollHeight - e.clientHeight);
      expect(cache, 'hauteur coupée').toBeLessThanOrEqual(1);
    });
  }
}
