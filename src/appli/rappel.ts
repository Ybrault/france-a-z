import { typographie } from '../typo/typographie';
import type { Commune, Lettre } from '../domaine/types';

/** Rappel du jeudi, 18 h 30 : le week-end se prépare. Programmé sur l'appareil, rien ne passe par un serveur. */
const CLE = 'faz.rappel';
const ID = 1;
export const QUAND = { weekday: 5, hour: 18, minute: 30 }; // 1 = dimanche

export type Etape = { lettre: Lettre | null; commune: Commune | null };

export function message({ lettre, commune }: Etape): { title: string; body: string } | null {
  if (!lettre) return null; // alphabet terminé
  return commune
    ? { title: typographie(`Lettre ${lettre} : ${commune.nom} t’attend`), body: typographie('Et si c’était ce week-end ? Tout est prêt dans ta fiche.') }
    : { title: `Ta lettre ${lettre} n’est pas encore tirée`, body: 'Un tirage, et ton week-end a une destination.' };
}

export function rappelActif(): boolean {
  try {
    return localStorage.getItem(CLE) === 'oui';
  } catch {
    return false;
  }
}

/** Le téléphone laisse-t-il encore passer les notifications ? Ne pose jamais la question au joueur. */
export async function rappelAutorise(): Promise<boolean> {
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  const { display } = await LocalNotifications.checkPermissions().catch(() => ({ display: 'denied' }));
  return display === 'granted';
}

function memoriser(actif: boolean) {
  try {
    localStorage.setItem(CLE, actif ? 'oui' : 'non');
  } catch {
    // Stockage indisponible : le rappel vaut quand même pour cette fois.
  }
}

async function programmer(etape: Etape) {
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  await LocalNotifications.cancel({ notifications: [{ id: ID }] });
  const texte = message(etape);
  if (texte) await LocalNotifications.schedule({ notifications: [{ id: ID, ...texte, schedule: { on: QUAND, repeats: true } }] });
}

/** Renvoie faux si l'autorisation est refusée. */
export async function activerRappel(etape: Etape): Promise<boolean> {
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  const { display } = await LocalNotifications.requestPermissions();
  if (display !== 'granted') return false;
  await programmer(etape);
  memoriser(true);
  return true;
}

export async function couperRappel(): Promise<void> {
  memoriser(false);
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  await LocalNotifications.cancel({ notifications: [{ id: ID }] });
}

/** Le texte suit l'avancement : à rappeler dès qu'une lettre est tirée ou faite. */
export async function actualiserRappel(etape: Etape): Promise<void> {
  if (rappelActif()) await programmer(etape).catch(() => undefined);
}
