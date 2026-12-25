import type { Office } from '../src/donnees/offices';
import { distanceKm } from '../src/domaine/geo';
import type { Commune } from '../src/domaine/types';
import { lienSur, type ElementOsm } from '../src/fiche/construire';

/** Au plus trois offices par commune : une grande ville en compte parfois dix. */
const MAX_SUR_PLACE = 3;
/** Au-delà, un office OpenStreetMap n'est pas celui que DATAtourisme connaît déjà. */
const MEME_OFFICE_KM = 1;
const EST_OFFICE = /tourisme|tourist|syndicat d.initiative/i;
/** Dans l'export national, la famille « information » mêle offices, mairies, taxis et agences : hors offices déclarés, le nom doit le dire. */
const NOM_D_OFFICE = /\b(office|bureau|maison|point|antenne|accueil)\b.{0,30}touris|syndicat d.initiative/i;
const RESEAU_SOCIAL = /facebook\.|instagram\.|twitter\.|x\.com|youtube\.|tiktok\.|linkedin\.|pinterest\./i;

/** « +33 1 39 30 72 72 » ou « 0139307272 » : même écriture partout. Rien si le numéro n'est pas un numéro français complet. */
export function telephone(brut: string | undefined): string | undefined {
  const chiffres = (brut ?? '').split(/[;/,]/)[0].replace(/\(0\)/, '').replace(/[^+\d]/g, '').replace(/^(\+33|0033)0?/, '0');
  return /^0[1-9]\d{8}$/.test(chiffres) ? chiffres.replace(/(\d\d)(?=\d)/g, '$1 ') : undefined;
}

export const courriel = (brut: string | undefined): string | undefined => {
  const m = brut?.split(/[;,\s]/)[0].replace(/^mailto:/i, '').toLowerCase();
  return m && /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(m) ? m : undefined;
};

/** Site officiel : les réseaux sociaux ne servent qu'à défaut. */
export function siteDe(contacts: string): string | undefined {
  const liens = [...contacts.matchAll(/https?:\/\/[^\s|<>#]+/g)].map((m) => lienSur(m[0])).filter((l) => l !== undefined);
  return liens.find((l) => !RESEAU_SOCIAL.test(l)) ?? liens[0];
}

const propre = (o: Office): Office => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')) as Office;
const arrondi = (n: number) => Math.round(n * 1e5) / 1e5;
/** « OFFICE DE TOURISME DU SARTENAIS » : les noms tout en capitales sont adoucis. */
const nomLisible = (nom: string) => (nom === nom.toUpperCase() ? nom.toLowerCase().replace(/(^|[\s'’-])(?!(?:de|du|des|la|le|les|et|en|sur|d|l)(?=[\s'’-]))(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()).replace(/^\p{L}/u, (x) => x.toUpperCase()) : nom).trim();

/** Colonnes de l'export DATAtourisme : nom, catégories, lat, lon, adresse, « cp#commune », …, contacts (10), …, identifiant (13). */
export function deDatatourisme(lignes: string[][], contacts: Map<string, { tel?: string; mail?: string }>): Office[] {
  const parId = new Map(lignes.map((l) => [l[13], l])); // un même office revient une fois par producteur
  return [...parId].flatMap(([id, l]) => {
    const [lat, lon] = [Number(l[2]), Number(l[3])];
    if (!l[0] || !lat || !lon || !(l[1].includes('#LocalTouristOffice') || NOM_D_OFFICE.test(l[0]))) return [];
    const [cp, ville] = l[5].split('#');
    const c = contacts.get(id);
    return [propre({ nom: nomLisible(l[0]), lat: arrondi(lat), lon: arrondi(lon), adresse: l[4].trim(), cp, ville, tel: telephone(c?.tel), mail: courriel(c?.mail), site: siteDe(l[10]) })];
  });
}

export function deOsm(elements: ElementOsm[]): Office[] {
  return elements.flatMap((e) => {
    const t = e.tags ?? {};
    const lat = e.lat ?? e.center?.lat;
    const lon = e.lon ?? e.center?.lon;
    if (!t.name || !EST_OFFICE.test(t.name) || /panneau/i.test(t.name) || lat === undefined || lon === undefined) return [];
    const rue = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ');
    return [propre({
      nom: nomLisible(t.name), lat: arrondi(lat), lon: arrondi(lon), adresse: t['addr:street'] ? rue : undefined, cp: t['addr:postcode'], ville: t['addr:city'],
      tel: telephone(t.phone ?? t['contact:phone']), mail: courriel(t.email ?? t['contact:email']), site: lienSur(t.website ?? t['contact:website']),
    })];
  });
}

/** DATAtourisme d'abord ; OpenStreetMap complète les contacts manquants et ajoute les offices absents. */
export function reunir(nationaux: Office[], osm: Office[]): Office[] {
  const r = nationaux.map((o) => ({ ...o }));
  for (const o of osm) {
    const voisin = r.filter((x) => Math.abs(x.lat - o.lat) < 0.02 && distanceKm(x, o) < MEME_OFFICE_KM).sort((a, b) => distanceKm(a, o) - distanceKm(b, o))[0];
    if (!voisin) r.push(o);
    else for (const cle of ['tel', 'mail', 'site'] as const) if (!voisin[cle] && o[cle]) voisin[cle] = o[cle];
  }
  return r;
}

/** « Paris 15e Arrondissement » et « Saint-Brevin » s'écrivent de plusieurs façons selon les sources. */
const reduire = (t: string) => t.replace(/\s+\d+\s*(er?|e|ème)?(\s+arrondissement)?$/i, '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\bst(e?)\b/g, 'saint$1').replace(/[^a-z]+/g, ' ').trim();

/** Offices sur place, sinon le plus proche. « Sur place » : même nom de commune et à moins de 15 km, ou à moins de 1,5 km du centre. */
export function rattacher(communes: Commune[], offices: Office[]): Map<string, [Office, number][]> {
  const PAS = 0.25;
  const grille = new Map<string, Office[]>();
  for (const o of offices) {
    const cle = `${Math.floor(o.lat / PAS)}_${Math.floor(o.lon / PAS)}`;
    grille.set(cle, [...(grille.get(cle) ?? []), o]);
  }
  const joignable = (o: Office) => !!(o.tel || o.site || o.mail);
  const richesse = (o: Office) => Number(!!o.tel) * 2 + Number(!!o.site) + Number(!!o.mail) + Number(!!o.adresse);
  return new Map(communes.flatMap((c): [string, [Office, number][]][] => {
    const [y, x] = [Math.floor(c.lat / PAS), Math.floor(c.lon / PAS)];
    const autour: [Office, number][] = [];
    for (let i = y - 3; i <= y + 3; i++) for (let j = x - 4; j <= x + 4; j++) for (const o of grille.get(`${i}_${j}`) ?? []) autour.push([o, distanceKm(c, o)]);
    const nom = reduire(c.nom);
    const locaux = autour.filter(([o, km]) => (joignable(o) || o.adresse) && (o.ville ? reduire(o.ville) === nom && km < 15 : km < 1.5));
    const joignables = locaux.filter(([o]) => joignable(o));
    const surPlace = joignables.length ? joignables : locaux;
    const gardes = surPlace.sort((a, b) => richesse(b[0]) - richesse(a[0]) || a[1] - b[1]).slice(0, MAX_SUR_PLACE).map(([o]): [Office, number] => [o, 0]);
    if (joignables.length) return [[c.code, gardes]];
    // Sans contact sur place, on ajoute le plus proche que l'on peut appeler ou consulter.
    const proche = autour.filter(([o]) => joignable(o)).sort((a, b) => a[1] - b[1])[0];
    if (proche) gardes.push([proche[0], Math.max(1, Math.round(proche[1]))]);
    return gardes.length ? [[c.code, gardes]] : [];
  }));
}

/** Lecture d'un CSV au fil de l'eau : les descriptions contiennent des retours à la ligne et des guillemets. */
export async function* lireCsv(morceaux: AsyncIterable<string>): AsyncGenerator<string[]> {
  let ligne: string[] = [];
  let champ = '';
  let cite = false;
  let attente = false; // guillemet vu dans un champ cité : fin du champ ou guillemet doublé
  for await (const texte of morceaux)
    for (const ch of texte) {
      if (attente) {
        attente = false;
        if (ch === '"') { champ += '"'; continue; }
        cite = false;
      }
      if (cite) {
        if (ch === '"') attente = true;
        else champ += ch;
      } else if (ch === '"') cite = true;
      else if (ch === ',') { ligne.push(champ); champ = ''; }
      else if (ch === '\n') { ligne.push(champ); yield ligne; ligne = []; champ = ''; }
      else if (ch !== '\r') champ += ch;
    }
  if (champ || ligne.length) yield [...ligne, champ];
}
