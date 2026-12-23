import { useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/** Un nouvel écran s'ouvre en haut. Avec « précédent », le navigateur rend la position quittée : on n'y touche pas. */
export function RetourEnHaut() {
  const { pathname } = useLocation();
  const type = useNavigationType();
  useLayoutEffect(() => {
    if (type !== 'POP') window.scrollTo(0, 0);
  }, [pathname, type]);
  return null;
}
