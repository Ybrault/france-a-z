/** Dessin de l'icône : une route en forme de D part d'A B C et traverse la France jusqu'à la punaise. Cadre de 1024 sur 1024. */
import { readFileSync } from 'node:fs';

const departements = JSON.parse(readFileSync('src/carte/departements.json', 'utf8')) as { d: string }[];
const contour = departements.map((d) => d.d).join('');
const CARTE = 'translate(22 22) scale(.98)';
const ROUTE = 'translate(512 512) scale(1.13) translate(-498 -526)';

// D cursif en deux tronçons, pour que le ventre passe au-dessus de la barre au croisement.
const BARRE = 'M508 418 C484 512 452 606 412 690 C366 800 276 858 206 806';
const VENTRE = 'M206 806 C136 750 186 628 312 648 C412 666 462 744 580 736 C716 726 790 610 776 476 C762 332 640 246 500 258 C372 268 262 340 262 436 C262 470 274 492 296 506';
/** Bout de la barre redessiné par-dessus, sinon l'arrondi du ventre se verrait dans la boucle. */
const RACCORD = 'M306.8 814.7 C273.1 830.5 237.5 829.4 206 806';

type Teintes = [string, string, string, string, string];
type Palette = {
  fond: string; terres: Teintes; frontiere: string; cote?: string;
  route: string; bord: string; tirets: string; lettres: string;
  /** La France vue à travers la route : teintes choisies une à une, un simple mélange virerait au gris ou au marron. */
  dessous: Teintes; dessousFrontiere: string; dessousOpacite: number;
};

export const JOUR: Palette = {
  fond: '#fff1cf', terres: ['#ffce4a', '#6fdcc4', '#ff9489', '#9dabff', '#b4e36a'], frontiere: '#1d2b53',
  route: '#24367e', bord: '#fffdf7', tirets: '#ffd23f', lettres: '#fff',
  dessous: ['#4468cf', '#3557bb', '#5579dd', '#2c4aa6', '#6488e6'], dessousFrontiere: '#fffdf7', dessousOpacite: 0.35,
};
export const NUIT: Palette = {
  fond: 'url(#ciel)', terres: ['#3550ad', '#3550ad', '#3550ad', '#3550ad', '#3550ad'], frontiere: '#9db0ff', cote: '#ffd23f',
  route: 'url(#couchant)', bord: '#fff8e2', tirets: '#1d2b53', lettres: '#1d2b53',
  dessous: ['#fff9', '#fff5', '#fff7', '#fff3', '#ffffffb0'], dessousFrontiere: '#a3401c', dessousOpacite: 0.55,
};

const definitions = `<defs>
<linearGradient id="couchant" x1="250" y1="300" x2="790" y2="760" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd23f"/><stop offset=".48" stop-color="#ff9f1c"/><stop offset="1" stop-color="#ff4a60"/></linearGradient>
<radialGradient id="ciel" cx=".5" cy=".38" r=".8"><stop offset="0" stop-color="#2b3d78"/><stop offset="1" stop-color="#141d40"/></radialGradient>
<filter id="ombre" x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#080d22" flood-opacity=".5"/></filter></defs>`;
const carte = (teintes: Teintes, trait: string, opacite: number) =>
  departements.map((d, i) => `<path transform="${CARTE}" d="${d.d}" fill="${teintes[(i * 3) % 5]}" stroke="${trait}" stroke-opacity="${opacite}" stroke-width="2.5" stroke-linejoin="round"/>`).join('');
const route = (couleur: string, bord: string, largeur = 100, lisere = 22) =>
  `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${([[BARRE, largeur + lisere, bord], [BARRE, largeur, couleur], [VENTRE, largeur + lisere, bord], [VENTRE, largeur, couleur], [RACCORD, largeur, couleur]] as const)
    .map(([d, l, c]) => `<path d="${d}" stroke="${c}" stroke-width="${l}"/>`).join('')}</g>`;
const tirets = (couleur: string) => [[RACCORD, -20], [VENTRE, 0]].map(([d, decalage]) =>
  `<path d="${d}" fill="none" stroke="${couleur}" stroke-width="11" stroke-linecap="round" stroke-dasharray="34 40" stroke-dashoffset="${decalage}" opacity=".92"/>`).join('');
const lettre = (l: string, x: number, y: number, couleur: string) =>
  `<text x="${x}" y="${y + 33}" font-family="F" font-weight="850" font-size="94" text-anchor="middle" fill="${couleur}">${l}</text>`;
const abc = (couleur: string) => lettre('A', 506, 420, couleur) + lettre('B', 482, 511, couleur) + lettre('C', 454, 600, couleur);
const punaise = (echelle: number, tete = '#de2f47', bord = '#fff9ee') =>
  `<g transform="translate(776 480) scale(${echelle})"><path d="M0 0C-24 -60 -92 -104 -92 -178A92 92 0 0 1 92 -178C92 -104 24 -60 0 0Z" fill="${tete}" stroke="${bord}" stroke-width="14"/><circle cy="-178" r="40" fill="${bord}"/></g>`;
const masque = (id: string, contenu: string) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">${contenu}</mask>`;

/** Le dessin complet, sans le fond. */
export const dessin = (p: Palette) => `${definitions}
${p.cote ? `<path transform="${CARTE}" d="${contour}" fill="${p.cote}" stroke="${p.cote}" stroke-width="18" stroke-linejoin="round"/>` : ''}${carte(p.terres, p.frontiere, 0.5)}
<g transform="${ROUTE}">${route(p.route, p.route)}</g>
${masque('sur-route', `<g transform="${ROUTE}">${route('#fff', '#fff')}</g>`)}<g mask="url(#sur-route)">${carte(p.dessous, p.dessousFrontiere, p.dessousOpacite)}</g>
<g transform="${ROUTE}">${masque('lisere', route('#000', '#fff'))}<rect mask="url(#lisere)" width="1024" height="1024" fill="${p.bord}"/>
${tirets(p.tirets)}${abc(p.lettres)}<g filter="url(#ombre)">${punaise(1.1)}</g></g>`;

/** Onglet du navigateur (16 à 32 pixels) : la route et la punaise seules, épaissies ; le reste y serait illisible. */
export const dessinSimple = `<g transform="translate(512 512) scale(1.17) translate(-508 -512)">${route('#24367e', '#24367e', 112, 0)}${punaise(1.35)}</g>`;

/** Une seule couleur, pour les icônes que le téléphone teinte lui-même. */
export const dessinMono = (couleur: string) => `${masque('creux', `<rect width="1024" height="1024" fill="#fff"/><g transform="${ROUTE}">${route('#fff', '#000')}${abc('#000')}<g>${punaise(1.1, '#000', '#000')}</g></g>`)}
<g mask="url(#creux)"><g transform="${ROUTE}">${route(couleur, couleur, 100, 0)}</g></g><g transform="${ROUTE}">${masque('trou', `<rect width="1024" height="1024" fill="#fff"/><circle cx="776" cy="284" r="44" fill="#000"/>`)}<g mask="url(#trou)"><g transform="translate(776 480) scale(1.1)"><path d="M0 0C-24 -60 -92 -104 -92 -178A92 92 0 0 1 92 -178C92 -104 24 -60 0 0Z" fill="${couleur}"/></g></g></g>`;

/** Style « teinté » ou « transparent » d'iOS : dessin clair sur fond noir, que le téléphone colore et rend translucide. */
export const dessinTeinte = `<path transform="${CARTE}" d="${contour}" fill="#4a4a4a" stroke="#4a4a4a" stroke-width="4" stroke-linejoin="round"/>
<g transform="${ROUTE}">${route('#000', '#000', 100, 26)}</g>${dessinMono('#fff')}`;
