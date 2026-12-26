import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { defi } from '../domaine/defi';
import { Depart } from './Depart';

const chercher = vi.fn();
vi.mock('../donnees/adresse', async (original) => ({
  ...(await original<typeof import('../donnees/adresse')>()),
  chercherAdresse: (...a: unknown[]) => chercher(...a),
}));

function afficher() {
  return render(
    <MemoryRouter initialEntries={['/depart']}>
      <Routes>
        <Route path="/depart" element={<Depart />} />
        <Route path="/tirage" element={<h1>Écran tirage</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  defi.getState().reinitialiser();
  chercher.mockReset();
  chercher.mockResolvedValue([{ libelle: 'Nantes', lat: 47.2184, lon: -1.5536 }, { libelle: 'Nanterre', lat: 48.89, lon: 2.2 }]);
});

it('propose des suggestions navigables au clavier et enregistre le départ', async () => {
  afficher();
  await userEvent.type(screen.getByRole('combobox', { name: 'Ville ou adresse de départ' }), 'Nant');
  expect(await screen.findAllByRole('option')).toHaveLength(2);
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
  expect(defi.getState().depart).toEqual({ libelle: 'Nanterre', lat: 48.89, lon: 2.2 });
  expect(screen.getByRole('heading', { name: 'Écran tirage' })).toBeInTheDocument();
});

it('choix au clic', async () => {
  afficher();
  await userEvent.type(screen.getByRole('combobox'), 'Nant');
  await userEvent.click(await screen.findByRole('option', { name: 'Nantes' }));
  expect(defi.getState().depart?.libelle).toBe('Nantes');
});

it('ne demande la position qu’à l’appui, et l’utilise', async () => {
  const getCurrentPosition = vi.fn((ok: PositionCallback) => ok({ coords: { latitude: 47.2, longitude: -1.55 } } as GeolocationPosition));
  vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition } });
  afficher();
  expect(getCurrentPosition).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Utiliser ma position' }));
  expect(defi.getState().depart).toEqual({ libelle: 'ma position', lat: 47.2, lon: -1.55 });
});

it('position refusée : message, et la saisie reste utilisable', async () => {
  const getCurrentPosition = vi.fn((_ok: PositionCallback, ko: PositionErrorCallback) => ko({ code: 1 } as GeolocationPositionError));
  vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition } });
  afficher();
  await userEvent.click(screen.getByRole('button', { name: 'Utiliser ma position' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/position/i);
  expect(defi.getState().depart).toBeNull();
  expect(screen.getByRole('combobox')).toBeEnabled();
});

it('position hors métropole : refusée avec explication', async () => {
  const getCurrentPosition = vi.fn((ok: PositionCallback) => ok({ coords: { latitude: 40.71, longitude: -74.0 } } as GeolocationPosition));
  vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition } });
  afficher();
  await userEvent.click(screen.getByRole('button', { name: 'Utiliser ma position' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/métropole/i);
  expect(defi.getState().depart).toBeNull();
});

it('aucun résultat : le dit', async () => {
  chercher.mockResolvedValue([]);
  afficher();
  await userEvent.type(screen.getByRole('combobox'), 'zzzz');
  expect(await screen.findByText(/Aucun résultat/)).toBeInTheDocument();
});

it('Entrée pendant une recherche en cours : ne valide pas une suggestion périmée', async () => {
  afficher();
  const champ = screen.getByRole('combobox');
  await userEvent.type(champ, 'Nan');
  await screen.findByRole('option', { name: 'Nantes' });
  chercher.mockReturnValue(new Promise(() => undefined));
  await userEvent.type(champ, 'cy{Enter}');
  expect(defi.getState().depart).toBeNull();
  expect(screen.queryByRole('heading', { name: 'Écran tirage' })).toBeNull();
});

it('départ déjà choisi : il est rappelé hors du champ, qui reste vide, et on peut le garder ou en changer', async () => {
  defi.getState().definirDepart({ libelle: 'ma position', lat: 48.85, lon: 2.35 });
  afficher();
  const champ = screen.getByRole('combobox');
  expect(champ).toHaveValue('');
  expect(champ).not.toHaveAttribute('placeholder', 'ma position');
  expect(screen.getByText(/Départ actuel/)).toHaveTextContent('ma position');
  expect(screen.getByRole('button', { name: 'Garder ce départ' })).toBeInTheDocument();
  await userEvent.type(champ, 'Nant');
  await userEvent.click(await screen.findByRole('option', { name: 'Nantes' }));
  expect(defi.getState().depart?.libelle).toBe('Nantes');
});

it('premier choix : aucun départ actuel affiché', () => {
  afficher();
  expect(screen.queryByText(/Départ actuel/)).toBeNull();
  expect(screen.queryByRole('button', { name: 'Garder ce départ' })).toBeNull();
});

it('« Étape 1 » seulement au tout début', () => {
  const { unmount } = afficher();
  expect(screen.getByText('Étape 1')).toBeInTheDocument();
  unmount();
  defi.getState().definirDepart({ libelle: 'Nantes', lat: 47.2184, lon: -1.5536 });
  afficher();
  expect(screen.queryByText('Étape 1')).toBeNull();
});

it('« Garder ce départ » mène au tirage sans rien changer', async () => {
  const nantes = { libelle: 'Nantes', lat: 47.2184, lon: -1.5536 };
  defi.getState().definirDepart(nantes);
  afficher();
  await userEvent.click(screen.getByRole('button', { name: 'Garder ce départ' }));
  expect(screen.getByRole('heading', { name: 'Écran tirage' })).toBeInTheDocument();
  expect(defi.getState().depart).toEqual(nantes);
});
