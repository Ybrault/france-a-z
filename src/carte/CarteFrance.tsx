import { memo, useMemo, type CSSProperties } from 'react';
import type { Point } from '../domaine/types';
import departements from './departements.json';
import { HAUTEUR, LARGEUR, projeter, rayonEnPixels } from './projection';
import './carte.css';

const GROUPES = 6;
export const ECHELLE_VILLE = 7;

export type Camera = { centre: Point; echelle: number };

export type Props = {
  depart?: Point | null;
  points?: Point[];
  cercleKm?: number | null;
  /** Faisceau radar qui tourne dans le cercle. */
  balayage?: boolean;
  punaise?: (Point & { libelle: string }) | null;
  /** Punaises déjà plantées (vue « Mon alphabet »). */
  punaises?: (Point & { libelle: string })[];
  departementActif?: string | null;
  camera?: Camera | null;
  nuit?: boolean;
  className?: string;
};

/** Caméra qui cadre le cercle du rayon autour du départ. */
export function cameraSurCercle(depart: Point, km: number | null): Camera | null {
  if (km === null) return null;
  const echelle = Math.min(5, Math.max(1, LARGEUR / (2.5 * rayonEnPixels(depart, km))));
  return { centre: depart, echelle: Math.round(echelle * 100) / 100 };
}

const Fond = memo(function Fond({ actif }: { actif?: string | null }) {
  return (
    <g className="carte__fond">
      {departements.map((d, i) => (
        <path key={d.code} d={d.d} className={`carte__departement carte__departement--t${(i * 3) % 5}${d.code === actif ? ' carte__departement--actif' : ''}`} />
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
    <g transform={`translate(${x} ${y}) scale(${Math.round(echelle * 100) / 100})`} role="img" aria-label={`Punaise sur ${libelle}`} className={petite ? 'carte__punaise carte__punaise--petite' : 'carte__punaise'}>
      <circle className="carte__punaise-onde" r="14" />
      <circle className="carte__punaise-onde carte__punaise-onde--2" r="14" />
      <ellipse className="carte__punaise-ombre" cx="0" cy="0" rx="13" ry="4.5" />
      <g className="carte__punaise-corps">
        <line x1="0" y1="0" x2="0" y2="-34" />
        <circle cx="0" cy="-44" r="15" />
        <circle className="carte__punaise-reflet" cx="-5" cy="-49" r="4.5" />
      </g>
    </g>
  );
}

export function CarteFrance({ depart, points, cercleKm, balayage, punaise, punaises, departementActif, camera, nuit, className }: Props) {
  const d = depart ? projeter(depart) : null;
  const p = punaise ? projeter(punaise) : null;
  const k = camera?.echelle ?? 1;
  const rayon = depart && cercleKm != null ? Math.round(rayonEnPixels(depart, cercleKm) * 10) / 10 : null;

  let transform: string | undefined;
  if (camera && k !== 1) {
    const [cx, cy] = projeter(camera.centre);
    const borne = (v: number, taille: number) => Math.round(Math.min(0, Math.max(taille - taille * k, taille / 2 - v * k)) * 10) / 10;
    transform = `translate(${borne(cx, LARGEUR)}px, ${borne(cy, HAUTEUR)}px) scale(${k})`;
  }

  return (
    <svg
      className={`carte${nuit ? ' carte--nuit' : ''}${className ? ` ${className}` : ''}`}
      viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`}
      role="group"
      aria-label="Carte de France"
    >
      <g className="carte__plan" style={{ transform }}>
        <Fond actif={departementActif} />
        {d && rayon !== null && (
          <>
            <circle className="carte__cercle" cx={d[0]} cy={d[1]} r={rayon} />
            {balayage && (
              <g transform={`translate(${d[0]} ${d[1]})`}>
                <path className="carte__balayage" d={`M0,0L${rayon},0A${rayon},${rayon} 0 0 0 ${(rayon * Math.cos(0.6)).toFixed(1)},${(-rayon * Math.sin(0.6)).toFixed(1)}Z`} />
              </g>
            )}
          </>
        )}
        {points && points.length > 0 && <Points points={points} />}
        {d && (
          <g className="carte__depart" transform={`translate(${d[0]} ${d[1]}) scale(${Math.round((1 / k) * 100) / 100})`}>
            <circle className="carte__depart-onde" r="16" />
            <circle className="carte__depart-point" r="6" />
          </g>
        )}
        {punaises?.map((q) => {
          const [x, y] = projeter(q);
          return <Punaise key={q.libelle} x={x} y={y} libelle={q.libelle} echelle={0.8 / k} petite />;
        })}
        {p && punaise && <Punaise x={p[0]} y={p[1]} libelle={punaise.libelle} echelle={1.15 / k} />}
      </g>
    </svg>
  );
}
