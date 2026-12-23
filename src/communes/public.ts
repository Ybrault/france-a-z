import { distanceKm } from '../domaine/geo';
import type { Commune } from '../domaine/types';
import type { FicheCompacte } from '../fiche/pretes';

/** Nombre de pages publiques. Volontairement limité : des milliers de pages maigres desservent tout le site auprès des moteurs. */
export const PAGES_MAX = 2000;

export const slug = (c: Pick<Commune, 'nom' | 'code'>) =>
  `${c.nom.replace(/[Œœ]/g, 'oe').replace(/[Ææ]/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '')}-${c.code}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const adresse = (c: Pick<Commune, 'nom' | 'code'>) => `/commune/${slug(c)}`;

export const aLaCommune = (nom: string) => (/^Le /.test(nom) ? `au ${nom.slice(3)}` : /^Les /.test(nom) ? `aux ${nom.slice(4)}` : `à ${nom}`);

const assezRemplie = (f: FicheCompacte | undefined): f is FicheCompacte =>
  !!f && !!f.i && (f.p?.length ?? 0) >= 250 && (f.a?.length ?? 0) >= 5 && (f.m?.length ?? 0) >= 3 && (f.d?.length ?? 0) >= 1;

const richesse = (f: FicheCompacte) =>
  Math.min(f.p?.length ?? 0, 900) / 90 + (f.m?.length ?? 0) + (f.d?.length ?? 0) + (f.n?.length ?? 0) + (f.t?.length ?? 0) + (f.b ? Object.keys(f.b).length : 0);

/** Communes assez remplies pour mériter une page, les plus riches et peuplées d'abord. */
export function choisir(communes: Commune[], fiches: Map<string, FicheCompacte>, max = PAGES_MAX): Commune[] {
  return communes
    .flatMap((c) => {
      const f = fiches.get(c.code);
      return assezRemplie(f) ? [{ c, note: richesse(f) + 8 * Math.log10(Math.max(c.pop, 1)) }] : [];
    })
    .sort((a, b) => b.note - a.note || a.c.code.localeCompare(b.c.code))
    .slice(0, max)
    .map(({ c }) => c);
}

export const voisines = (c: Commune, liste: Commune[], n: number): Commune[] =>
  liste.filter((x) => x.code !== c.code).map((x) => ({ x, km: distanceKm(c, x) })).sort((a, b) => a.km - b.km).slice(0, n).map(({ x }) => x);
