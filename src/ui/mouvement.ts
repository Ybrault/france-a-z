import { useEffect, useState } from 'react';

/** Vrai si l'utilisateur a demandé moins d'animations (ou si le navigateur ne sait pas répondre). */
export function animationsReduites(): boolean {
  return typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Fait défiler un nombre vers sa nouvelle valeur. Sans animation : la valeur directe. */
export function useCompteur(cible: number, dureeMs = 500): number {
  const [affiche, setAffiche] = useState(cible);
  useEffect(() => {
    if (animationsReduites()) return;
    let image = 0;
    let depart: number | null = null;
    let origine: number | null = null;
    const pas = (t: number) => {
      depart ??= t;
      const avancement = Math.min(1, (t - depart) / dureeMs);
      const adouci = 1 - (1 - avancement) ** 3;
      setAffiche((courant) => {
        origine ??= courant;
        return Math.round(origine + (cible - origine) * adouci);
      });
      if (avancement < 1) image = requestAnimationFrame(pas);
    };
    image = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(image);
  }, [cible, dureeMs]);
  return animationsReduites() ? cible : affiche;
}
