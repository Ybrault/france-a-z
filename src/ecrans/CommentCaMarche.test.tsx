import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { defi } from '../domaine/defi';
import { QUESTIONS } from '../donnees/questions';
import { typographie } from '../typo/typographie';
import { CommentCaMarche } from './CommentCaMarche';

it('affiche chaque question avec sa réponse et mène au départ', () => {
  render(<MemoryRouter><CommentCaMarche /></MemoryRouter>);
  for (const { q, r } of QUESTIONS) {
    expect(screen.getByRole('heading', { level: 2, name: typographie(q) })).toBeInTheDocument();
    expect(screen.getByText(r)).toBeInTheDocument();
  }
  expect(screen.getByRole('link', { name: 'Commencer mon alphabet' })).toHaveAttribute('href', '/depart');
});

it('partie en cours : propose de reprendre, pas de commencer', () => {
  defi.getState().definirDepart({ lat: 47.2, lon: -1.5, libelle: 'Nantes' });
  defi.getState().enregistrerTirage('A', { code: '44001', nom: 'Abbaretz', lat: 47.55, lon: -1.53, pop: 2000, dep: '44' }, defi.getState().reglagesProposes(), 150);
  render(<MemoryRouter><CommentCaMarche /></MemoryRouter>);
  expect(screen.getByRole('link', { name: 'Reprendre à la lettre A' })).toHaveAttribute('href', '/tirage');
  defi.getState().reinitialiser();
});
