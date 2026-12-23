import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Commune } from '../domaine/types';
import { activerRappel, actualiserRappel, couperRappel, message, rappelActif } from './rappel';

const { notif } = vi.hoisted(() => ({ notif: { requestPermissions: vi.fn(), schedule: vi.fn(), cancel: vi.fn() } }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: notif }));

const auray: Commune = { code: '56007', nom: 'Auray', lat: 47.67, lon: -2.99, pop: 14207, dep: '56' };

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  notif.schedule.mockResolvedValue({ notifications: [] });
  notif.cancel.mockResolvedValue(undefined);
});

describe('rappel du jeudi', () => {
  it('nomme la commune tirée, sinon invite à tirer, et se tait une fois l’alphabet terminé', () => {
    expect(message({ lettre: 'A', commune: auray })?.title).toBe('Lettre A\u00a0: Auray t’attend');
    expect(message({ lettre: 'B', commune: null })?.title).toContain('Ta lettre B');
    expect(message({ lettre: null, commune: null })).toBeNull();
  });

  it('programme un seul rappel, chaque jeudi à 18 h 30', async () => {
    notif.requestPermissions.mockResolvedValue({ display: 'granted' });
    expect(await activerRappel({ lettre: 'A', commune: auray })).toBe(true);
    expect(rappelActif()).toBe(true);
    const [{ notifications }] = notif.schedule.mock.calls[0]!;
    expect(notifications).toHaveLength(1);
    expect(notifications[0].schedule).toEqual({ on: { weekday: 5, hour: 18, minute: 30 }, repeats: true });
  });

  it('reste coupé si l’autorisation est refusée', async () => {
    notif.requestPermissions.mockResolvedValue({ display: 'denied' });
    expect(await activerRappel({ lettre: 'A', commune: auray })).toBe(false);
    expect(rappelActif()).toBe(false);
    expect(notif.schedule).not.toHaveBeenCalled();
  });

  it('suit l’avancement seulement s’il est activé, et s’arrête à la fin', async () => {
    await actualiserRappel({ lettre: 'A', commune: auray });
    expect(notif.schedule).not.toHaveBeenCalled();
    notif.requestPermissions.mockResolvedValue({ display: 'granted' });
    await activerRappel({ lettre: 'A', commune: auray });
    await actualiserRappel({ lettre: null, commune: null });
    expect(notif.schedule).toHaveBeenCalledTimes(1);
    expect(notif.cancel).toHaveBeenCalledTimes(2);
    await couperRappel();
    expect(rappelActif()).toBe(false);
  });
});
