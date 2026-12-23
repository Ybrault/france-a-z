import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Confidentialite } from './Confidentialite';

it('dit ce qui est gardé, ce qui est contacté, comment effacer et où écrire', () => {
  render(<MemoryRouter><Confidentialite /></MemoryRouter>);
  expect(screen.getByRole('heading', { level: 1, name: 'Confidentialité et aide' })).toBeInTheDocument();
  expect(screen.getByText(/ne quitte pas ton appareil/)).toBeInTheDocument();
  expect(screen.getByText(/Dans l’application : aucune/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Mon alphabet' })).toHaveAttribute('href', '/alphabet');
  expect(screen.getByRole('link', { name: /Écris-nous/ })).toHaveAttribute('href', expect.stringMatching(/^https:\/\//));
});
