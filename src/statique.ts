/** Script des pages publiques des communes : styles, polices et comptage. L'application n'y est pas chargée. */
import '@fontsource-variable/fraunces';
import '@fontsource-variable/inter';
import './style/jetons.css';
import './ecrans/fiche.css';
import './ecrans/mentions.css';
import './communes/communes.css';
import { envoyer } from './ui/compteur';

envoyer({ p: window.location.pathname, ...(document.referrer ? { r: document.referrer } : {}) });
// Une photo retirée de Wikimedia ne doit pas laisser un cadre cassé.
const photo = document.querySelector<HTMLImageElement>('.fiche__image');
photo?.addEventListener('error', () => photo.remove());
