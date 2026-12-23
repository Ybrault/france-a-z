import { lettreDeCommune, sansArticle } from '../src/domaine/lettre';
import { LETTRES, type Lettre, type TupleCommune } from '../src/domaine/types';

export type CommuneApi = {
  nom: string;
  code: string;
  centre?: { coordinates: [lon: number, lat: number] } | null;
  population?: number;
  codeDepartement?: string;
};

const METROPOLE = /^(?:0[1-9]|[1-8]\d|9[0-5]|2A|2B)$/;
const arrondi = (n: number) => Math.round(n * 1e4) / 1e4;
const cle = (nom: string) => sansArticle(nom).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

/** Range les communes de métropole et de Corse par lettre, triées. */
export function versFichiers(brut: CommuneApi[]): Record<Lettre, TupleCommune[]> {
  const sortie = Object.fromEntries(LETTRES.map((l) => [l, [] as TupleCommune[]])) as Record<Lettre, TupleCommune[]>;
  for (const c of brut) {
    if (!c.centre?.coordinates || !c.codeDepartement || !METROPOLE.test(c.codeDepartement)) continue;
    const [lon, lat] = c.centre.coordinates;
    sortie[lettreDeCommune(c.nom)].push([c.code, c.nom, arrondi(lat), arrondi(lon), c.population ?? 0, c.codeDepartement]);
  }
  for (const l of LETTRES) sortie[l].sort((a, b) => cle(a[1]).localeCompare(cle(b[1]), 'fr') || a[0].localeCompare(b[0]));
  return sortie;
}
