import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('icônes : chaque adresse annoncée par la page et par le manifeste répond, à la bonne taille', async ({ page, request }) => {
  await page.goto('/');
  const annoncees = await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').evaluateAll((liens) =>
    liens.map((l) => ({ adresse: l.getAttribute('href')!, taille: Number((l.getAttribute('sizes') ?? '180').split('x')[0]) })));
  const manifeste = (await (await request.get('/manifest.webmanifest')).json()) as { icons: { src: string; sizes: string }[] };
  const toutes = [...annoncees, ...manifeste.icons.map((i) => ({ adresse: `/${i.src}`, taille: Number(i.sizes.split('x')[0]) }))];
  expect(toutes.length).toBe(6);
  for (const { adresse, taille } of toutes) {
    const reponse = await request.get(adresse);
    expect(reponse.headers()['content-type'], adresse).toContain('image/png');
    expect((await reponse.body()).readUInt32BE(16), adresse).toBe(taille); // largeur inscrite dans le PNG
  }
});

test('icônes : le jeu et les pages publiques annoncent les mêmes adresses', () => {
  const liens = (fichier: string) => readFileSync(fichier, 'utf8').match(/<link rel="(?:icon|apple-touch-icon|manifest)"[^>]*>/g);
  expect(liens('index.html')).toHaveLength(4);
  expect(liens('commune.html')).toEqual(liens('index.html'));
});
