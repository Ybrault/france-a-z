/** Ponctuation française : jamais de « ? », « : », « km »… seul en début de ligne. L'espace qui précède devient insécable. */
const INSECABLE = '\u00a0';
const AVANT = / (?=[?!:;»·–—](?:[\s\u00a0.,)…»?!]|$))/g;
const GUILLEMET = /« /g;
const DE_A_A_Z = /\bA (à|au) Z\b/g;
const UNITE = /(\d) (?=(?:km|m|h|min|ans?|km²|m²)(?![\p{L}\d])|[%€])/gu;

export const typographie = (texte: string): string =>
  texte.includes(' ')
    ? texte.replace(AVANT, INSECABLE).replace(GUILLEMET, `«${INSECABLE}`).replace(UNITE, `$1${INSECABLE}`).replace(DE_A_A_Z, `A${INSECABLE}$1${INSECABLE}Z`)
    : texte;
