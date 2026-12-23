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
