/** Collecte les lieux OpenStreetMap de toute la France, par carrés d'un degré. Lancer : npm run collecte:osm */
import { demander, garder, pause, toutesLesCommunes } from './collecte-lib';

const MARGE = 0.2; // les lieux sont cherchés jusqu'à 12 km autour d'une commune
// Serveurs publics portant les mêmes données : une seule requête à la fois sur chacun.
const SERVEURS = ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
const communes = await toutesLesCommunes();
const carres = new Set<string>();
for (const c of communes)
  for (const dy of [-MARGE, MARGE]) for (const dx of [-MARGE, MARGE]) carres.add(`${Math.floor(c.lat + dy)}_${Math.floor(c.lon + dx)}`);

const aFaire = [...carres].sort();
const nombre = aFaire.length;
let total = 0;
let faits = 0;
let rates = 0;

async function servir(serveur: string) {
  for (let cle = aFaire.shift(); cle; cle = aFaire.shift()) {
    const [s, o] = cle.split('_').map(Number);
    const requete = `[out:json][timeout:90][bbox:${s},${o},${s + 1},${o + 1}];(
nwr[amenity~"^(restaurant|cafe|bar|pub)$"][name];
nwr[tourism~"^(hotel|guest_house|camp_site|chalet|hostel|museum|attraction|viewpoint|gallery|zoo|theme_park)$"][name];
nwr[historic~"^(castle|abbey|archaeological_site|fort|ruins|manor|city_gate|monument|church)$"][name];
nwr[leisure~"^(park|garden|nature_reserve)$"][name];
);out center tags;`;
    // Un carré refusé est laissé de côté : relancer la commande ne reprend que les manquants.
    const obtenu = await garder(`osm/${cle}`, async () => {
      const r = await demander<{ elements: unknown[]; remark?: string }>(serveur, { method: 'POST', body: new URLSearchParams({ data: requete }) }, (x) => x.remark ?? null, 4);
      return r.elements;
    }).catch((e: unknown) => (console.log(`${cle} : ${String(e)}`), null));
    if (!obtenu) {
      rates++;
      continue;
    }
    total += obtenu.donnees.length;
    console.log(`${++faits}/${nombre} ${cle} : ${obtenu.donnees.length} lieux${obtenu.neuf ? ` (${new URL(serveur).host})` : ' (déjà là)'}`);
    if (obtenu.neuf) await pause(4000);
  }
}

await Promise.all(SERVEURS.map(servir));
console.log(`OSM TERMINÉ : ${total} lieux, ${rates} carrés manquants`);
