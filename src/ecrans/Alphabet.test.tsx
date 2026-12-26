import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { defi } from '../domaine/defi';
import { LETTRES, type Commune, type Lettre } from '../domaine/types';
import { Alphabet } from './Alphabet';

const reglages = { rayonKm: 150, duree: 'weekend' as const, transports: ['voiture' as const] };
const c = (l: string, i: number): Commune => ({ code: `c${i}`, nom: `${l}ville`, lat: 44 + i / 10, lon: 1 + i / 10, pop: 2000, dep: '44' });
const afficher = () => render(<MemoryRouter><Alphabet /></MemoryRouter>);
function faire(jusqua: number) {
  LETTRES.slice(0, jusqua).forEach((l, i) => {
    defi.getState().enregistrerTirage(l, c(l, i), reglages, 150);
    defi.getState().marquerFaite(l);
  });
}

beforeEach(() => {
  defi.getState().reinitialiser();
  defi.getState().definirDepart({ lat: 47.2, lon: -1.5, libelle: 'Nantes' });
});

it('montre les 26 lettres', () => {
  afficher();
  expect(within(screen.getByRole('list', { name: 'Les 26 lettres' })).getAllByRole('listitem')).toHaveLength(26);
});

it('lettres faites : nom de la commune et lien vers la fiche', () => {
  faire(2);
  afficher();
  expect(screen.getByRole('link', { name: /A.*Aville.*faite/ })).toHaveAttribute('href', '/fiche/c0');
  expect(screen.getByText('2 lettres sur 26')).toBeInTheDocument();
});

it('lettre courante mise en avant, avec lien vers le tirage', () => {
  faire(2);
  afficher();
  const courante = screen.getByRole('link', { name: /C.*à tirer/ });
  expect(courante).toHaveAttribute('href', '/tirage');
  expect(courante).toHaveAttribute('aria-current', 'step');
});

it('lettre courante déjà tirée : mène au tirage et affiche la commune', () => {
  faire(1);
  defi.getState().enregistrerTirage('B', c('B', 1), reglages, 150);
  afficher();
  expect(screen.getByRole('link', { name: /B.*Bville.*en cours/ })).toHaveAttribute('href', '/tirage');
});

it('lettres à venir verrouillées, sans lien', () => {
  afficher();
  const z = within(screen.getByRole('list', { name: 'Les 26 lettres' })).getAllByRole('listitem')[25];
  expect(within(z).queryByRole('link')).toBeNull();
  expect(z).toHaveTextContent('Z');
});

it('carte : une punaise par commune tirée', () => {
  faire(3);
  afficher();
  expect(screen.getAllByRole('img', { name: /Punaise sur/ })).toHaveLength(3);
});

it('Z faite : écran de fin', () => {
  faire(26);
  afficher();
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Alphabet terminé/);
});

it('recommencer demande confirmation avant d’effacer', async () => {
  faire(2);
  afficher();
  await userEvent.click(screen.getByRole('button', { name: 'Recommencer à zéro' }));
  expect(defi.getState().lettres.A?.faite).toBe(true);
  await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
  expect(defi.getState().lettres.A?.faite).toBe(true);
  await userEvent.click(screen.getByRole('button', { name: 'Recommencer à zéro' }));
  await userEvent.click(screen.getByRole('button', { name: 'Oui, tout effacer' }));
  expect(defi.getState().lettres).toEqual({});
  expect((defi.getState().lettreCourante() as Lettre)).toBe('A');
});

it('confirmation d’effacement : focus sur Annuler, Échap referme et rend le focus', async () => {
  afficher();
  await userEvent.click(screen.getByRole('button', { name: 'Recommencer à zéro' }));
  expect(screen.getByRole('button', { name: 'Annuler' })).toHaveFocus();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(screen.getByRole('button', { name: 'Recommencer à zéro' })).toHaveFocus();
});

it('tout effacer retire aussi les fiches gardées sur l’appareil', async () => {
  localStorage.setItem('faz.fiche.44001', '{}');
  localStorage.setItem('faz.theme', 'sombre');
  afficher();
  await userEvent.click(screen.getByRole('button', { name: 'Recommencer à zéro' }));
  await userEvent.click(screen.getByRole('button', { name: 'Oui, tout effacer' }));
  expect(localStorage.getItem('faz.fiche.44001')).toBeNull();
  expect(localStorage.getItem('faz.theme')).toBe('sombre');
});

it('les réglages vivent dans le menu : ni départ ni rappel ici', () => {
  vi.stubEnv('VITE_APPLI', 'oui');
  afficher();
  expect(screen.queryByRole('link', { name: /point de départ/ })).toBeNull();
  expect(screen.queryByRole('switch')).toBeNull();
  vi.unstubAllEnvs();
});
