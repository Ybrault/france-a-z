import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Mesure d'audience GoatCounter : une image de 1 pixel, sans cookie ni script extérieur.
 * Inactive tant que VITE_GOATCOUNTER (code du compte) est vide. Le point de départ du visiteur n'est jamais transmis.
 */
export const compteStats = () => (/^[a-z0-9-]+$/.test(import.meta.env.VITE_GOATCOUNTER ?? '') ? (import.meta.env.VITE_GOATCOUNTER as string) : null);

const PAGES = ['/', '/depart', '/tirage', '/fiche', '/alphabet', '/comment-ca-marche', '/mentions'];
export const pageComptee = (chemin: string) => {
  const page = `/${chemin.split('/')[1]}`;
  return PAGES.includes(page) ? page : '/introuvable';
};

function envoyer(parametres: Record<string, string>) {
  const compte = compteStats();
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (!compte || nav.doNotTrack === '1' || nav.globalPrivacyControl || nav.webdriver) return;
  const q = new URLSearchParams({ ...parametres, rnd: Math.random().toString(36).slice(2) });
  new Image().src = `https://${compte}.goatcounter.com/count?${q}`;
}

export const compterEvenement = (nom: string) => envoyer({ p: nom, e: 'true' });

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
