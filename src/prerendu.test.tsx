import { readFileSync } from 'node:fs';
import { PAGES, pagesCommunes, planDuSite, rendre } from './prerendu';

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

const l = (nom: string, type: string) => ({ nom, type, lat: 46.4, lon: -1.4 });
const fiches = [{ v: '2026-12-23T12:00:00.000Z', f: { '85004': {
  p: `Angles est une commune de Vendée. ${'Elle a une longue histoire. '.repeat(12)}`, w: 'https://fr.wikipedia.org/wiki/Angles', i: 'https://upload.wikimedia.org/angles.jpg',
  a: ['Tour <de> Moricq', 'Musée', 'Moulin', 'Église', 'Marais'].map((n) => l(n, 'Château')), m: ['Chez Paul', 'Le Port', 'La Mer'].map((n) => l(n, 'Restaurant')), d: [l('Hôtel du Marais', 'Hôtel')],
} } }];
const angles = { code: '85004', nom: 'Angles', lat: 46.4078, lon: -1.4006, pop: 3115, dep: '85' };

it('page publique d’une commune : complète sans JavaScript, référencée, reliée à la liste', () => {
  const pages = pagesCommunes([angles], fiches, [{ lat: 46.5, lon: -1.4, nom: 'Gare de Luçon' }], []);
  expect(pages.map((p) => p.chemin)).toEqual(['/communes', '/commune/angles-85004']);
  const d = lire(rendre(readFileSync('commune.html', 'utf8'), pages[1]));
  expect(d.title).toBe('Que faire à Angles (Vendée) ? · Abécédétour');
  expect(d.querySelector('h1')?.textContent).toBe('Que faire à Angles ?');
  expect(d.body.textContent).not.toContain('Bientôt ici');
  for (const t of ['Tour <de> Moricq', 'Chez Paul', 'Hôtel du Marais', 'Gare de Luçon', '3 115 habitants']) expect(d.body.textContent!.replace(/[\u202f\u00a0]/g, ' ')).toContain(t);
  expect(d.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe('https://upload.wikimedia.org/angles.jpg');
  expect(d.querySelector('meta[name=robots]')).toBeNull();
  expect(lire(rendre(readFileSync('commune.html', 'utf8'), pages[0])).querySelector('a[href="/commune/angles-85004"]')).not.toBeNull();
  expect(planDuSite(pages)).toContain('https://abecedetour.fr/commune/angles-85004');
});

it('aucune commune assez remplie : aucune page créée', () => {
  expect(pagesCommunes([angles], [], [], [])).toEqual([]);
});
