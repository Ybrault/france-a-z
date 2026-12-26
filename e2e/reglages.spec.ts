import { expect, test } from '@playwright/test';
import { simulerReseau } from './reseau';

/** Débordements du texte réellement dessiné : la boîte de l'élément peut rester calée sur l'ancienne valeur (Safari). */
const debordements = () => {
  const panneau = document.querySelector('.tirage__panneau')!.getBoundingClientRect();
  return [...document.querySelectorAll('.reglages__champ')].flatMap((champ) => {
    const curseur = champ.querySelector('input[type="range"]')!.getBoundingClientRect();
    const valeur = champ.querySelector('.reglages__valeur')!;
    const etiquette = champ.querySelector('label')!;
    const cadre = (e: Element) => {
      const plage = document.createRange();
      plage.selectNodeContents(e);
      return plage.getBoundingClientRect();
    };
    const v = cadre(valeur);
    const l = cadre(etiquette);
    const texte = valeur.textContent;
    const fautes: string[] = [];
    // La place de la valeur ne suit pas son texte : iOS garderait l'ancienne largeur (défaut absent du Safari de Playwright).
    const boite = valeur.getBoundingClientRect().width;
    const vue = ((window as unknown as { largeurs?: Record<string, number> }).largeurs ??= {});
    if (Math.abs((vue[etiquette.textContent!] ??= boite) - boite) > 1) fautes.push(`la place de « ${etiquette.textContent} » dépend de son texte`);
    if (document.documentElement.scrollWidth > innerWidth) fautes.push(`« ${texte} » élargit la page`);
    if (v.right > curseur.right + 1.5) fautes.push(`« ${texte} » dépasse de ${Math.round(v.right - curseur.right)} px`);
    if (v.right > panneau.right) fautes.push(`« ${texte} » sort du panneau`);
    if (v.right < curseur.right - 6) fautes.push(`« ${texte} » n’est pas aligné à droite (${Math.round(curseur.right - v.right)} px)`);
    if (l.right > v.left && l.bottom > v.top && v.bottom > l.top) fautes.push(`« ${texte} » chevauche son étiquette`);
    if (innerWidth >= 360 && l.height > 2.6 * parseFloat(getComputedStyle(etiquette).fontSize) * 1.6) fautes.push(`« ${etiquette.textContent} » prend plus de deux lignes`);
    return fautes;
  });
};

for (const largeur of [null, 320, 360, 375, 402]) {
  test(`réglages : aucune valeur ne déborde, à tous les crans des curseurs${largeur ? ` (écran de ${largeur} px)` : ''}`, async ({ page }) => {
    if (largeur) await page.setViewportSize({ width: largeur, height: 700 });
    await simulerReseau(page);
    await page.addInitScript(() => {
      localStorage.setItem('faz.defi', JSON.stringify({ state: { depart: { lat: 48.8566, lon: 2.3522, libelle: 'Paris' }, lettres: {} }, version: 1 }));
    });
    await page.goto('/tirage');
    await expect(page.getByRole('button', { name: /Tirer ma commune/ })).toBeEnabled();
    await page.evaluate(() => document.fonts.ready);
    const fautes = new Set<string>();
    for (const nom of ['Rayon', 'Distance minimale', 'Taille de la commune']) {
      const curseur = page.getByRole('slider', { name: nom });
      const crans = Number(await curseur.getAttribute('max'));
      for (const cran of [...Array(crans + 1).keys(), 0, crans, Math.floor(crans / 2)]) {
        await curseur.fill(String(cran));
        await page.evaluate(() => new Promise((suite) => requestAnimationFrame(() => requestAnimationFrame(suite))));
        for (const faute of await page.evaluate(debordements)) fautes.add(faute);
      }
    }
    expect([...fautes]).toEqual([]);
  });
}
