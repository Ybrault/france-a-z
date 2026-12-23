import { readFileSync } from 'node:fs';
import { PAGES, planDuSite, rendre } from './prerendu';

const modele = readFileSync('index.html', 'utf8');
const page = (chemin: string) => rendre(modele, PAGES.find((p) => p.chemin === chemin)!);
const lire = (html: string) => new DOMParser().parseFromString(html, 'text/html');

it('l’accueil est lisible sans JavaScript, avec une seule fois chaque balise importante', () => {
  const d = lire(page('/'));
  expect(d.querySelector('#root h1')?.textContent).toContain('26 lettres.');
  expect(d.querySelector('template')).toBeNull();
  expect(d.title).toContain('France de A à Z');
  for (const s of ['title', 'meta[name=description]', 'link[rel=canonical]', 'meta[property="og:title"]', 'meta[property="og:image"]']) expect(d.querySelectorAll(s), s).toHaveLength(1);
  expect(d.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe('https://abecedetour.fr/');
});

it('données structurées valides sur l’accueil et les questions', () => {
  const type = (c: string) => JSON.parse(lire(page(c)).querySelector('script[type="application/ld+json"]')!.textContent!)['@type'];
  expect(type('/')).toBe('WebApplication');
  expect(type('/comment-ca-marche')).toBe('FAQPage');
});

it('les écrans personnels ne sont ni référencés ni dans le plan du site', () => {
  expect(lire(page('/alphabet')).querySelector('meta[name=robots]')?.getAttribute('content')).toBe('noindex');
  expect(planDuSite()).not.toContain('/alphabet');
  expect(planDuSite()).toContain('<loc>https://abecedetour.fr/comment-ca-marche</loc>');
});
