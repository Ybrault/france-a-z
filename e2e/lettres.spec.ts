import { expect, test, type Page } from '@playwright/test';
import { simulerReseau } from './reseau';

/**
 * Safari découpe un texte animé au bord de sa boîte, là où Chrome le laisse déborder.
 * On compare donc le dessin réel de chaque lettre à sa boîte : ce qui tient dedans n'est coupé par aucun navigateur.
 */
const mesurer = (page: Page, selecteur: string) =>
  page.locator(selecteur).first().evaluate(async (el: HTMLElement) => {
    await document.fonts.ready;
    const s = getComputedStyle(el);
    const taille = parseFloat(s.fontSize);
    const ctx = document.createElement('canvas').getContext('2d')!;
    const police = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    await document.fonts.load(police, 'ABC'); // `ready` seul peut répondre avant que l'italique soit demandée
    ctx.font = police;
    const origine = el.textContent;
    const defauts: string[] = [];
    for (const lettre of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
      el.textContent = lettre;
      const repere = document.createElement('span'); // vide : sa base est posée sur la ligne d'écriture
      repere.style.cssText = 'display:inline-block;width:0;height:0';
      el.prepend(repere);
      const { left: x, bottom: base } = repere.getBoundingClientRect();
      repere.remove();
      const m = ctx.measureText(lettre);
      const b = el.getBoundingClientRect();
      const cadre = el.closest('.tirage__carte')?.getBoundingClientRect() ?? b;
      const dehors = {
        gauche: Math.max(b.left, cadre.left) - (x - m.actualBoundingBoxLeft),
        haut: Math.max(b.top, cadre.top) - (base - m.actualBoundingBoxAscent),
        droite: x + m.actualBoundingBoxRight - Math.min(b.right, cadre.right),
        bas: base + m.actualBoundingBoxDescent - Math.min(b.bottom, cadre.bottom),
      };
      for (const [cote, d] of Object.entries(dehors)) if (d > 0.5) defauts.push(`${lettre} ${cote} ${(d / taille).toFixed(2)}em`);
    }
    el.textContent = origine;
    return defauts;
  });

const enregistrer = (page: Page, nom: string) =>
  page.addInitScript((n) => {
    const commune = { code: '44001', nom: n, lat: 47.55, lon: -1.53, pop: 2000, dep: '44' };
    const reglages = { rayonKm: 150, duree: 'weekend', transports: ['voiture'], minKm: 0 };
    const A = { commune, ecartees: [], relances: 0, reglages, rayonEffectifKm: 150, faite: false };
    localStorage.setItem('faz.defi', JSON.stringify({ version: 1, state: { depart: { lat: 47.2184, lon: -1.5536, libelle: 'Nantes' }, lettres: { A } } }));
  }, nom);

test.use({ reducedMotion: 'reduce' });

test('grande lettre du tirage et de la fiche : aucune des 26 n’est coupée', async ({ page }) => {
  await simulerReseau(page);
  await enregistrer(page, 'Abbaretz');
  await page.goto('/tirage');
  await expect(page.getByRole('status')).toBeVisible();
  await expect(async () => expect(await mesurer(page, '.tirage__lettre'), 'écran de tirage').toEqual([])).toPass({ timeout: 4000 }); // la police peut s'installer juste après l'affichage
  await page.goto('/fiche/44001');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(async () => expect(await mesurer(page, '.fiche__lettre'), 'fiche').toEqual([])).toPass({ timeout: 4000 }); // la police peut s'installer juste après l'affichage
});

for (const nom of ['Ballancourt-sur-Essonne', 'Saint-Remy-en-Bouzemont-Saint-Genest-et-Isson', 'Niederschaeffolsheim', 'Beaujeu-Saint-Vallier-Pierrejux-et-Quitteur']) {
  test(`nom long lisible en entier, sans flou : ${nom}`, async ({ page }) => {
    await simulerReseau(page);
    await enregistrer(page, nom);
    for (const [adresse, titre] of [['/tirage', '.resultat__nom'], ['/fiche/44001', '.fiche h1']]) {
      await page.goto(adresse);
      const nomAffiche = page.locator(titre);
      await expect(nomAffiche).toBeVisible();
      const defauts = await nomAffiche.evaluate(async (el) => {
        await document.fonts.ready;
        await Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished));
        const cadre = el.getBoundingClientRect();
        return [...el.querySelectorAll<HTMLElement>('.lettres__lettre')].filter((l) => {
          const b = l.getBoundingClientRect();
          return b.right > cadre.right + 1 || b.left < cadre.left - 1 || b.right > innerWidth || getComputedStyle(l).filter !== 'none';
        }).map((l) => l.textContent);
      });
      expect(defauts, adresse).toEqual([]);
    }
  });
}

for (const largeur of [320, 360, 390, 768, 900, 1024, 1440]) {
  test(`réglages du tirage : pastilles alignées et textes entiers à ${largeur} px`, async ({ page }) => {
    await simulerReseau(page);
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.addInitScript(() => localStorage.setItem('faz.defi', JSON.stringify({ version: 1, state: { depart: { lat: 47.2184, lon: -1.5536, libelle: 'Nantes' }, lettres: {} } })));
    await page.goto('/tirage');
    await expect(page.getByRole('checkbox', { name: 'Vélo' })).toBeVisible();
    const mesure = await page.evaluate(async () => {
      await document.fonts.ready;
      const pastilles = [...document.querySelectorAll<HTMLElement>('.pastille span')];
      const parLigne = [...document.querySelectorAll('.reglages__groupe')].map((g) => {
        const lignes = new Map<number, number>();
        for (const p of g.querySelectorAll('.pastille')) { const y = Math.round(p.getBoundingClientRect().top); lignes.set(y, (lignes.get(y) ?? 0) + 1); }
        return [...lignes.values()];
      });
      return {
        coupees: pastilles.filter((p) => p.scrollWidth > p.clientWidth || p.getBoundingClientRect().height > 60).map((p) => p.textContent),
        parLigne, deborde: document.documentElement.scrollWidth > innerWidth,
      };
    });
    expect(mesure.coupees).toEqual([]);
    expect(mesure.deborde).toBe(false);
    for (const lignes of mesure.parLigne) expect(new Set(lignes).size, `lignes inégales : ${lignes}`).toBe(1);
  });
}
