import type { Commune, Point } from '../domaine/types';

export type Office = Point & {
  nom: string; adresse?: string; cp?: string; ville?: string; tel?: string; mail?: string; site?: string;
  /** Distance à la commune, absente quand l'office est sur place. */
  km?: number;
};
/** Un fichier par département : ses offices utiles, puis pour chaque commune les rangs dans cette liste et la distance (0 : sur place). */
export type FichierOffices = { o: Office[]; c: Record<string, [rang: number, km: number][]> };

export const cheminOffices = (c: Pick<Commune, 'dep'>) => `offices/${c.dep}.json`;
export const officesDe = (code: string, f: FichierOffices): Office[] => (f.c[code] ?? []).map(([rang, km]) => ({ ...f.o[rang], ...(km ? { km } : {}) }));
