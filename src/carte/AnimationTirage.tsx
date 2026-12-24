import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Commune, Lettre, Point } from '../domaine/types';
import { secousse } from '../appli/natif';
import { Lettres } from '../ui/Lettres';
import { cameraSurCercle, CarteFrance, ECHELLE_VILLE } from './CarteFrance';
import './tirage-animation.css';

type Phase = 'pose' | 'cercle' | 'defile' | 'extinction' | 'chute' | 'plongee';
/** Début de chaque temps, en millisecondes. */
const TEMPS: [Phase, number][] = [['pose', 0], ['cercle', 450], ['defile', 1500], ['extinction', 3500], ['chute', 4100], ['plongee', 5000]];
const IMPACT = 4100 + 450;
const FIN = 6500;

export type Props = {
  lettre: Lettre;
  admissibles: Commune[];
  /** Toutes les communes de la lettre, avant les réglages. */
  total: number;
  /** Pourquoi il en reste moins, en clair. */
  tri: string;
  depart: Point;
  cercleKm: number | null;
  resultat: Commune;
  onFin: () => void;
};

const DELAI_PASSER_MS = 500;

/** Séquence du tirage : la caméra cadre le rayon, le radar balaie, les noms défilent, la punaise tombe, plongée sur la commune. */
export function AnimationTirage({ lettre, admissibles, total, tri, depart, cercleKm, resultat, onFin }: Props) {
  const [phase, setPhase] = useState<Phase>('pose');
  const [nom, setNom] = useState({ texte: '', n: 0 });
  const fin = useRef(onFin);
  const voile = useRef<HTMLButtonElement>(null);
  const debut = useRef(0);
  useEffect(() => {
    fin.current = onFin;
  }, [onFin]);

  useEffect(() => {
    // Le voile prend le focus (clavier, lecteurs d'écran) ; un second appui tombé juste après « Tirer » ne le ferme pas.
    debut.current = performance.now();
    voile.current?.focus();
    const minuteries = TEMPS.map(([p, t]) => window.setTimeout(() => setPhase(p), t));
    minuteries.push(window.setTimeout(secousse, IMPACT));
    minuteries.push(window.setTimeout(() => fin.current(), FIN));
    window.dispatchEvent(new Event('faz:animation'));
    return () => {
      minuteries.forEach(clearTimeout);
      window.dispatchEvent(new Event('faz:animation'));
    };
  }, []);

  // Défilement des noms, de plus en plus lent.
  useEffect(() => {
    if (phase !== 'defile') return;
    let delai = 50;
    let minuterie = 0;
    const suivant = () => {
      setNom((n) => ({ texte: admissibles[Math.floor(Math.random() * admissibles.length)]?.nom ?? resultat.nom, n: n.n + 1 }));
      delai = Math.min(430, delai * 1.15);
      minuterie = window.setTimeout(suivant, delai);
    };
    suivant();
    return () => clearTimeout(minuterie);
  }, [phase, admissibles, resultat.nom]);

  const rang = TEMPS.findIndex(([q]) => q === phase);
  const apres = (p: Phase) => rang >= TEMPS.findIndex(([q]) => q === p);
  const arrete = apres('extinction');
  const camera = apres('plongee')
    ? { centre: resultat, echelle: ECHELLE_VILLE }
    : apres('cercle')
      ? cameraSurCercle(depart, cercleKm)
      : null;

  return (
    <button
      type="button" className="animation" data-phase={phase} ref={voile}
      onClick={() => { if (performance.now() - debut.current > DELAI_PASSER_MS) fin.current(); }} aria-label="Passer l’animation"
      style={{ '--duree-camera': apres('plongee') ? '1400ms' : '1100ms' } as CSSProperties}
    >
      <div className="animation__scene">
        <CarteFrance
          nuit
          depart={depart}
          camera={camera}
          cercleKm={apres('cercle') ? cercleKm : undefined}
          balayage={phase === 'cercle' || phase === 'defile'}
          points={apres('cercle') ? admissibles : undefined}
          punaise={apres('chute') ? { ...resultat, libelle: resultat.nom } : null}
          departementActif={apres('plongee') ? resultat.dep : null}
        />
      </div>
      <span className="animation__eclair" aria-hidden="true" />
      <span className="animation__lettre" aria-hidden="true">{lettre}</span>
      <span className="animation__nom" aria-hidden="true">
        {arrete ? <Lettres texte={resultat.nom} /> : <span key={nom.n} className="animation__roule">{nom.texte}</span>}
      </span>
      <span className="animation__compte" aria-hidden="true">
        {admissibles.length.toLocaleString('fr-FR')} {admissibles.length > 1 ? 'communes' : 'commune'} en lice{admissibles.length < total && ` sur ${total.toLocaleString('fr-FR')}`}
        {admissibles.length < total && tri && <span className="animation__tri">{tri}</span>}
      </span>
      <span className="animation__passer" aria-hidden="true">Touche pour passer</span>
    </button>
  );
}
