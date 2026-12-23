import { writeFile } from 'node:fs/promises';
import { geoConicConformal, geoPath, type GeoPermissibleObjects } from 'd3-geo';

/** Contours simplifiés des départements (IGN Admin Express via france-geojson, licence ouverte). */
const URL_CONTOURS = 'https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/departements-version-simplifiee.geojson';
const LARGEUR = 1000;
const HAUTEUR = 1000;
const MARGE = 20;

type Collection = { type: 'FeatureCollection'; features: { properties: { code: string; nom: string }; geometry: GeoPermissibleObjects }[] };
const contours = (await (await fetch(URL_CONTOURS)).json()) as Collection;

const projection = geoConicConformal()
  .parallels([44, 49])
  .rotate([-3, 0])
  .center([0, 46.5])
  .fitExtent([[MARGE, MARGE], [LARGEUR - MARGE, HAUTEUR - MARGE]], contours as unknown as GeoPermissibleObjects);

const chemin = geoPath(projection).digits(1);
const departements = contours.features
  .map((f) => ({ code: f.properties.code, nom: f.properties.nom, d: chemin(f.geometry) ?? '' }))
  .sort((a, b) => a.code.localeCompare(b.code));

const [tx, ty] = projection.translate();
const parametres = { echelle: Math.round(projection.scale() * 100) / 100, translation: [Math.round(tx * 100) / 100, Math.round(ty * 100) / 100] };

await writeFile(new URL('../src/carte/departements.json', import.meta.url), JSON.stringify(departements));
await writeFile(new URL('../src/carte/projection-parametres.json', import.meta.url), JSON.stringify(parametres));
console.log(`${departements.length} départements`, parametres);
