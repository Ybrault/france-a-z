import type { Lettre } from './types';

const ARTICLE = /^(?:(?:les|le|la)\s+|l['’])/i;

/** Nom sans article initial : « Le Mans » → « Mans ». */
export function sansArticle(nom: string): string {
  const reste = nom.trim().replace(ARTICLE, '');
  return reste.length > 0 ? reste : nom.trim();
}

/** Première lettre du nom officiel, sans accent, article initial ignoré. */
export function lettreDeCommune(nom: string): Lettre {
  const brut = sansArticle(nom)
    .replace(/[Œœ]/g, 'OE')
    .replace(/[Ææ]/g, 'AE')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  const m = brut.match(/[A-Z]/);
  if (!m) throw new Error(`Nom de commune sans lettre : « ${nom} »`);
  return m[0] as Lettre;
}
