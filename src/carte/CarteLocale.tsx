import { useEffect, useRef, useState } from 'react';
import type { Point } from '../domaine/types';
import './carte-locale.css';

const STYLE = 'https://tiles.openfreemap.org/styles/positron';

const TEXTES = {
  'Map.Title': 'Carte détaillée de la commune',
  'CooperativeGesturesHandler.WindowsHelpText': 'Ctrl + molette pour zoomer sur la carte',
  'CooperativeGesturesHandler.MacHelpText': '⌘ + molette pour zoomer sur la carte',
  'CooperativeGesturesHandler.MobileHelpText': 'Deux doigts pour déplacer la carte',
  'AttributionControl.ToggleAttribution': 'Afficher les sources de la carte',
};

/**
 * Carte détaillée de la commune (rues, relief, communes voisines), chargée à la demande.
 * Arrive en survol : part d'une vue large et descend sur la commune. Si le fond de carte ne répond pas, rien ne s'affiche.
 */
export default function CarteLocale({ centre, libelle }: { centre: Point; libelle: string }) {
  const boite = useRef<HTMLDivElement>(null);
  const [prete, setPrete] = useState(false);

  useEffect(() => {
    let annule = false;
    let carte: import('maplibre-gl').Map | undefined;
    Promise.all([import('maplibre-gl'), import('maplibre-gl/dist/maplibre-gl-worker.mjs?url'), import('maplibre-gl/dist/maplibre-gl.css')])
      .then(([maplibre, worker]) => {
        maplibre.setWorkerUrl(worker.default);
        if (annule || !boite.current) return;
        const reduit = typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const c = new maplibre.Map({
          container: boite.current,
          style: STYLE,
          center: [centre.lon, centre.lat],
          zoom: reduit ? 11.9 : 8.2,
          pitch: reduit ? 0 : 20,
          attributionControl: { compact: true },
          cooperativeGestures: true,
          locale: TEXTES,
        });
        carte = c;
        // Fond de carte injoignable : on reste sur la carte de France, sans bruit dans la console.
        c.on('error', () => undefined);
        const epingle = document.createElement('div');
        epingle.className = 'carte-locale__punaise';
        new maplibre.Marker({ element: epingle, anchor: 'bottom', offset: [0, -14] }).setLngLat([centre.lon, centre.lat]).addTo(c);
        c.once('load', () => {
          if (annule) return;
          c.resize();
          c.jumpTo({ center: [centre.lon, centre.lat] });
          setPrete(true);
          if (!reduit) c.flyTo({ center: [centre.lon, centre.lat], zoom: 11.9, pitch: 40, bearing: -12, duration: 2600, essential: true });
        });
      })
      .catch(() => undefined);
    return () => {
      annule = true;
      carte?.remove();
    };
  }, [centre.lat, centre.lon]);

  return <div ref={boite} className={`carte-locale${prete ? ' carte-locale--prete' : ''}`} role="img" aria-label={`Carte détaillée de ${libelle}`} />;
}
