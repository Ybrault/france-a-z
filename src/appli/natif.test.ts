import { afterEach, describe, expect, it, vi } from 'vitest';
import { baseFiches, partager, position, secousse, textePartage } from './natif';

const { impact, share, getCurrentPosition } = vi.hoisted(() => ({ impact: vi.fn(), share: vi.fn(), getCurrentPosition: vi.fn() }));
vi.mock('@capacitor/haptics', () => ({ Haptics: { impact }, ImpactStyle: { Heavy: 'HEAVY' } }));
vi.mock('@capacitor/share', () => ({ Share: { share } }));
vi.mock('@capacitor/geolocation', () => ({ Geolocation: { getCurrentPosition } }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('sur le site', () => {
  it('lit les fiches servies avec le site', () => expect(baseFiches()).toBe('/'));

  it('vibre par le navigateur, sans module natif', () => {
    const vibrate = vi.fn();
    vi.stubGlobal('navigator', { vibrate });
    secousse();
    expect(vibrate).toHaveBeenCalledOnce();
    expect(impact).not.toHaveBeenCalled();
  });
});

describe('dans l’appli', () => {
  it('lit les fiches sur le site en ligne', () => {
    vi.stubEnv('VITE_APPLI', 'oui');
    expect(baseFiches()).toBe('https://abecedetour.fr/');
  });

  it('fait sentir l’impact', async () => {
    vi.stubEnv('VITE_APPLI', 'oui');
    impact.mockResolvedValue(undefined);
    secousse();
    await vi.waitFor(() => expect(impact).toHaveBeenCalledWith({ style: 'HEAVY' }));
  });

  it('demande la position au système', async () => {
    vi.stubEnv('VITE_APPLI', 'oui');
    getCurrentPosition.mockResolvedValue({ coords: { latitude: 47.2, longitude: -1.5 } });
    expect(await position()).toEqual({ lat: 47.2, lon: -1.5 });
  });

  it('partage la commune, jamais le point de départ, et accepte l’abandon', async () => {
    share.mockRejectedValue(new Error('Share canceled'));
    await expect(partager(textePartage('A', { nom: 'Auray' }, 'Morbihan'))).resolves.toBeUndefined();
    expect(share).toHaveBeenCalledWith({ text: 'Ma lettre A : Auray (Morbihan). Et toi, où le hasard t’emmène ?', url: 'https://abecedetour.fr' });
  });
});
