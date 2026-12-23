import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Routes_ } from './App';

it('App affiche le titre du site', () => {
  render(<MemoryRouter><Routes_ /></MemoryRouter>);
  expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
});
