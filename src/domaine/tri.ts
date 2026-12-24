import { parLaRoute } from './admissibles';
import type { Reglages } from './types';

const nombre = (n: number) => n.toLocaleString('fr-FR');

/** Ce que les réglages ont gardé, en clair : « 1 000 habitants ou plus · à 50 km ou plus ». Vide si rien n'est filtré. */
export function raisonDuTri({ popMin, popMax, transports }: Reglages, minKm: number, rayonKm: number | null): string {
  const raisons: string[] = [];
  if (popMin && popMax) raisons.push(`de ${nombre(popMin)} à ${nombre(popMax)} habitants`);
  else if (popMin) raisons.push(`${nombre(popMin)} habitants ou plus`);
  else if (popMax) raisons.push(`${nombre(popMax)} habitants au plus`);
  if (rayonKm !== null) raisons.push(minKm > 0 ? `entre ${nombre(minKm)} et ${nombre(rayonKm)} km` : `à ${nombre(rayonKm)} km au plus`);
  else if (minKm > 0) raisons.push(`à ${nombre(minKm)} km ou plus`);
  if (transports.includes('train') && !transports.some(parLaRoute)) raisons.push(transports.includes('velo') ? 'en train et à vélo' : 'en train');
  // Espaces insécables dans chaque raison et devant le point : une ligne ne coupe qu'entre deux raisons.
  return raisons.map((r) => r.replaceAll(' ', '\u00a0')).join('\u00a0· ');
}
