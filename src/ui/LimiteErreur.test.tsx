import { render, screen } from '@testing-library/react';
import { LimiteErreur } from './LimiteErreur';

function Casse(): never {
  throw new Error('écran cassé');
}

it('un écran qui plante laisse un message et un bouton pour recharger, pas une page blanche', () => {
  const silence = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  render(<LimiteErreur><Casse /></LimiteErreur>);
  expect(screen.getByRole('heading', { name: /Quelque chose a coincé/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Recharger la page' })).toBeInTheDocument();
  silence.mockRestore();
});

it('sans erreur, affiche l’écran', () => {
  render(<LimiteErreur><p>tout va bien</p></LimiteErreur>);
  expect(screen.getByText('tout va bien')).toBeInTheDocument();
});
