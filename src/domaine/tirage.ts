import type { Commune } from './types';

export type Hasard = () => number;

/** Hasard cryptographique uniforme dans [0, 1). */
export const hasardCrypto: Hasard = () => {
  const t = new Uint32Array(1);
  crypto.getRandomValues(t);
  return t[0] / 2 ** 32;
};

/** Tirage équiprobable, sans pondération. */
export function tirer(communes: Commune[], hasard: Hasard = hasardCrypto): Commune {
  if (communes.length === 0) throw new Error('Aucune commune à tirer');
  const i = Math.min(communes.length - 1, Math.floor(hasard() * communes.length));
  return communes[i];
}

export const RELANCES_MAX = 2;

export function peutRelancer(relancesFaites: number, admissiblesRestantes: number): boolean {
  return relancesFaites < RELANCES_MAX && admissiblesRestantes > 0;
}
