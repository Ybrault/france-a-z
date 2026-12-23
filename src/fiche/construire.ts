import { distanceKm } from '../domaine/geo';
import type { Commune } from '../domaine/types';
import type { EnBref, Fiche, Lieu } from './types';

export type ElementOsm = {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

/** Faits bruts collectés auprès des sources libres. Rien d'autre n'entre dans une fiche. */
export type Faits = {
  wikipedia: { extrait: string; page: string; image?: string } | null;
  personnes: { nom: string; role: string }[];
  tournages: { titre: string; annee?: number }[];
  osm: ElementOsm[];
  enBref?: EnBref;
  manquantes: string[];
};

const ALENTOURS_KM = 2;
const SANS_LIBELLE = /^Q\d+$/;

const MANGER: Record<string, string> = { restaurant: 'Restaurant', cafe: 'Café', bar: 'Bar', pub: 'Pub' };
const DORMIR: Record<string, string> = { hotel: 'Hôtel', guest_house: 'Chambre d’hôtes', camp_site: 'Camping', chalet: 'Gîte', hostel: 'Auberge de jeunesse' };
/** Libellé et intérêt (plus haut = plus intéressant) des lieux à visiter. */
const VISITER: Record<string, [libelle: string, interet: number]> = {
  'tourism=museum': ['Musée', 9], 'historic=castle': ['Château', 9], 'tourism=attraction': ['Site à voir', 8], 'historic=abbey': ['Abbaye', 8],
  'historic=archaeological_site': ['Site archéologique', 7], 'historic=fort': ['Fort', 7], 'tourism=zoo': ['Zoo', 7], 'tourism=theme_park': ['Parc de loisirs', 7],
  'historic=ruins': ['Ruines', 6], 'tourism=viewpoint': ['Point de vue', 6], 'leisure=nature_reserve': ['Réserve naturelle', 6], 'historic=manor': ['Manoir', 6],
  'historic=city_gate': ['Porte de ville', 6], 'historic=monument': ['Monument', 5], 'tourism=gallery': ['Galerie d’art', 5], 'leisure=garden': ['Jardin', 5],
  'historic=church': ['Église', 4], 'leisure=park': ['Parc', 4], 'tourism=artwork': ['Œuvre d’art', 2],
};
const CUISINES: Record<string, string> = {
  french: 'française', regional: 'régionale', italian: 'italienne', pizza: 'pizza', crepe: 'crêperie', seafood: 'fruits de mer', burger: 'burgers',
  japanese: 'japonaise', chinese: 'chinoise', indian: 'indienne', kebab: 'kebab', asian: 'asiatique', vietnamese: 'vietnamienne', thai: 'thaïlandaise',
};

/** Adresse web utilisable dans un lien, ou rien : ces champs sont saisis librement par des contributeurs. */
export function lienSur(brut: string | undefined): string | undefined {
  const texte = brut?.split(';')[0].trim();
  if (!texte) return undefined;
  const complet = /^https?:\/\//i.test(texte) ? texte : /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(texte) ? `https://${texte}` : null;
  if (!complet || !URL.canParse(complet)) return undefined;
  return new URL(complet).href;
}

function versLieu(commune: Commune, e: ElementOsm, type: string): Lieu | null {
  const tags = e.tags ?? {};
  const lat = e.lat ?? e.center?.lat;
  const lon = e.lon ?? e.center?.lon;
  if (!tags.name || lat === undefined || lon === undefined) return null;
  const km = distanceKm(commune, { lat, lon });
  const site = lienSur(tags.website ?? tags['contact:website']);
  const cuisine = tags.cuisine?.split(';')[0];
  return {
    nom: tags.name,
    type,
    lat,
    lon,
    osmId: `${e.type}/${e.id}`,
    ...(km > ALENTOURS_KM ? { distanceKm: Math.round(km) } : {}),
    ...(cuisine && CUISINES[cuisine] ? { detail: `Cuisine ${CUISINES[cuisine]}` } : {}),
    ...(tags.opening_hours ? { horaires: tags.opening_hours } : {}),
    ...(site ? { site } : {}),
  };
}

function sansDoublon<T>(liste: T[], cle: (t: T) => string): T[] {
  const vus = new Set<string>();
  return liste.filter((t) => (vus.has(cle(t)) ? false : (vus.add(cle(t)), true)));
}

const parProximite = (a: Lieu, b: Lieu) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0);

export const versAFaire = (lieu: Lieu): Fiche['aFaire'][number] => ({ titre: lieu.nom, texte: lieu.distanceKm ? `${lieu.type} · à ${lieu.distanceKm} km` : lieu.type, lieu });

/** Sources à citer, déduites de ce que la fiche contient. */
export function sourcesDe(f: Pick<Fiche, 'enBref' | 'aFaire' | 'manger' | 'dormir' | 'personnalites' | 'tournages'>, pageWikipedia?: string): Fiche['sources'] {
  return [
    ...(pageWikipedia ? [{ libelle: 'Wikipédia (CC BY-SA)', url: pageWikipedia }] : []),
    ...(f.personnalites.length + f.tournages.length > 0 || f.enBref ? [{ libelle: 'Wikidata (CC0)', url: 'https://www.wikidata.org/' }] : []),
    ...(f.manger.length + f.dormir.length + f.aFaire.length > 0 ? [{ libelle: 'OpenStreetMap (ODbL)', url: 'https://www.openstreetmap.org/copyright' }] : []),
  ];
}

/** Assemble une fiche à partir des seuls faits fournis. Aucune rubrique n'est comblée si le fait manque. */
export function construireFiche(commune: Commune, faits: Faits, maintenant: string): Fiche {
  const manger: Lieu[] = [];
  const dormir: Lieu[] = [];
  const visiter: { lieu: Lieu; interet: number }[] = [];

  for (const e of faits.osm) {
    const tags = e.tags ?? {};
    if (MANGER[tags.amenity]) {
      const l = versLieu(commune, e, MANGER[tags.amenity]);
      if (l) manger.push(l);
    } else if (DORMIR[tags.tourism]) {
      const l = versLieu(commune, e, DORMIR[tags.tourism]);
      if (l) dormir.push(l);
    } else {
      const cle = (['tourism', 'historic', 'leisure'] as const).map((k) => `${k}=${tags[k]}`).find((k) => VISITER[k]);
      if (!cle) continue;
      const [libelle, interet] = VISITER[cle];
      const l = versLieu(commune, e, libelle);
      if (l) visiter.push({ lieu: l, interet: interet + (tags.wikidata || tags.wikipedia ? 5 : 0) - (l.distanceKm ?? 0) / 5 });
    }
  }

  const aFaire = sansDoublon(visiter.sort((a, b) => b.interet - a.interet), (v) => v.lieu.nom.toLowerCase())
    .slice(0, 5)
    .map(({ lieu }) => versAFaire(lieu));

  const personnalites = sansDoublon(faits.personnes.filter((p) => p.nom && !SANS_LIBELLE.test(p.nom)), (p) => p.nom).slice(0, 6);
  const tournages = sansDoublon(faits.tournages.filter((t) => t.titre && !SANS_LIBELLE.test(t.titre)), (t) => t.titre).slice(0, 8);

  const rubriques = {
    ...(faits.enBref ? { enBref: faits.enBref } : {}),
    aFaire,
    manger: sansDoublon(manger.sort(parProximite), (l) => l.nom.toLowerCase()).slice(0, 8),
    dormir: sansDoublon(dormir.sort(parProximite), (l) => l.nom.toLowerCase()).slice(0, 8),
    personnalites,
    tournages,
  };
  return {
    code: commune.code,
    niveau: 'faits-bruts',
    ...(faits.wikipedia?.extrait ? { presentation: faits.wikipedia.extrait } : {}),
    ...(faits.wikipedia?.image ? { image: { url: faits.wikipedia.image, page: faits.wikipedia.page } } : {}),
    ...rubriques,
    sources: sourcesDe(rubriques, faits.wikipedia?.page),
    manquantes: faits.manquantes,
    verifieeLe: maintenant,
  };
}
