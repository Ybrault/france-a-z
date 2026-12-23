import { writeFile } from 'node:fs/promises';

/** Gares de voyageurs (SNCF, licence ouverte). */
const URL_GARES = 'https://ressources.data.sncf.com/api/explore/v2.1/catalog/datasets/gares-de-voyageurs/exports/json';
const DOSSIER = new URL('../public/donnees/', import.meta.url);

type Tuple = [lat: number, lon: number, nom: string];
const arrondi = (n: number) => Math.round(n * 1e4) / 1e4;
const enMetropole = (lat: number, lon: number) => lat > 41 && lat < 51.5 && lon > -5.5 && lon < 10;

type GareApi = { nom: string; position_geographique?: { lon: number; lat: number } | null };
const garesBrutes = (await (await fetch(URL_GARES)).json()) as GareApi[];
const gares: Tuple[] = garesBrutes
  .filter((g) => g.position_geographique && enMetropole(g.position_geographique.lat, g.position_geographique.lon))
  .map((g) => [arrondi(g.position_geographique!.lat), arrondi(g.position_geographique!.lon), g.nom]);

await writeFile(new URL('gares.json', DOSSIER), JSON.stringify(gares));
console.log(`${gares.length} gares`);
