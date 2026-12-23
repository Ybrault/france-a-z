import { sourcesDe, versAFaire } from './construire';
import type { Fiche, Lieu } from './types';

/**
 * Fiches préparées à l'avance (npm run donnees:fiches) et servies avec le site : aucune attente, aucun service extérieur.
 * Les clés sont courtes et tout ce qui se déduit (sources, textes) est omis, pour des fichiers légers.
 */
export type FicheCompacte = {
  p?: string; w?: string; i?: string; b?: Fiche['enBref'];
  a?: Lieu[]; m?: Lieu[]; d?: Lieu[]; n?: Fiche['personnalites']; t?: Fiche['tournages'];
};
/** Un fichier : date de collecte et fiches de quelques communes voisines, par code INSEE. */
export type FichierFiches = { v: string; f: Record<string, FicheCompacte> };

export const cheminFiches = (code: string) => `fiches/${code.slice(0, 4)}.json`;

export function compacter(f: Fiche): FicheCompacte {
  const page = f.sources.find((s) => s.libelle.startsWith('Wikipédia'))?.url;
  const champs: FicheCompacte = {
    p: f.presentation, w: page, i: f.image?.url, b: f.enBref,
    a: f.aFaire.flatMap((x) => x.lieu ?? []), m: f.manger, d: f.dormir, n: f.personnalites, t: f.tournages,
  };
  return Object.fromEntries(Object.entries(champs).filter(([, v]) => v !== undefined && !(Array.isArray(v) && v.length === 0)));
}

export function deplier(code: string, c: FicheCompacte, verifieeLe: string): Fiche {
  const rubriques = {
    ...(c.b ? { enBref: c.b } : {}),
    aFaire: (c.a ?? []).map(versAFaire), manger: c.m ?? [], dormir: c.d ?? [], personnalites: c.n ?? [], tournages: c.t ?? [],
  };
  return {
    code,
    niveau: 'faits-bruts',
    ...(c.p ? { presentation: c.p } : {}),
    ...(c.i && c.w ? { image: { url: c.i, page: c.w } } : {}),
    ...rubriques,
    sources: sourcesDe(rubriques, c.w),
    manquantes: [],
    verifieeLe,
  };
}
