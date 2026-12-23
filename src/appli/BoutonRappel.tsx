import { useEffect, useState } from 'react';
import { useDefi } from '../domaine/defi';
import { activerRappel, actualiserRappel, couperRappel, rappelActif, type Etape } from './rappel';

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

export function BoutonRappel() {
  const etape = useEtape();
  const [actif, setActif] = useState(rappelActif);
  const [refuse, setRefuse] = useState(false);

  async function basculer() {
    setRefuse(false);
    if (actif) {
      setActif(false);
      await couperRappel().catch(() => undefined);
      return;
    }
    const accepte = await activerRappel(etape).catch(() => false);
    setActif(accepte);
    setRefuse(!accepte);
  }

  return (
    <div className="rappel">
      <button type="button" role="switch" aria-checked={actif} className="bouton bouton--discret" onClick={() => void basculer()}>
        {actif ? 'Rappel du jeudi activé' : 'Me rappeler chaque jeudi soir'}
      </button>
      {refuse && <p role="alert" className="note">Les notifications sont coupées. Active-les dans Réglages, Notifications, Abécédétour.</p>}
    </div>
  );
}
