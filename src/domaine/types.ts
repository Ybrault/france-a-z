export type Point = { lat: number; lon: number };
export type Commune = { code: string; nom: string; lat: number; lon: number; pop: number; dep: string };
export type TupleCommune = [code: string, nom: string, lat: number, lon: number, pop: number, dep: string];
export type Transport = 'voiture' | 'train' | 'avion';
export type Duree = 'weekend' | 'semaine' | 'libre';
export type Reglages = { rayonKm: number | null; duree: Duree; transports: Transport[] };

export const LETTRES = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
] as const;
export type Lettre = (typeof LETTRES)[number];
