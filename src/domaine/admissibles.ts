import { distanceKm } from './geo';
import type { Commune, Point, Reglages, Transport } from './types';

export const GARE_MAX_KM = 10;
/** Avec un vélo dans le train, on peut finir le trajet à vélo depuis la gare. */
export const GARE_VELO_MAX_KM = 30;
/** Distance que l'on fait à vélo depuis chez soi, quand le vélo complète un autre transport. */
export const VELO_MAX_KM = 75;
export const MINIMUM_COMMUNES = 3;
export const RAYON_MAX_KM = 1000;
const FACTEUR_PALIER = 1.5;

/** Voiture ou moto : on va partout, aucun filtre. */
export const parLaRoute = (t: Transport) => t === 'voiture' || t === 'moto';

/** La commune d'où l'on part : le tirage ne la propose jamais, même sans distance minimale. */
export function estChezToi(commune: Commune, depart: Point & { libelle: string }): boolean {
  const km = distanceKm(depart, commune);
  // « Nantes », « Nantes (44) » ou « 12 rue de la Paix 44000 Nantes » ; la position du téléphone, elle, n'a pas de nom de ville.
  const lieu = depart.libelle.replace(/ \(\w+\)$/, '').replace(/^.*\b\d{5} /, '');
  return km < 2 || (km < 20 && lieu.toLowerCase() === commune.nom.toLowerCase());
}

export type Admissibles = { communes: Commune[]; rayonEffectifKm: number | null; minEffectifKm: number; elargi: boolean };

/** Renvoie un test « ce point est-il à `km` au plus d'un des `points` ? », indexé par grille. */
function procheDe(points: Point[], km: number): (p: Point) => boolean {
  const pas = 0.5; // degrés
  const grille = new Map<string, Point[]>();
  for (const p of points) {
    const k = `${Math.floor(p.lat / pas)}:${Math.floor(p.lon / pas)}`;
    const liste = grille.get(k);
    if (liste) liste.push(p);
    else grille.set(k, [p]);
  }
  return (c) => {
    const dLat = km / 111;
    const dLon = km / (111 * Math.max(0.2, Math.cos((c.lat * Math.PI) / 180)));
    for (let i = Math.floor((c.lat - dLat) / pas); i <= Math.floor((c.lat + dLat) / pas); i++) {
      for (let j = Math.floor((c.lon - dLon) / pas); j <= Math.floor((c.lon + dLon) / pas); j++) {
        const liste = grille.get(`${i}:${j}`);
        if (liste?.some((p) => distanceKm(c, p) <= km)) return true;
      }
    }
    return false;
  };
}

/**
 * Communes tirables pour une lettre : dans le rayon, de la taille voulue, joignables par l'un des transports cochés.
 * Si moins de 3 communes, le rayon est élargi par paliers (×1,5, puis toute la France).
 * Trop près du départ : écartée aussi. Ce minimum passe à la moitié du rayon s'il le dépasse,
 * et ne disparaît que si aucune commune de France n'est assez loin.
 * Les communes écartées sont retirées à la fin : une relance ne déclenche pas d'élargissement.
 */
export function communesAdmissibles(p: {
  communes: Commune[];
  depart: Point;
  reglages: Reglages;
  gares: Point[];
  exclues: string[];
}): Admissibles {
  const { transports, rayonKm } = p.reglages;
  const popMin = p.reglages.popMin ?? 0;
  const popMax = p.reglages.popMax ?? Infinity;
  const sansFiltre = transports.every((t) => t === 'velo') || transports.some(parLaRoute); // vélo seul : c'est le rayon qui limite
  const velo = transports.includes('velo');
  const presGare = transports.includes('train') ? procheDe(p.gares, velo ? GARE_VELO_MAX_KM : GARE_MAX_KM) : null;

  const joignables: { commune: Commune; km: number }[] = [];
  for (const commune of p.communes) {
    if (commune.pop < popMin || commune.pop > popMax) continue;
    const km = distanceKm(p.depart, commune);
    if (sansFiltre || (velo && km <= VELO_MAX_KM) || presGare?.(commune)) {
      joignables.push({ commune, km });
    }
  }

  // Un rayon nul ou invalide ne s'élargirait jamais (0 × 1,5 = 0) : on repart du plus petit palier.
  let rayon = rayonKm !== null && !(rayonKm > 0) ? 10 : rayonKm;
  let min = Math.max(0, p.reglages.minKm ?? 0);
  if (rayon !== null && min >= rayon) min = Math.round(rayon / 2);
  const dansRayon = () => joignables.filter((j) => j.km >= min && (rayon === null || j.km <= rayon));
  let retenues = dansRayon();
  while (retenues.length < MINIMUM_COMMUNES && rayon !== null) {
    rayon = rayon * FACTEUR_PALIER > RAYON_MAX_KM ? null : Math.round(rayon * FACTEUR_PALIER);
    retenues = dansRayon();
  }
  if (retenues.length === 0 && min > 0) {
    min = 0;
    retenues = dansRayon();
  }

  const exclues = new Set(p.exclues);
  return {
    communes: retenues.filter((j) => !exclues.has(j.commune.code)).map((j) => j.commune),
    rayonEffectifKm: rayon,
    minEffectifKm: min,
    elargi: rayon !== rayonKm,
  };
}
