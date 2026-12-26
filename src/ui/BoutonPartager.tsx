import { useEffect, useState } from 'react';
import { partager } from '../appli/natif';

const RETOUR = { copie: 'Message copié, à coller où tu veux', echec: 'Partage impossible sur ce navigateur' };

/** Partage de la commune tirée. Le message copié est annoncé dans le bouton, à l'endroit où l'on vient d'appuyer. */
export function BoutonPartager({ texte }: { texte: string }) {
  const [etat, setEtat] = useState<keyof typeof RETOUR | null>(null);
  useEffect(() => {
    if (!etat) return;
    const fin = setTimeout(() => setEtat(null), 3000);
    return () => clearTimeout(fin);
  }, [etat]);

  async function lancer() {
    const resultat = await partager(texte);
    setEtat(resultat === 'ouvert' ? null : resultat);
  }

  return (
    <button type="button" className="bouton bouton--discret fiche__partager" onClick={() => void lancer()}>
      <span aria-live="polite">{etat ? RETOUR[etat] : 'Partager'}</span>
    </button>
  );
}
