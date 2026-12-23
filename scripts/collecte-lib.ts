import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { LETTRES, type Commune, type TupleCommune } from '../src/domaine/types';

/** Réponses brutes gardées ici (hors dépôt) : une collecte interrompue reprend où elle s'est arrêtée. */
export const BRUT = '.collecte';
const AGENT = 'open-data-cache-builder/1.0';
export const pause = (ms: number) => new Promise((fin) => setTimeout(fin, ms));

export async function toutesLesCommunes(): Promise<Commune[]> {
  const listes = await Promise.all(LETTRES.map(async (l) => JSON.parse(await readFile(`public/donnees/communes/${l}.json`, 'utf8')) as TupleCommune[]));
  return listes.flat().map(([code, nom, lat, lon, pop, dep]) => ({ code, nom, lat, lon, pop, dep })).sort((a, b) => a.code.localeCompare(b.code));
}

export function paquets<T>(liste: T[], taille: number): T[][] {
  return Array.from({ length: Math.ceil(liste.length / taille) }, (_, i) => liste.slice(i * taille, (i + 1) * taille));
}

/** Appel poli : un seul à la fois par service, attente croissante en cas d'erreur ou de limitation. */
export async function demander<T>(url: string, init: RequestInit, valide: (r: T) => string | null = () => null, essais = 8): Promise<T> {
  let motif = '';
  for (let n = 0; n < essais; n++) {
    let attente = Math.min(120, 5 * 2 ** n);
    try {
      const r = await fetch(url, { ...init, headers: { 'User-Agent': AGENT, ...init.headers }, signal: AbortSignal.timeout(300_000) });
      if (r.ok) {
        const json = (await r.json()) as T;
        const defaut = valide(json);
        if (!defaut) return json;
        motif = defaut;
      } else {
        motif = `HTTP ${r.status}`;
        attente = Math.max(attente, Number(r.headers.get('retry-after')) || 0);
      }
    } catch (e) {
      motif = String(e).slice(0, 120);
    }
    console.log(`    nouvel essai dans ${attente} s (${motif})`);
    await pause(attente * 1000);
  }
  throw new Error(`abandon : ${motif}`);
}

/** Renvoie le résultat déjà gardé, sinon le collecte et l'écrit d'un bloc. */
export async function garder<T>(cle: string, collecter: () => Promise<T>): Promise<{ donnees: T; neuf: boolean }> {
  const fichier = `${BRUT}/${cle}.json`;
  if (existsSync(fichier)) return { donnees: JSON.parse(await readFile(fichier, 'utf8')) as T, neuf: false };
  const donnees = await collecter();
  await mkdir(dirname(fichier), { recursive: true });
  await writeFile(`${fichier}.tmp`, JSON.stringify(donnees));
  await rename(`${fichier}.tmp`, fichier);
  return { donnees, neuf: true };
}
