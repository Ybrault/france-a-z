import { lettreDeCommune } from '../domaine/lettre';
import type { Point } from '../domaine/types';
import { chargerCommunes } from './charger';

export type Lieu = Point & { libelle: string };

const URL_API = 'https://api-adresse.data.gouv.fr/search/';
const DELAI_API_MS = 4000;
export const enMetropole = (p: Point) => p.lat > 41 && p.lat < 51.5 && p.lon > -5.5 && p.lon < 10;
const simple = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Repli hors ligne : cherche parmi les communes embarquées. */
export async function chercherCommuneLocale(q: string): Promise<Lieu[]> {
  let lettre;
  try {
    lettre = lettreDeCommune(q);
  } catch {
    return [];
  }
  const cherche = simple(q.trim());
  const communes = await chargerCommunes(lettre).catch(() => []);
  return communes
    .filter((c) => simple(c.nom).includes(cherche))
    .sort((a, b) => b.pop - a.pop)
    .slice(0, 5)
    .map((c) => ({ libelle: `${c.nom} (${c.dep})`, lat: c.lat, lon: c.lon }));
}

type Reponse = { features?: { properties?: { label?: string }; geometry?: { coordinates?: [number, number] } }[] };

/** Recherche d'adresse (API Adresse de l'État), avec repli sur les communes embarquées si l'API ne répond pas. */
export async function chercherAdresse(q: string, signal?: AbortSignal): Promise<Lieu[]> {
  const texte = q.trim();
  if (texte.length < 3) return [];
  // API lente ou muette : au bout de 4 s on abandonne et on cherche dans les communes embarquées.
  const controle = new AbortController();
  const annuler = () => controle.abort();
  signal?.addEventListener('abort', annuler);
  if (signal?.aborted) controle.abort();
  let expire = false;
  const minuterie = setTimeout(() => { expire = true; controle.abort(); }, DELAI_API_MS);
  try {
    const r = await fetch(`${URL_API}?q=${encodeURIComponent(texte)}&limit=5`, { signal: controle.signal });
    if (!r.ok) throw new Error(String(r.status));
    const json = (await r.json()) as Reponse;
    return (json.features ?? [])
      .filter((f) => f.properties?.label && f.geometry?.coordinates)
      .map((f) => ({ libelle: f.properties!.label!, lat: f.geometry!.coordinates![1], lon: f.geometry!.coordinates![0] }))
      .filter(enMetropole);
  } catch (e) {
    if (!expire && (signal?.aborted || (e instanceof DOMException && e.name === 'AbortError'))) return [];
    return chercherCommuneLocale(texte);
  } finally {
    clearTimeout(minuterie);
    signal?.removeEventListener('abort', annuler);
  }
}
