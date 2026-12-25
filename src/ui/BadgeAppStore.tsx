import { enAppli } from '../appli/natif';

export const APP_STORE = 'https://apps.apple.com/fr/app/id6851370643';

const NOM = 'Télécharger ABCDétour dans l’App Store';

/** Badge officiel d'Apple, à ne pas redessiner ni recolorer. Absent de l'appli : inutile sur iPhone, refusé par Google sur Android. */
export function BadgeAppStore() {
  if (enAppli()) return null;
  return (
    <a className="badge-app-store" href={APP_STORE} aria-label={NOM}>
      <img src={`${import.meta.env.BASE_URL}badges/app-store.svg`} alt={NOM} width="152" height="48" />
    </a>
  );
}
