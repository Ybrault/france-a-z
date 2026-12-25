/**
 * Coordonnées des offices de tourisme, par département. Lancer : npm run donnees:offices
 * Sources : export national DATAtourisme (Licence Ouverte) et OpenStreetMap (ODbL). Long la première fois (2 Go lus au fil de l'eau), puis gardé dans .collecte.
 */
import { execFile } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import type { FichierOffices, Office } from '../src/donnees/offices';
import type { Commune } from '../src/domaine/types';
import type { ElementOsm } from '../src/fiche/construire';
import { demander, garder, toutesLesCommunes } from './collecte-lib';
import { deDatatourisme, deOsm, lireCsv, rattacher, reunir } from './offices-lib';

const JEU = 'https://www.data.gouv.fr/api/1/datasets/datatourisme-la-plateforme-nationale-des-donnees-touristiques/';
const DOSSIER = 'public/donnees/offices';

/** Absents des deux sources, relevés à la main sur le site officiel. Paris n'a plus de bureau ouvert au public depuis janvier 2025 : téléphone et site seulement. */
const AJOUTS: Office[] = [
  { nom: 'Paris je t’aime · Office de tourisme (à distance)', lat: 48.8589, lon: 2.347, ville: 'Paris', tel: '01 49 52 42 81', site: 'https://parisjetaime.com/' },
];

const { donnees: exports } = await garder('offices/exports', async () => {
  const { resources } = await demander<{ resources: { title: string; url: string }[] }>(JEU, {});
  const adresse = (titre: string) => {
    const url = resources.find((r) => r.title === titre)?.url;
    if (!url?.startsWith('https://static.data.gouv.fr/')) throw new Error(`export ${titre} introuvable`);
    return url;
  };
  return { lieux: adresse('datatourisme-place.csv'), tout: adresse('datatourisme.nt.zip') };
});

async function collecterLignes(): Promise<string[][]> {
  const r = await fetch(exports.lieux);
  if (!r.ok || !r.body) throw new Error(`HTTP ${r.status}`);
  const lignes: string[][] = [];
  for await (const l of lireCsv(r.body.pipeThrough(new TextDecoderStream()) as unknown as AsyncIterable<string>)) if (l.length === 14 && l[1].includes('#TouristInformationCenter')) lignes.push(l);
  return lignes;
}

/** Le CSV n'a ni téléphone ni e-mail : ils sont dans l'export complet, où chaque lieu renvoie vers une fiche contact. */
async function collecterContacts(ids: Set<string>): Promise<Record<string, { tel?: string; mail?: string }>> {
  const commande = `curl -sf "$1" | bsdtar -xOf - | LC_ALL=C grep -aE '#hasContact>|schema.org/(telephone|email)>'`;
  const { stdout } = await promisify(execFile)('bash', ['-o', 'pipefail', '-c', commande, 'contacts', exports.tout], { maxBuffer: 2 ** 30, encoding: 'buffer' });
  return lireContacts(stdout, ids);
}
function lireContacts(brut: Buffer, ids: Set<string>) {
  const lien = new Map<string, string[]>();
  const valeurs = new Map<string, { tel?: string; mail?: string }>();
  for (let debut = 0; debut < brut.length;) {
    const fin = brut.indexOf(10, debut) < 0 ? brut.length : brut.indexOf(10, debut);
    const m = /^<([^>]+)> <([^>]+)> (?:<([^>]+)>|"([^"]*)")/.exec(brut.toString('utf8', debut, fin));
    debut = fin + 1;
    if (!m) continue;
    const [, sujet, relation, cible, texte] = m;
    if (relation.endsWith('#hasContact')) { if (ids.has(sujet)) lien.set(sujet, [...(lien.get(sujet) ?? []), cible]); }
    else {
      const v = valeurs.get(sujet) ?? {};
      if (relation.endsWith('telephone')) v.tel ??= texte;
      else v.mail ??= texte;
      valeurs.set(sujet, v);
    }
  }
  return Object.fromEntries([...lien].map(([id, fiches]) => [id, { tel: fiches.map((f) => valeurs.get(f)?.tel).find(Boolean), mail: fiches.map((f) => valeurs.get(f)?.mail).find(Boolean) }]));
}

const { donnees: lignes } = await garder('offices/lieux', collecterLignes);
const { donnees: contacts } = await garder('offices/contacts', () => collecterContacts(new Set(lignes.map((l) => l[13]))));
const { donnees: osm } = await garder('offices/osm', async () => {
  const requete = '[out:json][timeout:120];area["ISO3166-1"="FR"][admin_level=2]->.f;nwr[tourism=information][information=office](area.f);out center tags;';
  return (await demander<{ elements: ElementOsm[]; remark?: string }>('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: requete }) }, (x) => x.remark ?? null)).elements;
});

const nationaux = deDatatourisme(lignes, new Map(Object.entries(contacts)));
const offices = reunir([...nationaux, ...AJOUTS], deOsm(osm));
const communes = await toutesLesCommunes();
const rattaches = rattacher(communes, offices);

const parDepartement = new Map<string, Commune[]>();
for (const c of communes) parDepartement.set(c.dep, [...(parDepartement.get(c.dep) ?? []), c]);
await rm(DOSSIER, { recursive: true, force: true });
await mkdir(DOSSIER, { recursive: true });
let octets = 0;
for (const [dep, liste] of parDepartement) {
  const rangs = new Map<Office, number>();
  const f: FichierOffices = { o: [], c: {} };
  for (const c of liste)
    f.c[c.code] = (rattaches.get(c.code) ?? []).map(([o, km]) => {
      if (!rangs.has(o)) rangs.set(o, f.o.push(o) - 1);
      return [rangs.get(o)!, km];
    });
  const texte = JSON.stringify(f);
  octets += texte.length;
  await writeFile(`${DOSSIER}/${dep}.json`, texte);
}
const avec = (cle: keyof Office) => offices.filter((o) => o[cle]).length;
const trouves = [...rattaches.values()];
console.log(`${offices.length} offices (${nationaux.length} DATAtourisme) · téléphone ${avec('tel')}, e-mail ${avec('mail')}, site ${avec('site')}, adresse ${avec('adresse')}`);
console.log(`${trouves.filter((t) => t[0][1] === 0).length} communes avec office sur place, ${trouves.filter((t) => t[0][1] > 0).length} avec le plus proche, ${communes.length - trouves.length} sans · ${(octets / 1e6).toFixed(2)} Mo, plus loin : ${Math.max(...trouves.map((t) => t[0][1]))} km`);
