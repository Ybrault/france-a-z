import { useEffect } from 'react';
import { useDefi } from '../domaine/defi';
import { actualiserRappel, type Etape } from './rappel';

function useEtape(): Etape {
  const lettre = useDefi((d) => d.lettreCourante());
  const commune = useDefi((d) => (lettre ? d.lettres[lettre]?.commune ?? null : null));
  return { lettre, commune };
}

/** Garde le texte du rappel à jour, quel que soit l'écran. */
export function SuiviRappel() {
  const { lettre, commune } = useEtape();
  useEffect(() => {
    void actualiserRappel({ lettre, commune });
  }, [lettre, commune]);
  return null;
}
