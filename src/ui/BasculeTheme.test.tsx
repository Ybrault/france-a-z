import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BasculeTheme } from './BasculeTheme';

beforeEach(() => {
  delete document.documentElement.dataset.theme;
});

it('part du thème en place et bascule en sombre, en le mémorisant', async () => {
  document.documentElement.dataset.theme = 'clair';
  render(<BasculeTheme />);
  await userEvent.click(screen.getByRole('button', { name: 'Passer en mode sombre' }));
  expect(document.documentElement.dataset.theme).toBe('sombre');
  expect(localStorage.getItem('faz.theme')).toBe('sombre');
  await userEvent.click(screen.getByRole('button', { name: 'Passer en mode clair' }));
  expect(document.documentElement.dataset.theme).toBe('clair');
  expect(localStorage.getItem('faz.theme')).toBe('clair');
});

it('sans thème posé : considère le mode clair', () => {
  render(<BasculeTheme />);
  expect(screen.getByRole('button', { name: 'Passer en mode sombre' })).toBeInTheDocument();
});
