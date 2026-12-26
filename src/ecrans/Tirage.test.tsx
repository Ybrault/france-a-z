import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { defi } from '../domaine/defi';
import type { Commune } from '../domaine/types';
import { chargerCommunes } from '../donnees/charger';
import { Tirage } from './Tirage';

const nantes = { lat: 47.2184, lon: -1.5536, libelle: 'Nantes' };
const a = (code: string, nom: string, km: number): Commune => ({ code, nom, lat: nantes.lat + km / 111.195, lon: nantes.lon, pop: 1234, dep: '44' });
let communesA: Commune[] = [];

vi.mock('../carte/CarteLocale', () => ({ default: ({ libelle }: { libelle: string }) => <div data-testid="carte-locale">{libelle}</div> }));
vi.mock('../donnees/charger', () => ({
  chargerCommunes: vi.fn(async () => communesA),
  chargerGares: vi.fn(async () => []),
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
  communesA = [a('44001', 'Abbaretz', 60), a('44002', 'Aigrefeuille-sur-Maine', 80), a('44003', 'Ancenis', 100), a('44004', 'Arthon-en-Retz', 120), a('75000', 'Antony', 340)];
});

const tirer = () => screen.findByRole('button', { name: /Tirer ma commune/ });
/** Le bouton de relance, une fois sorti de sa courte pause d'après tirage. */
async function relance(reste: number) {
  const bouton = await screen.findByRole('button', { name: `Relancer (reste ${reste})` });
  await waitFor(() => expect(bouton).toBeEnabled(), { timeout: 2000 });
  return bouton;
}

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
  expect(screen.getByRole('radio', { name: 'Week-end' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Voiture' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Train' })).not.toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Moto' })).not.toBeChecked();
  expect(screen.queryByText('Avion')).toBeNull();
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
  communesA = [a('44001', 'Abbaretz', 60), a('44002', 'Aigrefeuille-sur-Maine', 200), a('44003', 'Ancenis', 210)];
  afficher();
  expect(await screen.findByText(/rayon élargi à 225 km pour cette lettre/i)).toBeInTheDocument();
  await userEvent.click(await tirer());
  expect(within(await screen.findByRole('status')).getByText(/Rayon élargi à 225 km/)).toBeInTheDocument();
});

it('deux relances puis plus de bouton ; une commune écartée ne revient pas', async () => {
  afficher();
  await userEvent.click(await tirer());
  const vues = [defi.getState().lettres.A!.commune!.code];
  await userEvent.click(await relance(2));
  vues.push(defi.getState().lettres.A!.commune!.code);
  await userEvent.click(await relance(1));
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
  communesA = [a('44001', 'Abbaretz', 60)];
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
  // « 5 » puis « 1 000 habitants… » : deux lignes à l'écran, collées dans le texte brut.
  expect(passer.textContent!.replace(/\s/g, ' ')).toContain('4 communes en lice sur 51 000 habitants ou plus · entre 50 et 150 km');
  // Un appui tombé juste après « Tirer » ne ferme pas le voile.
  await userEvent.click(passer);
  expect(screen.getByRole('button', { name: 'Passer l’animation' })).toHaveFocus();
  await new Promise((fin) => setTimeout(fin, 550));
  await userEvent.click(passer);
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Passer l’animation' })).toBeNull());
  expect(screen.getByRole('status')).toHaveTextContent(defi.getState().lettres.A!.commune!.nom);
  expect(screen.getByRole('button', { name: 'Relancer (reste 2)' })).toBeInTheDocument();
});

it('après le tirage, affiche la carte détaillée de la commune', async () => {
  afficher();
  await userEvent.click(await tirer());
  expect(await screen.findByTestId('carte-locale')).toHaveTextContent(defi.getState().lettres.A!.commune!.nom);
});

it('taille de la commune : minimum par défaut à 1 000 habitants, réglable', async () => {
  communesA = [a('44001', 'Abbaretz', 60), a('44002', 'Aigrefeuille-sur-Maine', 80), a('44003', 'Ancenis', 100), { ...a('44005', 'Anetz', 70), pop: 96 }];
  afficher();
  expect(screen.getByText('1 000 hab. et plus')).toBeInTheDocument();
  expect(await screen.findByText(/3 communes en A/)).toBeInTheDocument();
  const { fireEvent } = await import('@testing-library/react');
  fireEvent.change(screen.getByLabelText('Taille de la commune'), { target: { value: '0' } });
  expect(screen.getByText('Aucun minimum')).toBeInTheDocument();
  expect(await screen.findByText(/4 communes en A/)).toBeInTheDocument();
});

it('éviter les grandes villes écarte celles de plus de 100 000 habitants', async () => {
  communesA = [a('44001', 'Abbaretz', 60), a('44002', 'Aigrefeuille-sur-Maine', 80), a('44003', 'Ancenis', 100), { ...a('49007', 'Angers', 90), pop: 157000 }];
  afficher();
  expect(await screen.findByText(/4 communes en A/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('checkbox', { name: /Éviter les grandes villes/ }));
  expect(await screen.findByText(/3 communes en A/)).toBeInTheDocument();
});

it('double appui sur Relancer : une seule relance consommée', async () => {
  afficher();
  await userEvent.click(await tirer());
  fireEvent.click(await relance(2));
  const suivant = screen.getByRole('button', { name: 'Relancer (reste 1)' });
  expect(suivant).toBeDisabled();
  fireEvent.click(suivant);
  expect(defi.getState().lettres.A!.relances).toBe(1);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Relancer (reste 1)' })).toBeEnabled(), { timeout: 2000 });
});

it('après le tirage, le focus va sur le nom de la commune', async () => {
  afficher();
  await userEvent.click(await tirer());
  const statut = await screen.findByRole('status');
  await waitFor(() => expect(within(statut).getByRole('heading')).toHaveFocus());
});

it('distance minimale : 50 km d’office, réglable jusqu’à zéro quel que soit le transport', async () => {
  communesA = [...communesA, a('44009', 'Aigrefeuille', 15)];
  afficher();
  const curseur = screen.getByLabelText('Distance minimale');
  expect(curseur).toHaveAttribute('aria-valuetext', '50 km');
  expect(await screen.findByText(/4 communes en A/)).toBeInTheDocument();
  expect(screen.getByText(/entre 50 et 150 km/)).toBeInTheDocument();
  fireEvent.change(curseur, { target: { value: '1' } });
  expect(curseur).toHaveAttribute('aria-valuetext', '10 km');
  expect(await screen.findByText(/5 communes en A/)).toBeInTheDocument();
  fireEvent.change(curseur, { target: { value: '0' } });
  expect(curseur).toHaveAttribute('aria-valuetext', 'Aucune');
  // Changer de transport ne touche pas à une distance choisie à la main.
  await userEvent.click(screen.getByRole('checkbox', { name: 'Moto' }));
  expect(curseur).toHaveAttribute('aria-valuetext', 'Aucune');
});

it('rayon : dès 10 km, même en voiture', async () => {
  afficher();
  const rayon = screen.getByLabelText('Rayon');
  expect(rayon).toHaveAttribute('aria-valuetext', '150 km');
  fireEvent.change(rayon, { target: { value: '0' } });
  expect(rayon).toHaveAttribute('aria-valuetext', '10 km');
});

it('rayon plus petit que la distance minimale : le site prévient qu’il la baisse', async () => {
  communesA = [a('1', 'Abbaretz', 17), a('2', 'Ancenis', 18), a('3', 'Anetz', 19)];
  afficher();
  fireEvent.change(screen.getByLabelText('Rayon'), { target: { value: '1' } });
  expect(await screen.findByText(/Distance minimale baissée à 10 km/)).toBeInTheDocument();
});

it('train + vélo : la règle est expliquée, puis la gare d’arrivée est donnée avec le résultat', async () => {
  const { chargerGares } = await import('../donnees/charger');
  vi.mocked(chargerGares).mockResolvedValue([{ nom: 'Gare de test', lat: nantes.lat + 180 / 111.195, lon: nantes.lon }]);
  communesA = [a('1', 'Abbaretz', 200)];
  afficher();
  await userEvent.click(screen.getByRole('checkbox', { name: 'Voiture' }));
  await userEvent.click(screen.getByRole('checkbox', { name: 'Train' }));
  expect(screen.queryByText(/pour finir à vélo/)).toBeNull();
  await userEvent.click(screen.getByRole('checkbox', { name: 'Vélo' }));
  expect(screen.getByText(/jusqu’à 30 km d’une gare, pour finir à vélo/)).toBeInTheDocument();
  await userEvent.click(await tirer());
  expect(await screen.findByText(/Gare d’arrivée : Gare de test, à 20 km. Tu finis à vélo/)).toBeInTheDocument();
  vi.mocked(chargerGares).mockResolvedValue([]);
});

it('vélo seul : propose un rayon plus court, sans écraser un rayon choisi à la main', async () => {
  afficher();
  const rayon = screen.getByLabelText('Rayon');
  await userEvent.click(screen.getByRole('checkbox', { name: 'Vélo' }));
  expect(rayon).toHaveAttribute('aria-valuetext', '150 km');
  await userEvent.click(screen.getByRole('checkbox', { name: 'Voiture' }));
  expect(rayon).toHaveAttribute('aria-valuetext', '75 km');
  expect(screen.getByLabelText('Distance minimale')).toHaveAttribute('aria-valuetext', 'Aucune');
  await userEvent.click(screen.getByRole('radio', { name: 'Semaine' }));
  expect(rayon).toHaveAttribute('aria-valuetext', '300 km');
  await userEvent.click(screen.getByRole('checkbox', { name: 'Train' }));
  expect(rayon).toHaveAttribute('aria-valuetext', '500 km');
  fireEvent.change(rayon, { target: { value: '5' } });
  await userEvent.click(screen.getByRole('checkbox', { name: 'Train' }));
  expect(rayon).toHaveAttribute('aria-valuetext', '100 km');
});

it('sans distance minimale, la ville de départ ne sort jamais', async () => {
  defi.getState().definirDepart({ ...nantes, libelle: 'Ancenis' });
  communesA = [a('44003', 'Ancenis', 4), a('44001', 'Abbaretz', 30), a('44005', 'Anetz', 40), a('44006', 'Arzal', 45)];
  afficher();
  fireEvent.change(screen.getByLabelText('Distance minimale'), { target: { value: '0' } });
  expect(await screen.findByText(/3 communes en A/)).toBeInTheDocument();
});

describe('changer de point de départ', () => {
  it('possible depuis les réglages', async () => {
    defi.getState().definirDepart({ ...nantes, libelle: 'ma position' });
    afficher();
    const lien = screen.getByRole('link', { name: 'Départ ma position Changer' });
    await userEvent.click(lien);
    expect(screen.getByRole('heading', { name: 'Écran départ' })).toBeInTheDocument();
  });

  it('possible aussi une fois la commune tirée', async () => {
    afficher();
    await userEvent.click(await tirer());
    await screen.findByRole('status');
    expect(screen.getByRole('link', { name: 'Départ Nantes Changer' })).toHaveAttribute('href', '/depart');
  });
});

it('communes injoignables : « Réessayer » relance le chargement sans quitter l’écran', async () => {
  vi.mocked(chargerCommunes).mockRejectedValueOnce(new Error('hors ligne'));
  afficher();
  await userEvent.click(await screen.findByRole('button', { name: 'Réessayer' }));
  expect(await screen.findByText(/4 communes en A/)).toBeInTheDocument();
  expect(await tirer()).toBeEnabled();
});
