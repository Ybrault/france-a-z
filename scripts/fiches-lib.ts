import { lienSur, type ElementOsm } from '../src/fiche/construire';
import type { EnBref } from '../src/fiche/types';
import { distanceKm } from '../src/domaine/geo';
import type { Commune } from '../src/domaine/types';

const RAYON_MAX_KM = 12;
/** Un mot court ou une initiale avant le point (« J. », « av. », « St. ») ne termine pas une phrase. */
const FIN_DE_PHRASE = /(?<=[\p{L}\d»)]{3}[.!?])\s+(?=[\p{Lu}«\d])/u;

export function couperExtrait(brut: string, max: number): string {
  const texte = brut
    .replace(/\(\s*[,;:\s]*\)/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,)])/g, '$1')
    .trim();
  if (texte.length <= max) return texte;
  let garde = '';
  for (const phrase of texte.split(FIN_DE_PHRASE)) {
    const suite = garde ? `${garde} ${phrase}` : phrase;
    if (suite.length > max) break;
    garde = suite;
  }
  return garde || `${texte.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}

const cleCarre = (lat: number, lon: number) => `${Math.floor(lat)}_${Math.floor(lon)}`;

/** Carrés d'un degré touchés par les 12 km autour d'une commune : s'il en manque un, sa fiche serait incomplète. */
export function carresAutour(c: Commune): string[] {
  const dLat = RAYON_MAX_KM / 111;
  const dLon = dLat / Math.cos((c.lat * Math.PI) / 180);
  return [...new Set([-dLat, dLat].flatMap((y) => [-dLon, dLon].map((x) => cleCarre(c.lat + y, c.lon + x))))];
}

/** Rayon de recherche d'un lieu selon sa famille : les mêmes que la collecte en direct (src/fiche/source.ts). */
function rayon(tags: Record<string, string>, proche: number): number {
  if (/^(restaurant|cafe|bar|pub)$/.test(tags.amenity ?? '')) return proche;
  if (/^(hotel|guest_house|camp_site|chalet|hostel)$/.test(tags.tourism ?? '')) return proche * 2;
  if (tags.tourism || (tags.historic && tags.historic !== 'church')) return RAYON_MAX_KM;
  return proche;
}

export function grilleLieux(elements: Iterable<ElementOsm>) {
  const PAS = 0.1;
  const cases = new Map<string, ElementOsm[]>();
  const vus = new Set<string>();
  for (const e of elements) {
    const id = `${e.type}/${e.id}`;
    const lat = e.lat ?? e.center?.lat;
    const lon = e.lon ?? e.center?.lon;
    if (vus.has(id) || lat === undefined || lon === undefined || !e.tags?.name) continue;
    vus.add(id);
    const cle = `${Math.floor(lat / PAS)}_${Math.floor(lon / PAS)}`;
    const liste = cases.get(cle);
    if (liste) liste.push(e);
    else cases.set(cle, [e]);
  }
  return {
    taille: vus.size,
    autour(c: Commune): ElementOsm[] {
      const proche = c.pop > 50000 ? 5 : c.pop > 5000 ? 3.5 : 2.5;
      const y = Math.floor(c.lat / PAS);
      const x = Math.floor(c.lon / PAS);
      const trouves: ElementOsm[] = [];
      for (let i = y - 2; i <= y + 2; i++)
        for (let j = x - 2; j <= x + 2; j++)
          for (const e of cases.get(`${i}_${j}`) ?? [])
            if (distanceKm(c, { lat: (e.lat ?? e.center?.lat)!, lon: (e.lon ?? e.center?.lon)! }) <= rayon(e.tags!, proche)) trouves.push(e);
      return trouves;
    },
  };
}

type Ligne = Record<string, string>;
const connu = (t: string | undefined): t is string => !!t && !/^Q\d+$/.test(t);

export function enBref(l: Ligne | undefined, jumelages: Ligne[], surfaceHa?: number, altitudes?: [number, number]): EnBref | undefined {
  const villes = [...new Set(jumelages.filter((j) => connu(j.jLabel)).map((j) => (connu(j.paysLabel) ? `${j.jLabel} (${j.paysLabel})` : j.jLabel)))].slice(0, 6);
  const site = lienSur(l?.site);
  const r: EnBref = {
    ...(l?.gentile ? { gentile: l.gentile[0].toUpperCase() + l.gentile.slice(1) } : {}),
    ...(surfaceHa ? { superficieKm2: Math.round(surfaceHa / 10) / 10 } : {}),
    ...(altitudes && altitudes[0] >= -10 && altitudes[1] < 4900 ? { altitudesM: [Math.round(altitudes[0]), Math.round(altitudes[1])] } : {}),
    ...(site ? { site } : {}),
    ...(villes.length ? { jumelages: villes } : {}),
  };
  return Object.keys(r).length ? r : undefined;
}

export const meilleurs = <T extends { sl?: string }>(liste: T[], n: number): T[] => [...liste].sort((a, b) => Number(b.sl) - Number(a.sl)).slice(0, n);

export const photoUtile = (url: string | null | undefined): url is string =>
  !!url && /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(url) && !/\.svg|blason|logo|coat_of_arms|armoiries|\/map_|_map[._]|carte_|locator|drapeau|flag_of/i.test(url);

/** Adresse de la photo sans les paramètres de suivi ajoutés par l'API de Wikipédia. */
export const adressePhoto = (url: string): string => url.split('?')[0];
