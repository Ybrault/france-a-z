import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { compterEvenement, pageComptee } from './compteur';
import { Audience } from './stats';

const envois: URL[] = [];
beforeEach(() => {
  envois.length = 0;
  vi.stubGlobal('Image', class { set src(u: string) { envois.push(new URL(u)); } });
  vi.stubEnv('VITE_GOATCOUNTER', 'essai');
  vi.stubGlobal('navigator', { ...navigator, webdriver: false, doNotTrack: null });
});
afterEach(() => vi.unstubAllEnvs());
const visiter = (chemin: string) => render(<MemoryRouter initialEntries={[chemin]}><Audience /></MemoryRouter>);

it('compte une page vue, sans le détail de la fiche', () => {
  visiter('/fiche/85004');
  expect(envois).toHaveLength(1);
  expect(envois[0].origin + envois[0].pathname).toBe('https://essai.goatcounter.com/count');
  expect(envois[0].searchParams.get('p')).toBe('/fiche');
});

it('adresse inconnue : regroupée, jamais transmise telle quelle', () => {
  expect(pageComptee('/nimporte/quoi')).toBe('/introuvable');
  expect(pageComptee('/')).toBe('/');
});

it('transmet la largeur de l’écran, sans sa hauteur ni sa finesse', () => {
  vi.stubGlobal('screen', { width: 393, height: 852 });
  visiter('/');
  expect(envois[0].searchParams.get('s')).toBe('393,0,1');
});

it('compte un événement', () => {
  compterEvenement('Tirage : Angles (85)');
  expect(envois[0].searchParams.get('p')).toBe('Tirage : Angles (85)');
  expect(envois[0].searchParams.get('e')).toBe('true');
});

it('rien n’est envoyé sans compte configuré, si le visiteur refuse le suivi, ou pour un robot de test', () => {
  vi.stubEnv('VITE_GOATCOUNTER', '');
  visiter('/');
  vi.stubEnv('VITE_GOATCOUNTER', 'essai');
  vi.stubGlobal('navigator', { ...navigator, doNotTrack: '1' });
  visiter('/');
  vi.stubGlobal('navigator', { ...navigator, doNotTrack: null, globalPrivacyControl: true });
  visiter('/');
  vi.stubGlobal('navigator', { ...navigator, globalPrivacyControl: false, webdriver: true });
  compterEvenement('x');
  expect(envois).toEqual([]);
});
