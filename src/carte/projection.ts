import { geoConicConformal } from 'd3-geo';
import type { Point } from '../domaine/types';
import { DECALAGE_CORSE, estEnCorse } from './corse';
import parametres from './projection-parametres.json';

export const LARGEUR = 1000;
export const HAUTEUR = 1000;

/** Même projection que `scripts/construire-carte.ts` : paramètres figés à la construction. */
const projection = geoConicConformal()
  .parallels([44, 49])
  .rotate([-3, 0])
  .center([0, 46.5])
  .scale(parametres.echelle)
  .translate(parametres.translation as [number, number]);

export function projeter(p: Point): [x: number, y: number] {
  const [x, y] = projection([p.lon, p.lat]) ?? [0, 0];
  const decalage = estEnCorse(p) ? DECALAGE_CORSE * parametres.echelle : 0;
  return [Math.round((x + decalage) * 10) / 10, Math.round(y * 10) / 10];
}

/** Rayon en pixels d'un cercle de `km` autour de `depart` (projection conforme : un cercle reste un cercle). */
export function rayonEnPixels(depart: Point, km: number): number {
  const [x0, y0] = projection([depart.lon, depart.lat]) ?? [0, 0];
  const [x1, y1] = projection([depart.lon, depart.lat + km / 111.195]) ?? [0, 0];
  return Math.hypot(x1 - x0, y1 - y0);
}
