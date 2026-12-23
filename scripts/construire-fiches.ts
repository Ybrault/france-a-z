/** Fabrique les fiches servies avec le site à partir de la collecte (.collecte). Lancer : npm run donnees:fiches */
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { construireFiche, type ElementOsm } from '../src/fiche/construire';
import { cheminFiches, compacter, type FicheCompacte } from '../src/fiche/pretes';
import { BRUT, demander, garder, toutesLesCommunes } from './collecte-lib';
import { carresAutour, couperExtrait, enBref, grilleLieux, adressePhoto, meilleurs, photoUtile } from './fiches-lib';

const EXTRAIT_MAX = 900;
type Ligne = Record<string, string>;
type Article = { titre: string; page: string; extrait: string; image: string | null };

const noms = async (dossier: string) => (await readdir(`${BRUT}/${dossier}`)).filter((f) => f.endsWith('.json'));
const lire = async <T>(chemin: string) => JSON.parse(await readFile(`${BRUT}/${chemin}`, 'utf8')) as T;
async function parCode(famille: string): Promise<Map<string, Ligne[]>> {
  const r = new Map<string, Ligne[]>();
  for (const f of await noms(`wikidata/${famille}`)) for (const l of await lire<Ligne[]>(`wikidata/${famille}/${f}`)) r.set(l.code, [...(r.get(l.code) ?? []), l]);
  return r;
}

const [communes, infos, personnes, tournages, jumelages, fichiersOsm, fichiersWiki] = await Promise.all([
  toutesLesCommunes(), parCode('commune'), parCode('personnes'), parCode('tournages'), parCode('jumelages'), noms('osm'), noms('wikipedia'),
]);
const { donnees: surfaces } = await garder('surfaces', () => demander<{ code: string; surface?: number }[]>('https://geo.api.gouv.fr/communes?fields=code,surface&type=commune-actuelle', {}));
// Une seule requête : Wikidata donne souvent l'altitude la plus basse, la plus haute et une moyenne, sans dire laquelle.
type Bornes = { results: { bindings: Record<'code' | 'min' | 'max', { value: string }>[] } };
const requete = 'SELECT ?code (MIN(?a) AS ?min) (MAX(?a) AS ?max) WHERE { ?c wdt:P374 ?code; p:P2044/psn:P2044/wikibase:quantityAmount ?a. } GROUP BY ?code';
const { donnees: bornes } = await garder('altitudes', () => demander<Bornes>(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(requete)}`, {}));
const altitudes = new Map(bornes.results.bindings.map((b): [string, [number, number]] => [b.code.value, [Number(b.min.value), Number(b.max.value)]]));
const surface = new Map(surfaces.map((s) => [s.code, s.surface]));

const articles = new Map<string, Article>();
for (const f of fichiersWiki) for (const a of await lire<Article[]>(`wikipedia/${f}`)) articles.set(a.titre, a);

const carresPresents = new Set(fichiersOsm.map((f) => f.replace('.json', '')));
const lieux = grilleLieux((await Promise.all(fichiersOsm.map((f) => lire<ElementOsm[]>(`osm/${f}`)))).flat());
console.log(`${communes.length} communes, ${articles.size} articles, ${lieux.taille} lieux dans ${carresPresents.size} carrés`);

const maintenant = new Date().toISOString();
const fichiers = new Map<string, Record<string, FicheCompacte>>();
const absentes = { osm: 0, wikidata: 0, wikipedia: 0 };
const avec = { photo: 0, texte: 0, aFaire: 0, manger: 0, dormir: 0 };
let nombre = 0;
for (const c of communes) {
  // Une source incomplète : pas de fiche préparée, le site collectera cette commune en direct plutôt que d'afficher un vide trompeur.
  if (carresAutour(c).some((k) => !carresPresents.has(k))) { absentes.osm++; continue; }
  const ligne = infos.get(c.code)?.[0];
  if (!ligne) { absentes.wikidata++; continue; }
  const titre = ligne.article ? decodeURIComponent(ligne.article.split('/wiki/')[1]).replaceAll('_', ' ') : null;
  const article = titre ? articles.get(titre) : null;
  if (article === undefined) { absentes.wikipedia++; continue; }

  const extrait = article ? couperExtrait(article.extrait, EXTRAIT_MAX) : '';
  const bref = enBref(ligne, jumelages.get(c.code) ?? [], surface.get(c.code), altitudes.get(c.code));
  const fiche = construireFiche(c, {
    wikipedia: article && ligne.article ? { extrait, page: ligne.article, ...(photoUtile(article.image) ? { image: adressePhoto(article.image) } : {}) } : null,
    personnes: meilleurs(personnes.get(c.code) ?? [], 8).map((p) => ({ nom: p.pLabel, role: p.pDescription ?? '' })),
    tournages: meilleurs(tournages.get(c.code) ?? [], 10).map((t) => ({ titre: t.fLabel, ...(t.annee ? { annee: Number(t.annee) } : {}) })),
    osm: lieux.autour(c),
    ...(bref ? { enBref: bref } : {}),
    manquantes: [],
  }, maintenant);
  const chemin = cheminFiches(c.code);
  fichiers.set(chemin, { ...fichiers.get(chemin), [c.code]: compacter(fiche) });
  nombre++;
  if (fiche.image) avec.photo++;
  if (fiche.presentation) avec.texte++;
  if (fiche.aFaire.length) avec.aFaire++;
  if (fiche.manger.length) avec.manger++;
  if (fiche.dormir.length) avec.dormir++;
}

await mkdir('public/donnees/fiches', { recursive: true });
let octets = 0;
let plusGros = 0;
for (const [chemin, f] of fichiers) {
  const texte = JSON.stringify({ v: maintenant, f });
  octets += texte.length;
  plusGros = Math.max(plusGros, gzipSync(texte).length);
  await writeFile(`public/donnees/${chemin}`, texte);
}
console.log(`${nombre} fiches dans ${fichiers.size} fichiers, ${(octets / 1e6).toFixed(1)} Mo, plus gros fichier transmis : ${(plusGros / 1000).toFixed(0)} ko`);
console.log('non préparées :', absentes, '· avec :', avec);
