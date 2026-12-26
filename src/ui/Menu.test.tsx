import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { defi } from '../domaine/defi';
import { Menu } from './Menu';

const NANTES = { libelle: 'Nantes', lat: 47.2184, lon: -1.5536 };
const afficher = (entree = '/alphabet') =>
  render(
    <MemoryRouter initialEntries={[entree]}>
      <Menu />
      <Routes>
        <Route path="/alphabet" element={<h1>Écran alphabet</h1>} />
        <Route path="/depart" element={<h1>Écran départ</h1>} />
      </Routes>
    </MemoryRouter>,
  );
const bouton = () => screen.getByRole('button', { name: 'Menu' });

beforeEach(() => {
  delete document.documentElement.dataset.theme;
  defi.getState().reinitialiser();
});

it('s’ouvre et se ferme : bouton, Échap (le focus revient), appui à côté', async () => {
  afficher();
  expect(bouton()).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(bouton());
  expect(bouton()).toHaveAttribute('aria-expanded', 'true');
  await userEvent.click(bouton());
  expect(bouton()).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(bouton());
  await userEvent.click(screen.getByRole('switch', { name: 'Mode sombre' }));
  await userEvent.keyboard('{Escape}');
  expect(bouton()).toHaveAttribute('aria-expanded', 'false');
  expect(bouton()).toHaveFocus();
  await userEvent.click(bouton());
  await userEvent.click(screen.getByRole('heading', { name: 'Écran alphabet' }));
  expect(bouton()).toHaveAttribute('aria-expanded', 'false');
});

it('mode sombre : bascule, mémorise, et laisse le menu ouvert pour voir le résultat', async () => {
  document.documentElement.dataset.theme = 'clair';
  afficher();
  await userEvent.click(bouton());
  const mode = screen.getByRole('switch', { name: 'Mode sombre' });
  expect(mode).toHaveAttribute('aria-checked', 'false');
  await userEvent.click(mode);
  expect(mode).toHaveAttribute('aria-checked', 'true');
  expect(document.documentElement.dataset.theme).toBe('sombre');
  expect(localStorage.getItem('faz.theme')).toBe('sombre');
  expect(bouton()).toHaveAttribute('aria-expanded', 'true');
  await userEvent.click(mode);
  expect(document.documentElement.dataset.theme).toBe('clair');
});

it('réinitialiser le départ : l’efface, garde les lettres, et mène à l’écran de départ', async () => {
  defi.getState().definirDepart(NANTES);
  const commune = { code: '44001', nom: 'Abbaretz', lat: 47.55, lon: -1.53, pop: 2000, dep: '44' };
  defi.getState().enregistrerTirage('A', commune, defi.getState().reglagesProposes(), 150);
  afficher();
  await userEvent.click(bouton());
  expect(screen.getByText('Nantes')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Réinitialiser' }));
  expect(defi.getState().depart).toBeNull();
  expect(defi.getState().lettres.A?.commune?.nom).toBe('Abbaretz');
  expect(screen.getByRole('heading', { name: 'Écran départ' })).toBeInTheDocument();
  expect(bouton()).toHaveAttribute('aria-expanded', 'false');
});

it('changer le départ : garde l’actuel et ferme le menu', async () => {
  defi.getState().definirDepart(NANTES);
  afficher();
  await userEvent.click(bouton());
  await userEvent.click(screen.getByRole('link', { name: 'Changer' }));
  expect(defi.getState().depart).toEqual(NANTES);
  expect(screen.getByRole('heading', { name: 'Écran départ' })).toBeInTheDocument();
  expect(bouton()).toHaveAttribute('aria-expanded', 'false');
});

it('sans départ : propose de le choisir, rien à réinitialiser', async () => {
  afficher();
  await userEvent.click(bouton());
  expect(screen.getByRole('link', { name: 'Choisir' })).toHaveAttribute('href', '/depart');
  expect(screen.queryByRole('button', { name: 'Réinitialiser' })).toBeNull();
});

it('accès aux écrans : « Mon alphabet » une fois commencé, l’aide toujours', async () => {
  afficher('/');
  await userEvent.click(bouton());
  expect(screen.queryByRole('link', { name: /Mon alphabet/ })).toBeNull();
  expect(screen.getByRole('link', { name: 'Comment ça marche' })).toHaveAttribute('href', '/comment-ca-marche');
  act(() => defi.getState().enregistrerTirage('A', { code: '44001', nom: 'Abbaretz', lat: 47.55, lon: -1.53, pop: 2000, dep: '44' }, defi.getState().reglagesProposes(), 150));
  act(() => defi.getState().marquerFaite('A'));
  // Du plus au moins utilisé : où aller, puis le départ, puis l'aide.
  expect(screen.getAllByRole('link').map((l) => l.textContent?.trim())).toEqual(['Mon alphabet 1 sur 26', 'Accueil', 'Choisir', 'Comment ça marche']);
  expect(screen.getByRole('link', { name: 'Accueil' })).toHaveAttribute('aria-current', 'page');
  await userEvent.click(screen.getByRole('link', { name: 'Mon alphabet 1 sur 26' }));
  expect(bouton()).toHaveAttribute('aria-expanded', 'false');
});
