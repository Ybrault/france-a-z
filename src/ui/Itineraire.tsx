import type { Point } from '../domaine/types';

const MAGASIN_IOS = 'https://apps.apple.com/fr/app/id1621923838';
const MAGASIN_ANDROID = 'https://play.google.com/store/apps/details?id=com.roole.roolemap';
/** Le temps que le téléphone passe à l'autre appli ; au-delà, c'est qu'elle n'est pas installée. */
export const ATTENTE_APPLI_MS = 1800;

/** Liens publics de chaque appli. Les trois premiers ouvrent l'appli si elle est installée, le site sinon. */
export const itineraires = ({ lat, lon }: Point) => ({
  plans: `https://maps.apple.com/?daddr=${lat},${lon}`,
  google: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`,
  waze: `https://waze.com/ul?ll=${lat}%2C${lon}&navigate=yes`,
  roole: `roolemap:///directions?destination=${lat},${lon}`,
});

/** Roole Map n'a pas de version web : sans l'appli, rien ne s'ouvrirait. On mène alors à sa page de téléchargement. */
function secours() {
  const minuteur = setTimeout(() => {
    document.removeEventListener('visibilitychange', annuler);
    window.location.assign(/Android/i.test(navigator.userAgent) ? MAGASIN_ANDROID : MAGASIN_IOS);
  }, ATTENTE_APPLI_MS);
  const annuler = () => {
    if (document.visibilityState !== 'hidden') return;
    clearTimeout(minuteur);
    document.removeEventListener('visibilitychange', annuler);
  };
  document.addEventListener('visibilitychange', annuler);
}

/** Un `details` : le choix s'ouvre aussi sur les pages publiques, qui n'ont pas de JavaScript. */
export function Itineraire({ vers }: { vers: Point }) {
  const l = itineraires(vers);
  const externe = { target: '_blank', rel: 'noreferrer noopener' };
  return (
    <details className="itineraire">
      <summary className="bouton bouton--discret">Itinéraire</summary>
      <ul aria-label="Ouvrir l’itinéraire dans">
        <li><a href={l.plans} {...externe}>Plans</a></li>
        <li><a href={l.google} {...externe}>Google Maps</a></li>
        <li><a href={l.waze} {...externe}>Waze</a></li>
        <li className="itineraire__telephone"><a href={l.roole} onClick={secours}>Roole Map</a></li>
      </ul>
    </details>
  );
}
