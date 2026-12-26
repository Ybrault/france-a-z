import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { defi } from '../domaine/defi';
import type { Commune } from '../domaine/types';
import type { Fiche } from '../fiche/types';
import { FicheCommune } from './FicheCommune';

const nantes = { lat: 47.2184, lon: -1.5536, libelle: 'Nantes' };
const angles: Commune = { code: '85004', nom: 'Angles', lat: 46.4078, lon: -1.4006, pop: 3115, dep: '85' };
const reglages = { rayonKm: 150, duree: 'weekend' as const, transports: ['voiture' as const] };
const base: Fiche = { code: '85004', niveau: 'faits-bruts', aFaire: [], manger: [], dormir: [], personnalites: [], tournages: [], sources: [], manquantes: [], verifieeLe: '2026-12-23T12:00:00.000Z' };
const complete: Fiche = {
  ...base,
  presentation: 'Angles est une commune de Vendée.',
  aFaire: [{ titre: 'Tour de Moricq', texte: 'Château', lieu: { nom: 'Tour de Moricq', type: 'Château', lat: 46.39, lon: -1.42 } }, { titre: 'Musée voisin', texte: 'Musée · à 8 km' }],
  manger: [{ nom: 'Auberge de Moricq', type: 'Restaurant', lat: 46.4, lon: -1.4, detail: 'Cuisine française', horaires: 'Tu-Su 12:00-14:00' }],
  dormir: [{ nom: 'Camping Atlantique', type: 'Camping', lat: 46.4, lon: -1.4, distanceKm: 4 }],
  sources: [{ libelle: 'Wikipédia (CC BY-SA)', url: 'https://fr.wikipedia.org/wiki/Angles' }],
};

let reponse: Promise<Fiche>;
vi.mock('../fiche/source', () => ({ sourceFiches: { obtenir: () => reponse } }));
vi.mock('../donnees/charger', () => ({
  chargerOffices: vi.fn(async () => [{ nom: 'Office d’Angles', lat: 46.4, lon: -1.4, adresse: '1 place du Champ de Foire', cp: '85750', ville: 'Angles', tel: '02 51 97 56 12', mail: 'accueil@office.fr', site: 'https://office.fr/' }]),
  chargerGares: vi.fn(async () => [{ lat: 46.42, lon: -1.4, nom: 'Gare proche' }, { lat: 48, lon: 2, nom: 'Gare lointaine' }]),
}));

function afficher(code = '85004') {
  return render(
    <MemoryRouter initialEntries={[`/fiche/${code}`]}>
      <Routes>
        <Route path="/fiche/:code" element={<FicheCommune />} />
        <Route path="/alphabet" element={<h1>Écran alphabet</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  defi.getState().reinitialiser();
  defi.getState().definirDepart(nantes);
  defi.getState().enregistrerTirage('A', angles, reglages, 150);
  reponse = Promise.resolve(complete);
});

it('affiche l’en-tête tout de suite, avant l’arrivée de la fiche', () => {
  reponse = new Promise(() => {});
  afficher();
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Angles');
  const infos = screen.getByText(/Vendée \(85\)/);
  expect(infos).toHaveTextContent(/3.115 habitants/);
  expect(infos).toHaveTextContent(/9\d km de Nantes/);
  expect(screen.getByText(/Préparation de la fiche/)).toBeInTheDocument();
});

it('affiche les rubriques sourcées', async () => {
  afficher();
  expect(await screen.findByText('Angles est une commune de Vendée.')).toBeInTheDocument();
  const aFaire = screen.getByRole('region', { name: 'À faire' });
  expect(within(aFaire).getByText('Tour de Moricq')).toBeInTheDocument();
  expect(within(aFaire).getByText('Musée · à 8 km')).toBeInTheDocument();
  const manger = screen.getByRole('region', { name: 'Où manger' });
  expect(within(manger).getByText('Auberge de Moricq')).toBeInTheDocument();
  expect(within(manger).getByText(/Cuisine française/)).toBeInTheDocument();
  expect(within(screen.getByRole('region', { name: 'Où dormir' })).getByText(/à 4 km/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Wikipédia (CC BY-SA)' })).toHaveAttribute('href', 'https://fr.wikipedia.org/wiki/Angles');
  expect(screen.getByText(/Vérifiée le 23 décembre 2026/)).toBeInTheDocument();
});

it('masque personnalités et tournages quand il n’y en a pas, les montre sinon', async () => {
  afficher();
  await screen.findByText('Angles est une commune de Vendée.');
  expect(screen.queryByRole('region', { name: 'Personnalités' })).toBeNull();
  expect(screen.queryByRole('region', { name: 'Tournages' })).toBeNull();
});

it('montre personnalités et tournages quand ils existent', async () => {
  reponse = Promise.resolve({ ...complete, personnalites: [{ nom: 'Jeanne Martin', role: 'peintre' }], tournages: [{ titre: 'Le Film', annee: 1998 }] });
  afficher();
  expect(within(await screen.findByRole('region', { name: 'Personnalités' })).getByText('Jeanne Martin')).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Tournages' })).toHaveTextContent(/Le Film · 1998/);
});

it('rubrique vide : le dit sans rien inventer', async () => {
  reponse = Promise.resolve(base);
  afficher();
  expect(await screen.findByText(/Aucune adresse trouvée pour manger/)).toBeInTheDocument();
  expect(screen.getByText(/Aucun site répertorié/)).toBeInTheDocument();
});

it('source en panne : bandeau d’avertissement', async () => {
  reponse = Promise.resolve({ ...base, manquantes: ['OpenStreetMap'] });
  afficher();
  expect(await screen.findByRole('alert')).toHaveTextContent(/OpenStreetMap/);
});

it('s’y rendre : gare la plus proche, sans aéroport, liens d’itinéraire', async () => {
  afficher();
  const trajet = await screen.findByRole('region', { name: 'S’y rendre' });
  expect(await within(trajet).findByText(/Gare proche/)).toBeInTheDocument();
  expect(within(trajet).queryByText(/Aéroport/)).toBeNull();
  expect(within(trajet).getByText('Itinéraire')).toBeInTheDocument();
  expect(within(trajet).getByText('Google Maps')).toHaveAttribute('href', expect.stringContaining('46.4078'));
});

it('office de tourisme : adresse, téléphone, e-mail et site utilisables d’un toucher', async () => {
  afficher();
  const bloc = await screen.findByRole('region', { name: 'Office de tourisme' });
  expect(bloc).toHaveTextContent('1 place du Champ de Foire · 85750 Angles');
  expect(within(bloc).getByRole('link', { name: '02 51 97 56 12' })).toHaveAttribute('href', 'tel:0251975612');
  expect(within(bloc).getByRole('link', { name: 'accueil@office.fr' })).toHaveAttribute('href', 'mailto:accueil@office.fr');
  expect(within(bloc).getByRole('link', { name: 'Site internet' })).toHaveAttribute('href', 'https://office.fr/');
});

it('aucune rubrique vide annoncée « bientôt »', async () => {
  afficher();
  await screen.findByRole('region', { name: 'S’y rendre' });
  expect(screen.queryByText(/bientôt|partenaires/i)).toBeNull();
});

it('« J’ai fait cette lettre » marque la lettre et mène à l’alphabet', async () => {
  afficher();
  await userEvent.click(await screen.findByRole('button', { name: 'J’ai fait la lettre A' }));
  expect(defi.getState().lettres.A?.faite).toBe(true);
  expect(screen.getByRole('heading', { name: 'Écran alphabet' })).toBeInTheDocument();
});

it('lettre déjà faite : pas de bouton', async () => {
  defi.getState().marquerFaite('A');
  afficher();
  await screen.findByText('Angles est une commune de Vendée.');
  expect(screen.queryByRole('button', { name: /J’ai fait/ })).toBeNull();
});

it('commune jamais tirée : message et retour, sans plantage', () => {
  afficher('99999');
  expect(screen.getByText(/pas encore été tirée/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Mon alphabet/ })).toBeInTheDocument();
});

it('OpenStreetMap en panne : adresses dites indisponibles, pas « aucune », et bouton pour réessayer', async () => {
  reponse = Promise.resolve({ ...base, manquantes: ['OpenStreetMap'] });
  afficher();
  expect(await screen.findAllByText(/indisponibles? pour l’instant/)).toHaveLength(3);
  expect(screen.queryByText(/Aucun/)).not.toBeInTheDocument();
  reponse = Promise.resolve(complete);
  await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
  expect(await screen.findByText('Auberge de Moricq')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('photo qui ne charge pas : retirée', async () => {
  reponse = Promise.resolve({ ...complete, image: { url: 'https://upload.wikimedia.org/x.jpg', page: 'https://fr.wikipedia.org/wiki/Angles' } });
  const { container } = afficher();
  await screen.findByText('Auberge de Moricq');
  const img = container.querySelector('img.fiche__image')!;
  fireEvent.error(img);
  expect(container.querySelector('img.fiche__image')).toBeNull();
});

it('en bref : gentilé, superficie, altitude, site officiel et jumelages quand ils sont connus', async () => {
  reponse = Promise.resolve({ ...complete, enBref: { gentile: 'Angloises et Anglois', superficieKm2: 35.2, altitudesM: [2, 41], site: 'https://www.angles.fr/', jumelages: ['Namur (Belgique)'] } });
  afficher();
  const bref = await screen.findByRole('region', { name: 'En bref' });
  expect(bref).toHaveTextContent('Angloises et Anglois');
  expect(bref).toHaveTextContent('35,2 km²');
  expect(bref).toHaveTextContent('de 2 à 41 m');
  expect(bref).toHaveTextContent('Namur (Belgique)');
  expect(within(bref).getByRole('link', { name: 'Site officiel' })).toHaveAttribute('href', 'https://www.angles.fr/');
});

it('lettre cochée par erreur : se décoche, sauf si la suivante est déjà tirée', async () => {
  defi.getState().marquerFaite('A');
  afficher();
  await userEvent.click(await screen.findByRole('button', { name: 'Je ne l’ai pas encore faite' }));
  expect(defi.getState().lettres.A?.faite).toBe(false);
  expect(defi.getState().lettres.A?.commune?.nom).toBe('Angles');
  expect(defi.getState().lettreCourante()).toBe('A');
  expect(screen.getByRole('button', { name: 'J’ai fait la lettre A' })).toBeInTheDocument();
  act(() => {
    defi.getState().marquerFaite('A');
    defi.getState().enregistrerTirage('B', { ...angles, code: 'b1', nom: 'Bville' }, reglages, 150);
  });
  expect(screen.queryByRole('button', { name: 'Je ne l’ai pas encore faite' })).toBeNull();
  defi.getState().annulerFaite('A');
  expect(defi.getState().lettres.A?.faite).toBe(true);
});
