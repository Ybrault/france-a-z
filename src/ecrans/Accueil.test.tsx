import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { defi } from '../domaine/defi';
import { lettreDeCommune } from '../domaine/lettre';
import { LETTRES } from '../domaine/types';
import vitrine from '../donnees/vitrine.json';
import { simulerAnimations } from '../test-setup';
import { Accueil } from './Accueil';

const afficher = () => render(<MemoryRouter><Accueil /></MemoryRouter>);
beforeEach(() => defi.getState().reinitialiser());

it('la vitrine propose 4 communes par lettre, qui commencent bien par cette lettre', () => {
  for (const l of LETTRES) {
    expect(vitrine[l]).toHaveLength(4);
    for (const v of vitrine[l]) expect(lettreDeCommune(v.nom)).toBe(l);
  }
});

it('explique le principe et invite à commencer', () => {
  afficher();
  expect(screen.getByText((_, e) => e?.tagName === 'P' && e.textContent === 'Abécédétour')).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('26 lettres. 26 destinations. Une aventure près de chez toi.');
  expect(screen.getByText('Laisse le hasard décider')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Commencer mon alphabet' })).toHaveAttribute('href', '/depart');
});

it('montre la lettre en grand avec ses communes, l’initiale mise en avant même après un article', () => {
  const { container } = afficher();
  expect(container.querySelector('.accueil__lettre')).toHaveTextContent('A');
  expect([...container.querySelectorAll('.accueil__vitrine li')].map((li) => li.textContent)).toEqual(['Annecy', 'Arles', 'Amiens', 'Ajaccio']);
});

it('fait défiler les lettres ; Le Havre met le H en avant', () => {
  vi.useFakeTimers();
  simulerAnimations(false);
  const { container } = afficher();
  act(() => { vi.advanceTimersByTime(2800 * 7); });
  expect(container.querySelector('.accueil__lettre')).toHaveTextContent('H');
  const havre = [...container.querySelectorAll('.accueil__vitrine li')].find((li) => li.textContent === 'Le Havre')!;
  expect(havre.querySelector('b')).toHaveTextContent('H');
  vi.useRealTimers();
});

it('défi en cours : propose de reprendre', () => {
  defi.getState().definirDepart({ lat: 47.2, lon: -1.5, libelle: 'Nantes' });
  defi.getState().enregistrerTirage('A', { code: '1', nom: 'Angles', lat: 46.4, lon: -1.4, pop: 3000, dep: '85' }, { rayonKm: 150, duree: 'weekend', transports: ['voiture'] }, 150);
  afficher();
  expect(screen.getByRole('link', { name: 'Reprendre à la lettre A' })).toHaveAttribute('href', '/tirage');
});
