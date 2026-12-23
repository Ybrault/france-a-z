import type { Commune, Lettre, Point, TupleCommune } from '../domaine/types';

const cache = new Map<string, Promise<unknown>>();

function charger<T>(chemin: string, convertir: (brut: unknown) => T): Promise<T> {
  const connu = cache.get(chemin);
  if (connu) return connu as Promise<T>;
  const promesse = fetch(`${import.meta.env.BASE_URL}donnees/${chemin}`)
    .then((r) => {
      if (!r.ok) throw new Error(`Chargement de ${chemin} impossible (${r.status})`);
      return r.json();
    })
    .then(convertir)
    .catch((e) => {
      cache.delete(chemin);
      throw e;
    });
  cache.set(chemin, promesse);
  return promesse;
}

export type PointNomme = Point & { nom: string };
const versPoints = (brut: unknown): PointNomme[] => (brut as [number, number, string][]).map(([lat, lon, nom]) => ({ lat, lon, nom: nom ?? '' }));

export function chargerCommunes(lettre: Lettre): Promise<Commune[]> {
  return charger(`communes/${lettre}.json`, (brut) =>
    (brut as TupleCommune[]).map(([code, nom, lat, lon, pop, dep]) => ({ code, nom, lat, lon, pop, dep })),
  );
}

export const chargerGares = (): Promise<PointNomme[]> => charger('gares.json', versPoints);
export const chargerAeroports = (): Promise<PointNomme[]> => charger('aeroports.json', versPoints);

export function viderCache(): void {
  cache.clear();
}
