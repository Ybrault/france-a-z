import { appliquerPli } from './pli';

const racine = document.documentElement;
afterEach(() => appliquerPli({ actif: false }));

it('pli vertical : livre, deux pages de part et d’autre', () => {
  appliquerPli({ actif: true, x: 470, y: 0, largeur: 40, hauteur: 690 });
  expect(racine.dataset.pli).toBe('livre');
  expect(racine.style.getPropertyValue('--pli-debut')).toBe('470px');
  expect(racine.style.getPropertyValue('--pli-fin')).toBe('510px');
});

it('pli horizontal : posé sur une table', () => {
  appliquerPli({ actif: true, x: 0, y: 470, largeur: 690, hauteur: 40 });
  expect(racine.dataset.pli).toBe('table');
  expect(racine.style.getPropertyValue('--pli-debut')).toBe('470px');
});

it('remis à plat ou refermé : plus aucune trace', () => {
  appliquerPli({ actif: true, x: 470, y: 0, largeur: 40, hauteur: 690 });
  appliquerPli({ actif: false });
  expect(racine.dataset.pli).toBeUndefined();
  expect(racine.style.getPropertyValue('--pli-debut')).toBe('');
});
