import { writeFile } from 'node:fs/promises';
import { geoConicConformal, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import { DECALAGE_CORSE } from '../src/carte/corse';

/** Contours simplifiés des départements (IGN Admin Express via france-geojson, licence ouverte). */
const URL_CONTOURS = 'https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/departements-version-simplifiee.geojson';
const LARGEUR = 1000;
const HAUTEUR = 1000;
const MARGE = 20;

type Collection = { type: 'FeatureCollection'; features: { properties: { code: string; nom: string }; geometry: GeoPermissibleObjects }[] };
const contours = (await (await fetch(URL_CONTOURS)).json()) as Collection;

type Contour = Collection['features'][number];
const enCorse = (f: Contour) => /^2[AB]$/.test(f.properties.code);
const projection = geoConicConformal().parallels([44, 49]).rotate([-3, 0]).center([0, 46.5]);
const cadre = (features: Contour[]) => geoPath(projection).bounds({ type: 'FeatureCollection', features } as unknown as GeoPermissibleObjects);

// Cadrage : la Corse est rapprochée du continent (voir src/carte/corse.ts), puis l'ensemble remplit la carte.
projection.scale(1).translate([0, 0]);
const [[x0, y0], [x1, y1]] = cadre(contours.features.filter((f) => !enCorse(f)));
const [[cx0, cy0], [cx1, cy1]] = cadre(contours.features.filter(enCorse));
const [gauche, droite] = [Math.min(x0, cx0 + DECALAGE_CORSE), Math.max(x1, cx1 + DECALAGE_CORSE)];
const [haut, bas] = [Math.min(y0, cy0), Math.max(y1, cy1)];
const arrondi = (v: number) => Math.round(v * 100) / 100;
const echelle = arrondi(Math.min((LARGEUR - 2 * MARGE) / (droite - gauche), (HAUTEUR - 2 * MARGE) / (bas - haut)));
const translation: [number, number] = [arrondi((LARGEUR - echelle * (gauche + droite)) / 2), arrondi((HAUTEUR - echelle * (haut + bas)) / 2)];
const parametres = { echelle, translation };

const dessiner = (f: Contour) => {
  projection.scale(echelle).translate([translation[0] + (enCorse(f) ? DECALAGE_CORSE * echelle : 0), translation[1]]);
  return geoPath(projection).digits(1)(f.geometry) ?? '';
};
const departements = contours.features
  .map((f) => ({ code: f.properties.code, nom: f.properties.nom, d: dessiner(f) }))
  .sort((a, b) => a.code.localeCompare(b.code));

await writeFile(new URL('../src/carte/departements.json', import.meta.url), JSON.stringify(departements));
await writeFile(new URL('../src/carte/projection-parametres.json', import.meta.url), JSON.stringify(parametres));
console.log(`${departements.length} départements`, parametres);
