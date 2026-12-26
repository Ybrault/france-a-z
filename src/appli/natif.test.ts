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

  it('partage par la feuille du téléphone, et se tait si on la referme', async () => {
    const feuille = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new DOMException('', 'AbortError'));
    const writeText = vi.fn();
    vi.stubGlobal('navigator', { share: feuille, clipboard: { writeText } });
    expect(await partager('Ma lettre A')).toBe('ouvert');
    expect(feuille).toHaveBeenCalledWith({ text: 'Ma lettre A', url: 'https://abcdetour.fr' });
    expect(await partager('Ma lettre A')).toBe('ouvert');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('sans feuille de partage, ou si elle est refusée : copie le message ; sinon le dit', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    expect(await partager('Ma lettre A')).toBe('copie');
    expect(writeText).toHaveBeenCalledWith('Ma lettre A https://abcdetour.fr');
    vi.stubGlobal('navigator', { share: vi.fn().mockRejectedValue(new DOMException('', 'NotAllowedError')), clipboard: { writeText } });
    expect(await partager('Ma lettre A')).toBe('copie');
    vi.stubGlobal('navigator', {});
    expect(await partager('Ma lettre A')).toBe('echec');
  });
});

describe('dans l’appli', () => {
  it('lit les fiches sur le site en ligne', () => {
    vi.stubEnv('VITE_APPLI', 'oui');
    expect(baseFiches()).toBe('https://abcdetour.fr/');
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
    vi.stubEnv('VITE_APPLI', 'oui');
    share.mockRejectedValue(new Error('Share canceled'));
    await expect(partager(textePartage('A', { nom: 'Auray' }, 'Morbihan'))).resolves.toBe('ouvert');
    expect(share).toHaveBeenCalledWith({ text: 'Ma lettre A : Auray (Morbihan). Et toi, où le hasard t’emmène ?', url: 'https://abcdetour.fr' });
  });
});
