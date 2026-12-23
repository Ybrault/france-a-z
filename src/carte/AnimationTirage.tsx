import { useEffect, useRef, useState } from 'react';
import type { Commune, Lettre, Point } from '../domaine/types';
import { CarteFrance } from './CarteFrance';
import './tirage-animation.css';

type Phase = 'pose' | 'cercle' | 'defile' | 'extinction' | 'chute';
/** Début de chaque temps, en millisecondes. */
const TEMPS: [Phase, number][] = [['pose', 0], ['cercle', 550], ['defile', 1500], ['extinction', 3500], ['chute', 4300]];
const FIN = 5500;

export type Props = {
  lettre: Lettre;
  admissibles: Commune[];
  depart: Point;
  cercleKm: number | null;
  resultat: Commune;
  onFin: () => void;
};

/** Séquence du tirage : cercle, constellation, défilement des noms, punaise. Un appui passe la séquence. */
export function AnimationTirage({ lettre, admissibles, depart, cercleKm, resultat, onFin }: Props) {
  const [phase, setPhase] = useState<Phase>('pose');
  const [nom, setNom] = useState('');
  const fin = useRef(onFin);
  useEffect(() => {
    fin.current = onFin;
  }, [onFin]);

  useEffect(() => {
    const minuteries = TEMPS.map(([p, t]) => window.setTimeout(() => setPhase(p), t));
    minuteries.push(window.setTimeout(() => navigator.vibrate?.(35), 4300 + 480));
    minuteries.push(window.setTimeout(() => fin.current(), FIN));
    return () => minuteries.forEach(clearTimeout);
  }, []);

  // Défilement des noms, de plus en plus lent, qui s'arrête sur la commune tirée.
  useEffect(() => {
    if (phase !== 'defile') return;
    let delai = 55;
    let minuterie = 0;
    const suivant = () => {
      setNom(admissibles[Math.floor(Math.random() * admissibles.length)]?.nom ?? resultat.nom);
      delai = Math.min(420, delai * 1.14);
      minuterie = window.setTimeout(suivant, delai);
    };
    suivant();
    return () => clearTimeout(minuterie);
  }, [phase, admissibles, resultat.nom]);

  const arrete = phase === 'extinction' || phase === 'chute';
  const apres = (p: Phase) => TEMPS.findIndex(([q]) => q === phase) >= TEMPS.findIndex(([q]) => q === p);

  return (
    <button type="button" className="animation" data-phase={phase} onClick={() => fin.current()} aria-label="Passer l’animation">
      <CarteFrance
        nuit
        depart={depart}
        cercleKm={apres('cercle') ? cercleKm : undefined}
        points={apres('cercle') ? admissibles : undefined}
        punaise={phase === 'chute' ? { ...resultat, libelle: resultat.nom } : null}
      />
      <span className="animation__lettre" aria-hidden="true">{lettre}</span>
      <span className="animation__nom" aria-hidden="true">{arrete ? resultat.nom : nom}</span>
      <span className="animation__passer" aria-hidden="true">Touche pour passer</span>
    </button>
  );
}
