import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { defi } from '../domaine/defi';
import type { Commune } from '../domaine/types';
import { Tirage } from './Tirage';

const nantes = { lat: 47.2184, lon: -1.5536, libelle: 'Nantes' };
const a = (code: string, nom: string, km: number): Commune => ({ code, nom, lat: nantes.lat + km / 111.195, lon: nantes.lon, pop: 1234, dep: '44' });
let communesA: Commune[] = [];

vi.mock('../donnees/charger', () => ({
  chargerCommunes: vi.fn(async () => communesA),
  chargerGares: vi.fn(async () => []),
  chargerAeroports: vi.fn(async () => []),
}));

function afficher() {
  return render(
    <MemoryRouter initialEntries={['/tirage']}>
      <Routes>
        <Route path="/tirage" element={<Tirage />} />
        <Route path="/depart" element={<h1>Écran départ</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  defi.getState().reinitialiser();
  defi.getState().definirDepart(nantes);
  communesA = [a('44001', 'Abbaretz', 20), a('44002', 'Aigrefeuille-sur-Maine', 30), a('44003', 'Ancenis', 40), a('44004', 'Arthon-en-Retz', 45), a('75000', 'Antony', 340)];
});

const tirer = () => screen.findByRole('button', { name: /Tirer ma commune/ });

it('sans point de départ, renvoie vers l’écran départ', () => {
  defi.getState().reinitialiser();
  afficher();
  expect(screen.getByRole('heading', { name: 'Écran départ' })).toBeInTheDocument();
});

it('affiche la lettre courante et les réglages proposés', async () => {
  afficher();
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('A');
  expect(screen.getByLabelText('Rayon')).toBeInTheDocument();
  expect(screen.getByText('150 km')).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: 'Weekend' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Voiture' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Train' })).not.toBeChecked();
  expect(await screen.findByText(/4 communes en A/)).toBeInTheDocument();
});

it('changer la durée propose un autre rayon', async () => {
  afficher();
  await userEvent.click(screen.getByRole('radio', { name: 'Semaine' }));
  expect(screen.getByText('500 km')).toBeInTheDocument();
  expect(await screen.findByText(/5 communes en A/)).toBeInTheDocument();
});

it('tirer affiche une commune de la lettre, sa distance et son département', async () => {
  afficher();
  await userEvent.click(await tirer());
  const resultat = await screen.findByRole('status');
  const tiree = defi.getState().lettres.A!.commune!;
  expect(resultat).toHaveTextContent(tiree.nom);
  expect(resultat).toHaveTextContent('Loire-Atlantique');
  expect(resultat).toHaveTextContent(/\d+ km de Nantes/);
  expect(screen.getByRole('link', { name: 'Découvrir la fiche' })).toHaveAttribute('href', `/fiche/${tiree.code}`);
});

it('signale le rayon élargi', async () => {
  communesA = [a('44001', 'Abbaretz', 20), a('44002', 'Aigrefeuille-sur-Maine', 200), a('44003', 'Ancenis', 210)];
  afficher();
  expect(await screen.findByText(/rayon élargi à 225 km pour cette lettre/i)).toBeInTheDocument();
  await userEvent.click(await tirer());
  expect(within(await screen.findByRole('status')).getByText(/Rayon élargi à 225 km/)).toBeInTheDocument();
});

it('deux relances puis plus de bouton ; une commune écartée ne revient pas', async () => {
  afficher();
  await userEvent.click(await tirer());
  const vues = [defi.getState().lettres.A!.commune!.code];
  await userEvent.click(await screen.findByRole('button', { name: 'Relancer (reste 2)' }));
  vues.push(defi.getState().lettres.A!.commune!.code);
  await userEvent.click(await screen.findByRole('button', { name: 'Relancer (reste 1)' }));
  vues.push(defi.getState().lettres.A!.commune!.code);
  expect(new Set(vues).size).toBe(3);
  await waitFor(() => expect(screen.queryByRole('button', { name: /Relancer/ })).toBeNull());
});

it('deux appuis rapprochés : un seul tirage', async () => {
  afficher();
  const bouton = await tirer();
  const espion = vi.spyOn(defi.getState(), 'enregistrerTirage');
  bouton.click();
  bouton.click();
  await screen.findByRole('status');
  expect(defi.getState().lettres.A!.relances).toBe(0);
  expect(defi.getState().lettres.A!.ecartees).toEqual([]);
  espion.mockRestore();
});

it('une seule commune admissible : pas de relance', async () => {
  communesA = [a('44001', 'Abbaretz', 20)];
  afficher();
  await userEvent.click(await tirer());
  await screen.findByRole('status');
  expect(screen.queryByRole('button', { name: /Relancer/ })).toBeNull();
});

it('aucune commune : bouton désactivé et message', async () => {
  communesA = [];
  afficher();
  expect(await screen.findByText(/Aucune commune en A/)).toBeInTheDocument();
  expect(await tirer()).toBeDisabled();
});

it('revenir sur une lettre déjà tirée montre directement le résultat', async () => {
  defi.getState().enregistrerTirage('A', communesA[2], { rayonKm: 150, duree: 'weekend', transports: ['voiture'] }, 150);
  afficher();
  expect(await screen.findByRole('status')).toHaveTextContent('Ancenis');
});

it('avec animations : la séquence se joue, un appui la passe, un seul tirage compté', async () => {
  const { simulerAnimations } = await import('../test-setup');
  simulerAnimations(false);
  afficher();
  const bouton = await tirer();
  bouton.click();
  bouton.click();
  const passer = await screen.findByRole('button', { name: 'Passer l’animation' });
  expect(defi.getState().lettres.A!.relances).toBe(0);
  await userEvent.click(passer);
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Passer l’animation' })).toBeNull());
  expect(screen.getByRole('status')).toHaveTextContent(defi.getState().lettres.A!.commune!.nom);
  expect(screen.getByRole('button', { name: 'Relancer (reste 2)' })).toBeInTheDocument();
});
