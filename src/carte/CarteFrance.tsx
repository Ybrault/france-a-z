import { memo, useMemo, type CSSProperties } from 'react';
import type { Point } from '../domaine/types';
import departements from './departements.json';
import { HAUTEUR, LARGEUR, projeter, rayonEnPixels } from './projection';
import './carte.css';

const GROUPES = 6;
const ZOOM = 2.4;

export type Props = {
  depart?: Point | null;
  points?: Point[];
  cercleKm?: number | null;
  punaise?: (Point & { libelle: string }) | null;
  /** Punaises déjà plantées (vue « Mon alphabet »). */
  punaises?: (Point & { libelle: string })[];
  departementActif?: string | null;
  zoom?: boolean;
  nuit?: boolean;
  className?: string;
};

const Fond = memo(function Fond({ actif }: { actif?: string | null }) {
  return (
    <g className="carte__fond">
      {departements.map((d) => (
        <path key={d.code} d={d.d} className={`carte__departement${d.code === actif ? ' carte__departement--actif' : ''}`} />
      ))}
    </g>
  );
});

/** Répartit les points en quelques tracés : un seul élément par groupe, extinction échelonnée possible. */
const Points = memo(function Points({ points }: { points: Point[] }) {
  const traces = useMemo(() => {
    const t = Array.from({ length: GROUPES }, () => '');
    points.forEach((p, i) => {
      const [x, y] = projeter(p);
      t[i % GROUPES] += `M${x},${y}h0`;
    });
    return t.filter(Boolean);
  }, [points]);
  return (
    <g className="carte__points">
      {traces.map((d, i) => (
        <path key={i} d={d} style={{ '--i': i } as CSSProperties} />
      ))}
    </g>
  );
});

function Punaise({ x, y, libelle, echelle, petite }: { x: number; y: number; libelle: string; echelle: number; petite?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${echelle})`} role="img" aria-label={`Punaise sur ${libelle}`} className={petite ? 'carte__punaise carte__punaise--petite' : 'carte__punaise'}>
      <ellipse className="carte__punaise-ombre" cx="0" cy="0" rx="13" ry="4.5" />
      <g className="carte__punaise-corps">
        <line x1="0" y1="0" x2="0" y2="-34" />
        <circle cx="0" cy="-44" r="15" />
        <circle className="carte__punaise-reflet" cx="-5" cy="-49" r="4.5" />
      </g>
    </g>
  );
}

export function CarteFrance({ depart, points, cercleKm, punaise, punaises, departementActif, zoom, nuit, className }: Props) {
  const d = depart ? projeter(depart) : null;
  const p = punaise ? projeter(punaise) : null;

  let transform: string | undefined;
  if (zoom && p) {
    const borne = (v: number, taille: number) => Math.min(0, Math.max(taille - taille * ZOOM, taille / 2 - v * ZOOM));
    transform = `translate(${borne(p[0], LARGEUR)}px, ${borne(p[1], HAUTEUR)}px) scale(${ZOOM})`;
  }
  const echelle = zoom && p ? 1 / ZOOM : 1;

  return (
    <svg
      className={`carte${nuit ? ' carte--nuit' : ''}${className ? ` ${className}` : ''}`}
      viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`}
      role="group"
      aria-label="Carte de France"
    >
      <g className="carte__plan" style={{ transform }}>
        <Fond actif={departementActif} />
        {d && cercleKm != null && (
          <circle className="carte__cercle" cx={d[0]} cy={d[1]} r={Math.round(rayonEnPixels(depart!, cercleKm) * 10) / 10} />
        )}
        {points && points.length > 0 && <Points points={points} />}
        {d && (
          <g className="carte__depart" transform={`translate(${d[0]} ${d[1]}) scale(${echelle})`}>
            <circle className="carte__depart-onde" r="16" />
            <circle className="carte__depart-point" r="6" />
          </g>
        )}
        {punaises?.map((q) => {
          const [x, y] = projeter(q);
          return <Punaise key={q.libelle} x={x} y={y} libelle={q.libelle} echelle={0.55} petite />;
        })}
        {p && punaise && <Punaise x={p[0]} y={p[1]} libelle={punaise.libelle} echelle={echelle * 1.15} />}
      </g>
    </svg>
  );
}
