export type Point = { lat: number; lon: number };
export type Commune = { code: string; nom: string; lat: number; lon: number; pop: number; dep: string };
export type TupleCommune = [code: string, nom: string, lat: number, lon: number, pop: number, dep: string];
export type Transport = 'voiture' | 'train' | 'velo' | 'avion';
export type Duree = 'weekend' | 'semaine' | 'libre';
export type Reglages = {
  rayonKm: number | null;
  duree: Duree;
  transports: Transport[];
  /** Nombre d'habitants minimum (absent ou 0 : aucun minimum). */
  popMin?: number;
  /** Nombre d'habitants maximum (absent ou null : aucun maximum). */
  popMax?: number | null;
  /** Distance minimale depuis le départ, en km (absente ou 0 : aucune). */
  minKm?: number;
};

export const LETTRES = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
] as const;
export type Lettre = (typeof LETTRES)[number];
