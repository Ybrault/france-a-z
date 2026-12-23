import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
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
