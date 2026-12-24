import type { Point } from '../domaine/types';

/**
 * À sa vraie place, la Corse est loin à droite et déséquilibre la carte. Comme sur beaucoup de cartes de France, elle est
 * rapprochée du continent. Décalage horizontal, en part de l'échelle de la projection (environ 135 km) ; les distances
 * affichées et le tirage utilisent toujours les vraies coordonnées.
 */
export const DECALAGE_CORSE = -0.0216;

export const estEnCorse = (p: Point) => p.lon > 8.4 && p.lat < 43.2;
