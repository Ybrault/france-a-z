/** Collecte Wikidata puis Wikipédia pour toutes les communes, par paquets. Lancer : npm run collecte:wiki */
import { demander, garder, paquets, pause, toutesLesCommunes } from './collecte-lib';

type Liaison = Record<string, { value: string } | undefined>;
const communes = await toutesLesCommunes();

async function sparql(requete: string): Promise<Record<string, string>[]> {
  const r = await demander<{ results: { bindings: Liaison[] } }>('https://query.wikidata.org/sparql', {
    method: 'POST', body: new URLSearchParams({ query: requete }), headers: { Accept: 'application/sparql-results+json' },
  });
  return r.results.bindings.map((b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v!.value])));
}
const FR = 'SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,mul". }';
const REQUETES: Record<string, (v: string) => string> = {
  // Une commune peut avoir plusieurs valeurs (superficie, altitude…) : une ligne par commune.
  commune: (v) => `SELECT ?code (SAMPLE(?a) AS ?article) (SAMPLE(?s) AS ?site) (SAMPLE(?g) AS ?gentile) (SAMPLE(?sup) AS ?superficie) (SAMPLE(?alt) AS ?altitude) WHERE { VALUES ?code { ${v} } ?c wdt:P374 ?code. FILTER NOT EXISTS { ?c wdt:P576 ?fin. }
OPTIONAL { ?a schema:about ?c; schema:isPartOf <https://fr.wikipedia.org/>. } OPTIONAL { ?c wdt:P856 ?s. } OPTIONAL { ?c wdt:P1549 ?g. FILTER(LANG(?g) = "fr") } OPTIONAL { ?c wdt:P2046 ?sup. } OPTIONAL { ?c wdt:P2044 ?alt. } } GROUP BY ?code`,
  personnes: (v) => `SELECT ?code ?sl ?pLabel ?pDescription WHERE { VALUES ?code { ${v} } ?c wdt:P374 ?code. ?p wdt:P19 ?c; wdt:P31 wd:Q5; wikibase:sitelinks ?sl. FILTER(?sl >= 3) ${FR} }`,
  tournages: (v) => `SELECT ?code ?sl ?fLabel (YEAR(MIN(?date)) AS ?annee) WHERE { VALUES ?code { ${v} } ?c wdt:P374 ?code. ?f wdt:P915 ?c; wikibase:sitelinks ?sl. OPTIONAL { ?f wdt:P577 ?date. } ${FR} } GROUP BY ?code ?sl ?f ?fLabel`,
  jumelages: (v) => `SELECT DISTINCT ?code ?jLabel ?paysLabel WHERE { VALUES ?code { ${v} } ?c wdt:P374 ?code. ?c wdt:P190 ?j. OPTIONAL { ?j wdt:P17 ?pays. } ${FR} }`,
};

const titres: string[] = [];
const lots = paquets(communes, 200);
for (const [i, lot] of lots.entries()) {
  const valeurs = lot.map((c) => `"${c.code}"`).join(' ');
  for (const [nom, requete] of Object.entries(REQUETES)) {
    const { donnees, neuf } = await garder(`wikidata/${nom}/${lot[0].code}`, () => sparql(requete(valeurs)));
    if (nom === 'commune') for (const d of donnees) if (d.article) titres.push(decodeURIComponent(d.article.split('/wiki/')[1]).replaceAll('_', ' '));
    if (neuf) await pause(2500);
  }
  if (i % 10 === 0 || i === lots.length - 1) console.log(`wikidata ${i + 1}/${lots.length}, ${titres.length} articles`);
}

type Page = { title: string; extract?: string; thumbnail?: { source: string }; missing?: boolean };
const uniques = [...new Set(titres)].sort();
const groupes = paquets(uniques, 20);
for (const [i, groupe] of groupes.entries()) {
  const { neuf } = await garder(`wikipedia/${String(i).padStart(4, '0')}`, async () => {
    const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', maxlag: '5', redirects: '1', prop: 'extracts|pageimages', exintro: '1', explaintext: '1', exlimit: '20', piprop: 'thumbnail', pithumbsize: '960', pilimit: '50', titles: groupe.join('|') });
    const r = await demander<{ query?: { pages: Page[]; redirects?: { from: string; to: string }[] }; error?: { info: string } }>('https://fr.wikipedia.org/w/api.php', { method: 'POST', body: q }, (x) => (x.query ? null : x.error?.info ?? 'réponse vide'));
    const renvois = new Map((r.query!.redirects ?? []).map((x) => [x.to, x.from]));
    return r.query!.pages.filter((p) => !p.missing).map((p) => ({ titre: renvois.get(p.title) ?? p.title, page: p.title, extrait: p.extract ?? '', image: p.thumbnail?.source ?? null }));
  });
  if (neuf) await pause(300);
  if (i % 100 === 0 || i === groupes.length - 1) console.log(`wikipedia ${i + 1}/${groupes.length}`);
}
console.log('WIKI TERMINÉ');
