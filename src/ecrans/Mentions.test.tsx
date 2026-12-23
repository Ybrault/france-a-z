import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Introuvable, Mentions } from './Mentions';

it('cite chaque source de données avec un lien', () => {
  render(<MemoryRouter><Mentions /></MemoryRouter>);
  expect(screen.getByRole('heading', { level: 1, name: 'Mentions et sources' })).toBeInTheDocument();
  for (const nom of ['geo.api.gouv.fr', 'Base Adresse Nationale', 'SNCF', 'OurAirports', 'Wikipédia', 'Wikidata', 'OpenStreetMap', 'OpenFreeMap']) {
    expect(screen.getByRole('link', { name: new RegExp(nom) })).toHaveAttribute('href', expect.stringMatching(/^https:\/\//));
  }
});

it('dit ce qui est gardé sur l’appareil et qu’il n’y a ni compte ni pistage', () => {
  render(<MemoryRouter><Mentions /></MemoryRouter>);
  expect(screen.getByText(/reste sur ton appareil/)).toBeInTheDocument();
  expect(screen.getByText(/Aucun cookie/)).toBeInTheDocument();
});

it('page introuvable : titre et retour à l’accueil', () => {
  render(<MemoryRouter><Introuvable /></MemoryRouter>);
  expect(screen.getByRole('heading', { level: 1, name: /introuvable/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Retour à l’accueil' })).toHaveAttribute('href', '/');
});
