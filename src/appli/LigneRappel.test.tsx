import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { defi } from '../domaine/defi';
import { LETTRES } from '../domaine/types';
import { Menu } from '../ui/Menu';

const { notif } = vi.hoisted(() => ({ notif: { requestPermissions: vi.fn(), checkPermissions: vi.fn(), schedule: vi.fn(), cancel: vi.fn() } }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: notif }));

const ouvrir = async () => {
  render(<MemoryRouter><Menu /></MemoryRouter>);
  await userEvent.click(screen.getByRole('button', { name: 'Menu' }));
};
const rappel = () => screen.getByRole('switch', { name: 'Rappel du jeudi' });

beforeEach(() => {
  vi.stubEnv('VITE_APPLI', 'oui');
  vi.resetAllMocks();
  localStorage.clear();
  defi.getState().reinitialiser();
  notif.schedule.mockResolvedValue({ notifications: [] });
  notif.cancel.mockResolvedValue(undefined);
  return () => vi.unstubAllEnvs();
});

it('le rappel s’active et se coupe dans le menu', async () => {
  notif.requestPermissions.mockResolvedValue({ display: 'granted' });
  await ouvrir();
  expect(rappel()).toHaveAttribute('aria-checked', 'false');
  await userEvent.click(rappel());
  await vi.waitFor(() => expect(rappel()).toHaveAttribute('aria-checked', 'true'));
  expect(notif.schedule).toHaveBeenCalledTimes(1);
  await userEvent.click(rappel());
  expect(rappel()).toHaveAttribute('aria-checked', 'false');
  await vi.waitFor(() => expect(notif.cancel).toHaveBeenCalledTimes(2));
});

it('autorisation refusée : l’interrupteur reste coupé et dit quoi faire', async () => {
  notif.requestPermissions.mockResolvedValue({ display: 'denied' });
  await ouvrir();
  await userEvent.click(rappel());
  expect(await screen.findByRole('alert')).toHaveTextContent(/réglages de ton téléphone/);
  expect(rappel()).toHaveAttribute('aria-checked', 'false');
});

it('notifications coupées dans le téléphone : l’interrupteur ne se dit pas activé', async () => {
  localStorage.setItem('faz.rappel', 'oui');
  notif.checkPermissions.mockResolvedValue({ display: 'denied' });
  await ouvrir();
  await vi.waitFor(() => expect(rappel()).toHaveAttribute('aria-checked', 'false'));
  expect(notif.requestPermissions).not.toHaveBeenCalled();
});

it('pas de rappel sur le site, ni une fois l’alphabet terminé', async () => {
  LETTRES.forEach((l, i) => {
    defi.getState().enregistrerTirage(l, { code: `c${i}`, nom: `${l}ville`, lat: 46, lon: 2, pop: 2000, dep: '44' }, defi.getState().reglagesProposes(), 150);
    defi.getState().marquerFaite(l);
  });
  await ouvrir();
  expect(screen.queryByRole('switch', { name: /Rappel/ })).toBeNull();
  defi.getState().reinitialiser();
  await vi.waitFor(() => expect(rappel()).toBeInTheDocument());
  vi.stubEnv('VITE_APPLI', '');
  await userEvent.click(screen.getByRole('switch', { name: 'Mode sombre' }));
  expect(screen.queryByRole('switch', { name: /Rappel/ })).toBeNull();
});

it('le « i » explique le rappel et le choix du jeudi, sans l’activer', async () => {
  await ouvrir();
  const info = screen.getByRole('button', { name: 'À quoi sert le rappel ?' });
  expect(screen.getByText(/Pourquoi le jeudi/)).not.toBeVisible();
  await userEvent.click(info);
  expect(screen.getByText(/Pourquoi le jeudi/)).toBeVisible();
  expect(info).toHaveAttribute('aria-expanded', 'true');
  expect(notif.requestPermissions).not.toHaveBeenCalled();
  expect(rappel()).toHaveAttribute('aria-checked', 'false');
});
