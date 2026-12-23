import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { envoyer, pageComptee } from './compteur';

let provenance: string | null = typeof document === 'undefined' ? '' : document.referrer;

/** Compte chaque changement d'écran ; le site d'origine n'est transmis qu'à l'arrivée. */
export function Audience() {
  const page = pageComptee(useLocation().pathname);
  useEffect(() => {
    envoyer({ p: page, ...(provenance ? { r: provenance } : {}) });
    provenance = null;
  }, [page]);
  return null;
}
