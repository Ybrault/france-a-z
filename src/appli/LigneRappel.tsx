import { useEffect, useId, useState } from 'react';
import { useDefi } from '../domaine/defi';
import { activerRappel, couperRappel, rappelActif, rappelAutorise } from './rappel';

/** Réglage du menu, dans l'appli seulement : rappel du jeudi soir. `ouvert` : le menu est affiché. */
export function LigneRappel({ ouvert }: { ouvert: boolean }) {
  const lettre = useDefi((d) => d.lettreCourante());
  const commune = useDefi((d) => (lettre ? d.lettres[lettre]?.commune ?? null : null));
  const [actif, setActif] = useState(rappelActif);
  const [refuse, setRefuse] = useState(false);
  const [aide, setAide] = useState(false);
  const id = useId();

  useEffect(() => {
    // Notifications coupées dans les réglages du téléphone : l'interrupteur ne doit pas prétendre le contraire.
    if (!ouvert || !rappelActif()) return;
    let present = true;
    void rappelAutorise().then((oui) => present && setActif(oui));
    return () => {
      present = false;
    };
  }, [ouvert]);

  async function basculer() {
    setRefuse(false);
    if (actif) {
      setActif(false);
      await couperRappel().catch(() => undefined);
      return;
    }
    const accepte = await activerRappel({ lettre, commune }).catch(() => false);
    setActif(accepte);
    setRefuse(!accepte);
  }

  if (!lettre) return null; // alphabet terminé : plus rien à rappeler
  return (
    <>
      <div className="menu__ligne">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7zM10 20.5h4" />
        </svg>
        <label htmlFor={id}>Rappel du jeudi</label>
        <button type="button" className="menu__info" aria-label="À quoi sert le rappel ?" aria-expanded={aide} aria-controls={`${id}-aide`} onClick={() => setAide(!aide)}>i</button>
        <button type="button" role="switch" id={id} aria-checked={actif} className="menu__bascule" onClick={() => void basculer()}>
          <span className="menu__interrupteur" aria-hidden="true" />
        </button>
      </div>
      <p id={`${id}-aide`} className="menu__note" hidden={!aide}>
        Chaque jeudi à 18 h 30, une notification te rappelle ta destination du moment. Pourquoi le jeudi ? Le week-end approche, et il reste une soirée pour tout préparer.
      </p>
      {refuse && <p role="alert" className="menu__note">Les notifications sont coupées. Active-les dans les réglages de ton téléphone, rubrique Notifications.</p>}
    </>
  );
}
