import { render, screen } from '@testing-library/react';
import { CarteFrance } from './CarteFrance';
import { rayonEnPixels } from './projection';

const nantes = { lat: 47.2184, lon: -1.5536 };

it('dessine les 96 départements', () => {
  const { container } = render(<CarteFrance />);
  expect(container.querySelectorAll('path.carte__departement')).toHaveLength(96);
});

it('dessine le cercle du rayon autour du départ', () => {
  const { container } = render(<CarteFrance depart={nantes} cercleKm={100} />);
  const cercle = container.querySelector('circle.carte__cercle')!;
  expect(Number(cercle.getAttribute('r'))).toBeCloseTo(rayonEnPixels(nantes, 100), 1);
});

it('pas de cercle pour toute la France', () => {
  const { container } = render(<CarteFrance depart={nantes} cercleKm={null} />);
  expect(container.querySelector('circle.carte__cercle')).toBeNull();
});

it('la punaise a un libellé accessible', () => {
  render(<CarteFrance punaise={{ lat: 48.1, lon: 6.4, libelle: 'Xertigny' }} />);
  expect(screen.getByRole('img', { name: 'Punaise sur Xertigny' })).toBeInTheDocument();
});

it('regroupe des milliers de points dans quelques éléments', () => {
  const points = Array.from({ length: 5000 }, (_, i) => ({ lat: 43 + (i % 70) / 10, lon: -1 + (i % 80) / 10 }));
  const { container } = render(<CarteFrance points={points} />);
  expect(container.querySelectorAll('.carte__points path').length).toBeLessThanOrEqual(8);
});

it('met en avant le département actif', () => {
  const { container } = render(<CarteFrance departementActif="88" />);
  expect(container.querySelectorAll('path.carte__departement--actif')).toHaveLength(1);
});

describe('caméra', () => {
  const plan = (c: HTMLElement) => (c.querySelector('.carte__plan') as SVGGElement).style.transform;

  it('sans caméra : pas de transformation', () => {
    const { container } = render(<CarteFrance depart={nantes} />);
    expect(plan(container)).toBe('');
  });

  it('zoome sur le centre demandé, à l’échelle demandée', () => {
    const { container } = render(<CarteFrance camera={{ centre: { lat: 46.6, lon: 2.5 }, echelle: 6 }} />);
    expect(plan(container)).toMatch(/scale\(6\)/);
    expect(plan(container)).toMatch(/^translate\(-\d/);
  });

  it('ne sort jamais de la carte, même centrée sur un bord', () => {
    const { container } = render(<CarteFrance camera={{ centre: { lat: 48.39, lon: -4.49 }, echelle: 3 }} />);
    const [, tx, ty] = plan(container).match(/translate\((-?[\d.]+)px, (-?[\d.]+)px\)/)!.map(Number);
    expect(tx).toBeLessThanOrEqual(0);
    expect(tx).toBeGreaterThanOrEqual(-2000);
    expect(ty).toBeLessThanOrEqual(0);
  });

  it('garde la punaise à taille constante à l’écran', () => {
    const { container } = render(<CarteFrance punaise={{ lat: 46.6, lon: 2.5, libelle: 'X' }} camera={{ centre: { lat: 46.6, lon: 2.5 }, echelle: 5 }} />);
    expect(container.querySelector('.carte__punaise')!.getAttribute('transform')).toMatch(/scale\(0\.23\)/);
  });

  it('cameraSurCercle cadre le cercle du rayon', async () => {
    const { cameraSurCercle } = await import('./CarteFrance');
    expect(cameraSurCercle(nantes, 150)!.echelle).toBeGreaterThan(2);
    expect(cameraSurCercle(nantes, 1000)!.echelle).toBe(1);
    expect(cameraSurCercle(nantes, null)).toBeNull();
  });
});

it('dessine le balayage radar dans le cercle quand on le demande', () => {
  const { container } = render(<CarteFrance depart={nantes} cercleKm={100} balayage />);
  expect(container.querySelector('.carte__balayage')).not.toBeNull();
});
