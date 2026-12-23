import { expect, test } from '@playwright/test';
import { simulerReseau } from './reseau';

/** iPhone Duo : l'horloge et l'appareil photo occupent une bande sur un seul côté, à droite ou à gauche. Rien à lire ni à toucher dessous. */
const BANDE = 84;
const FORMATS = [['fermé', 487, 708], ['ouvert', 950, 668], ['ouvert, en hauteur', 668, 950]] as const;

test.use({ reducedMotion: 'reduce' });

for (const [nom, width, height] of FORMATS) {
  for (const cote of ['droit', 'gauche'] as const) {
    test(`iPhone Duo ${nom}, bande à ${cote} : rien n'est caché, le bouton clair ou sombre ne recouvre rien`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await simulerReseau(page);
      await page.addInitScript(({ cote, BANDE }) => {
        document.addEventListener('DOMContentLoaded', () => document.documentElement.style.setProperty(`--bord-${cote}`, `${BANDE}px`));
        const commune = { code: '44001', nom: 'Abbaretz', lat: 47.55, lon: -1.53, pop: 2000, dep: '44' };
        const reglages = { rayonKm: 150, duree: 'weekend', transports: ['voiture'], minKm: 0 };
        const A = { commune, ecartees: [], relances: 0, reglages, rayonEffectifKm: 150, faite: location.hash === '#b' };
        localStorage.setItem('faz.defi', JSON.stringify({ version: 1, state: { depart: { lat: 47.2184, lon: -1.5536, libelle: 'Nantes' }, lettres: { A } } }));
      }, { cote, BANDE });

      for (const chemin of ['/', '/depart', '/tirage', '/tirage#b', '/alphabet', '/fiche/44001', '/comment-ca-marche', '/mentions', '/confidentialite']) {
        await page.goto('about:blank');
        await page.goto(chemin);
        await expect(page.getByRole('heading', { level: chemin === '/tirage' ? undefined : 1 }).first()).toBeAttached();
        await page.waitForTimeout(150);
        const defauts = await page.evaluate(({ cote, BANDE }) => {
          const min = cote === 'gauche' ? BANDE : 0;
          const max = innerWidth - (cote === 'droit' ? BANDE : 0);
          const liste: string[] = [];
          const visibles = [...document.querySelectorAll<HTMLElement>('a, button, input, h1, h2, p, li, label, legend')].filter((e) => {
            const r = e.getBoundingClientRect();
            return r.width > 2 && r.height > 2 && !e.closest('.visuellement-cache, .maplibregl-map');
          });
          for (const e of visibles) {
            const r = e.getBoundingClientRect();
            if (r.left < min - 1 || r.right > max + 1) liste.push(`sous la bande : ${e.tagName} ${e.textContent?.slice(0, 30)}`);
          }
          const bascule = document.querySelector('.bascule-theme')!;
          const b = bascule.getBoundingClientRect();
          for (const e of visibles.filter((x) => x.matches('a, button, input, .surtitre, h1') && x !== bascule)) {
            const zone = document.createRange();
            zone.selectNodeContents(e);
            const r = e.matches('input') ? e.getBoundingClientRect() : zone.getBoundingClientRect();
            if (r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top) liste.push(`sous le bouton : ${e.tagName} ${e.textContent?.slice(0, 30)}`);
          }
          if (document.documentElement.scrollWidth > innerWidth) liste.push('débordement horizontal');
          return liste;
        }, { cote, BANDE });
        expect(defauts, chemin).toEqual([]);
      }
    });
  }
}
