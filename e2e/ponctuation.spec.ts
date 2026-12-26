import { expect, test } from '@playwright/test';
import { simulerReseau } from './reseau';

/** Aucune ligne ne commence par une ponctuation, sur aucun écran et à aucune largeur. */
const LARGEURS = [320, 360, 375, 390, 402, 440, 487, 668, 768, 950, 1280];
const PAGES = ['/', '/depart', '/tirage', '/alphabet', '/fiche/44001', '/comment-ca-marche', '/mentions', '/confidentialite', '/nulle-part'];

test.use({ reducedMotion: 'reduce' });

for (const appli of [false, true]) {
  test(`${appli ? 'appli' : 'site'} : aucune ligne ne commence par « ? », « : », « ! », « » » ou une unité`, async ({ page }) => {
    await simulerReseau(page);
    await page.addInitScript((appli) => {
      if (appli) document.addEventListener('DOMContentLoaded', () => document.documentElement.classList.add('appli'));
      const commune = { code: '44001', nom: 'Abbaretz', lat: 47.55, lon: -1.53, pop: 2000, dep: '44' };
      const reglages = { rayonKm: 150, duree: 'weekend', transports: ['voiture'], minKm: 0 };
      const A = { commune, ecartees: [], relances: 0, reglages, rayonEffectifKm: 150, faite: true };
      localStorage.setItem('faz.defi', JSON.stringify({ version: 1, state: { depart: { lat: 47.2184, lon: -1.5536, libelle: 'Nantes' }, lettres: { A } } }));
    }, appli);
    for (const chemin of PAGES) {
      await page.goto(chemin);
      await expect(page.locator('h1, h2').first()).toBeAttached();
      await page.waitForTimeout(150);
      for (const width of LARGEURS) {
        await page.setViewportSize({ width, height: 850 });
        const orphelines = await page.evaluate(() => {
          const liste: string[] = [];
          const textes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          const zone = document.createRange();
          const rang = (n: Node, i: number) => {
            zone.setStart(n, i);
            zone.setEnd(n, i + 1);
            return zone.getClientRects()[0];
          };
          let precedent: Node | null = null;
          for (let n = textes.nextNode(); n; n = textes.nextNode()) {
            const t = n.nodeValue!;
            if (n.parentElement!.closest('script, style, svg')) continue;
            // Un nombre et son unité ne se séparent pas, même écrits dans deux nœuds de texte (« 666 / km »).
            const fin = precedent?.nodeValue ?? '';
            if (precedent && /\d$/.test(fin) && /^[ \u00a0]km(?!\p{L})/u.test(t)) {
              const [nombre, unite] = [rang(precedent, fin.length - 1), rang(n, 1)];
              if (nombre && unite && unite.top > nombre.bottom - 2) liste.push(`${fin}${t.slice(0, 6)}`);
            }
            precedent = n;
            for (const m of t.matchAll(/(\S)[ \u00a0\u202f]([?!:;»·])/g)) {
              const [avant, signe] = [rang(n, m.index), rang(n, m.index + 2)];
              if (avant && signe && signe.top > avant.bottom - 2) liste.push(t.slice(Math.max(0, m.index - 25), m.index + 4));
            }
          }
          return liste;
        });
        expect(orphelines, `${chemin} à ${width} px`).toEqual([]);
      }
    }
  });
}

for (const appli of [false, true]) {
  test(`${appli ? 'appli' : 'site'} : la première question de l’accueil tient sur une ligne`, async ({ page }) => {
    await simulerReseau(page);
    await page.addInitScript((appli) => {
      if (appli) document.addEventListener('DOMContentLoaded', () => document.documentElement.classList.add('appli'));
    }, appli);
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    // Le second nombre : bande réservée à droite (heure et batterie), comme sur l'iPhone Duo fermé.
    const ecrans = [...[350, 360, 375, 384, 390, 393, 402, 420, 440, 487, 668, 768, 950, 1280].map((l) => [l, 0]), [440, 82], [458, 82], [466, 90], [487, 100], [668, 82]];
    for (const [width, bande] of ecrans) {
      await page.setViewportSize({ width, height: 850 });
      await page.evaluate((b) => document.documentElement.style.setProperty('--bord-droit', `${b}px`), bande);
      const lignes = () => page.locator('.accueil__promesse').evaluate((p) => {
        const zone = document.createRange();
        zone.setStart(p.firstChild!, 0);
        zone.setEnd(p.firstChild!, p.firstChild!.nodeValue!.indexOf('?') + 1);
        return zone.getClientRects().length;
      });
      await expect.poll(lignes, { message: `${width} px, bande de ${bande} px` }).toBe(1);
    }
  });
}
