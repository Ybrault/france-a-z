import { writeFile } from 'node:fs/promises';

/** Gares de voyageurs (SNCF, licence ouverte) et aéroports commerciaux (OurAirports, domaine public). */
const URL_GARES = 'https://ressources.data.sncf.com/api/explore/v2.1/catalog/datasets/gares-de-voyageurs/exports/json';
const URL_AEROPORTS = 'https://davidmegginson.github.io/ourairports-data/airports.csv';
const DOSSIER = new URL('../public/donnees/', import.meta.url);

type Tuple = [lat: number, lon: number, nom: string];
const arrondi = (n: number) => Math.round(n * 1e4) / 1e4;
const enMetropole = (lat: number, lon: number) => lat > 41 && lat < 51.5 && lon > -5.5 && lon < 10;

type GareApi = { nom: string; position_geographique?: { lon: number; lat: number } | null };
const garesBrutes = (await (await fetch(URL_GARES)).json()) as GareApi[];
const gares: Tuple[] = garesBrutes
  .filter((g) => g.position_geographique && enMetropole(g.position_geographique.lat, g.position_geographique.lon))
  .map((g) => [arrondi(g.position_geographique!.lat), arrondi(g.position_geographique!.lon), g.nom]);

/** Découpe une ligne CSV avec guillemets. */
function champs(ligne: string): string[] {
  const out: string[] = [];
  let courant = '';
  let entre = false;
  for (let i = 0; i < ligne.length; i++) {
    const ch = ligne[i];
    if (ch === '"') {
      if (entre && ligne[i + 1] === '"') { courant += '"'; i++; } else entre = !entre;
    } else if (ch === ',' && !entre) { out.push(courant); courant = ''; } else courant += ch;
  }
  out.push(courant);
  return out;
}

const lignes = (await (await fetch(URL_AEROPORTS)).text()).split('\n');
const entete = champs(lignes[0]);
const col = (nom: string) => entete.indexOf(nom);
const aeroports: Tuple[] = [];
for (const ligne of lignes.slice(1)) {
  if (!ligne.includes('"FR"')) continue;
  const c = champs(ligne);
  const lat = Number(c[col('latitude_deg')]);
  const lon = Number(c[col('longitude_deg')]);
  const type = c[col('type')];
  if (c[col('iso_country')] !== 'FR' || c[col('scheduled_service')] !== 'yes') continue;
  if (type !== 'large_airport' && type !== 'medium_airport') continue;
  if (!c[col('iata_code')] || !enMetropole(lat, lon)) continue;
  aeroports.push([arrondi(lat), arrondi(lon), c[col('name')]]);
}

await writeFile(new URL('gares.json', DOSSIER), JSON.stringify(gares));
await writeFile(new URL('aeroports.json', DOSSIER), JSON.stringify(aeroports));
console.log(`${gares.length} gares, ${aeroports.length} aéroports`);
console.log(aeroports.map((a) => a[2]).join(' · '));
