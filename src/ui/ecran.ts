import { useEffect } from 'react';

let premierAffichage = true;

/**
 * À appeler par chaque écran : nomme l'onglet et, à chaque changement d'écran, pose le focus sur le titre
 * (sans cela, clavier et lecteurs d'écran restent sur un élément disparu). Rien au tout premier affichage.
 * `focus: false` pour un écran qui place lui-même le focus (champ de saisie).
 */
export function useEcran(titre: string, focus = true) {
  useEffect(() => {
    document.title = `${titre} · Abécédétour`;
  }, [titre]);
  useEffect(() => {
    if (premierAffichage) {
      premierAffichage = false;
      return;
    }
    if (!focus) return;
    const h1 = document.querySelector<HTMLElement>('main h1');
    if (!h1) return;
    h1.tabIndex = -1;
    h1.focus({ preventScroll: true });
  }, [focus]);
}
