import { fireEvent, render, screen } from '@testing-library/react';
import { ATTENTE_APPLI_MS, Itineraire } from './Itineraire';

const angles = { lat: 46.4078, lon: -1.4006 };

it('propose les quatre applis, chacune avec la destination', () => {
  render(<Itineraire vers={angles} />);
  fireEvent.click(screen.getByText('Itinéraire'));
  const liens = ['Plans', 'Google Maps', 'Waze', 'Roole Map'].map((n) => screen.getByRole('link', { name: n }).getAttribute('href')!);
  for (const l of liens) expect(decodeURIComponent(l)).toContain('46.4078,-1.4006');
  expect(liens.map((l) => new URL(l).protocol)).toEqual(['https:', 'https:', 'https:', 'roolemap:']);
});

describe('Roole Map', () => {
  const assign = vi.fn();
  const montrer = (etat: string) => { Object.defineProperty(document, 'visibilityState', { value: etat, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); };
  beforeEach(() => {
    vi.useFakeTimers();
    assign.mockClear();
    vi.stubGlobal('location', { assign });
    render(<Itineraire vers={angles} />);
    fireEvent.click(screen.getByText('Roole Map'));
  });
  afterEach(() => { montrer('visible'); vi.unstubAllGlobals(); vi.useRealTimers(); });

  it('non installée : mène à son téléchargement', () => {
    vi.advanceTimersByTime(ATTENTE_APPLI_MS);
    expect(assign).toHaveBeenCalledWith('https://apps.apple.com/fr/app/id1621923838');
  });
  it('ouverte : rien d’autre ne se passe au retour', () => {
    montrer('hidden');
    vi.advanceTimersByTime(ATTENTE_APPLI_MS * 2);
    expect(assign).not.toHaveBeenCalled();
  });
});
