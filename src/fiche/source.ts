import { baseFiches, enAppli } from '../appli/natif';
import type { Commune } from '../domaine/types';
import { construireFiche, type ElementOsm, type Faits } from './construire';
import { cheminFiches, deplier, type FichierFiches } from './pretes';
import type { Fiche, SourceFiches } from './types';

/**
 * Une fiche est d'abord lue dans les fichiers préparés à l'avance et servis avec le site (voir pretes.ts).
 * À défaut (commune non préparée, fichier illisible), les faits sont collectés en direct auprès des sources libres.
 * Étape 1b : la rédaction par IA viendra enrichir ces mêmes fiches côté serveur.
 */
export const CLE_CACHE = 'faz.fiche.';
const VALIDITE_MS = 30 * 24 * 3600 * 1000;
const DELAI_MS = 25000;
// Overpass renvoie souvent une erreur passagère (502, 504) : un second essai après une courte pause.
const PAUSE_SECOND_ESSAI_MS = import.meta.env.MODE === 'test' ? 0 : 1500;

const WIKIDATA = 'https://query.wikidata.org/sparql';
const OVERPASS = 'https://overpass-api.de/api/interpreter';

type Liaison = Record<string, { value: string } | undefined>;

async function enJson<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(DELAI_MS) });
  if (!r.ok) throw new Error(`${r.status}`);
  return (await r.json()) as T;
}

async function sparql(requete: string): Promise<Liaison[]> {
  const r = await enJson<{ results: { bindings: Liaison[] } }>(`${WIKIDATA}?format=json&query=${encodeURIComponent(requete)}`, {
    headers: { Accept: 'application/sparql-results+json' },
  });
  return r.results.bindings;
}

const commune_ = (code: string) => `?c wdt:P374 "${code.replace(/[^0-9AB]/g, '')}".`;
const LIBELLES = 'SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,mul". }';

async function wikidata(code: string) {
  const [article, personnes, tournages] = await Promise.all([
    sparql(`SELECT ?article WHERE { ${commune_(code)} ?article schema:about ?c; schema:isPartOf <https://fr.wikipedia.org/>. } LIMIT 1`),
    sparql(`SELECT ?pLabel ?pDescription WHERE { ${commune_(code)} ?p wdt:P19 ?c; wdt:P31 wd:Q5; wikibase:sitelinks ?sl. FILTER(?sl >= 3) ${LIBELLES} } ORDER BY DESC(?sl) LIMIT 8`),
    sparql(`SELECT ?fLabel (YEAR(MIN(?date)) AS ?annee) WHERE { ${commune_(code)} ?f wdt:P915 ?c; wikibase:sitelinks ?sl. OPTIONAL { ?f wdt:P577 ?date. } ${LIBELLES} } GROUP BY ?fLabel ?sl ORDER BY DESC(?sl) LIMIT 10`),
  ]);
  return {
    titre: article[0]?.article ? decodeURIComponent(article[0].article.value.split('/wiki/')[1] ?? '') : null,
    personnes: personnes.map((b) => ({ nom: b.pLabel?.value ?? '', role: b.pDescription?.value ?? '' })),
    tournages: tournages.map((b) => ({ titre: b.fLabel?.value ?? '', ...(b.annee ? { annee: Number(b.annee.value) } : {}) })),
  };
}

async function wikipedia(titre: string): Promise<Faits['wikipedia']> {
  const r = await enJson<{ extract?: string; content_urls?: { desktop?: { page?: string } }; thumbnail?: { source?: string } }>(
    `https://fr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titre)}`,
  );
  const page = r.content_urls?.desktop?.page;
  if (!r.extract || !page) return null;
  return { extrait: r.extract, page, ...(r.thumbnail?.source ? { image: r.thumbnail.source } : {}) };
}

async function osm(c: Commune): Promise<ElementOsm[]> {
  const proche = c.pop > 50000 ? 5000 : c.pop > 5000 ? 3500 : 2500;
  const autour = (m: number) => `(around:${m},${c.lat},${c.lon})`;
  // Une limite par famille : dans une grande ville, des centaines de restaurants ne doivent pas chasser les sites à voir.
  const requete = `[out:json][timeout:20];
(nwr${autour(proche)}[amenity~"^(restaurant|cafe|bar|pub)$"][name];);out center tags 80;
(nwr${autour(proche * 2)}[tourism~"^(hotel|guest_house|camp_site|chalet|hostel)$"][name];);out center tags 60;
(nwr${autour(12000)}[tourism~"^(museum|attraction|viewpoint|gallery|zoo|theme_park)$"][name];
nwr${autour(12000)}[historic~"^(castle|abbey|archaeological_site|fort|ruins|manor|city_gate|monument)$"][name];);out center tags 160;
(nwr${autour(proche)}[historic=church][name];
nwr${autour(proche)}[leisure~"^(park|garden|nature_reserve)$"][name];);out center tags 60;`;
  const demander = async () => {
    const r = await enJson<{ elements: ElementOsm[]; remark?: string }>(OVERPASS, { method: 'POST', body: new URLSearchParams({ data: requete }) });
    // Délai ou mémoire dépassés : Overpass répond 200 avec une remarque et une liste vide ou partielle.
    if (r.remark && /error|timed out|out of memory/i.test(r.remark)) throw new Error(r.remark);
    return r;
  };
  const r = await demander().catch(async () => {
    await new Promise((fin) => setTimeout(fin, PAUSE_SECOND_ESSAI_MS));
    return demander();
  });
  return r.elements;
}

function garder(fiche: Fiche) {
  try {
    localStorage.setItem(CLE_CACHE + fiche.code, JSON.stringify(fiche));
  } catch {
    // Stockage plein ou indisponible : la fiche sera simplement recollectée.
  }
}

function lireCache(code: string, memeAncienne = false): Fiche | null {
  try {
    const f = JSON.parse(localStorage.getItem(CLE_CACHE + code) ?? 'null') as Fiche | null;
    if (!f || f.code !== code || !Array.isArray(f.aFaire) || !Array.isArray(f.manger) || !Array.isArray(f.dormir)) return null;
    if (!memeAncienne && Date.now() - new Date(f.verifieeLe).getTime() > VALIDITE_MS) return null;
    return f;
  } catch {
    return null;
  }
}

const enCours = new Map<string, Promise<Fiche | null>>();
export const oublierFichesPretes = () => enCours.clear();

function fichePrete(code: string): Promise<Fiche | null> {
  const connue = enCours.get(code);
  if (connue) return connue;
  const promesse = enJson<FichierFiches>(`${baseFiches()}donnees/${cheminFiches(code)}`)
    .then((r) => (r.f?.[code] && r.v ? deplier(code, r.f[code], r.v) : null))
    .catch(() => {
      enCours.delete(code); // panne passagère : on retentera à la prochaine demande
      return null;
    });
  enCours.set(code, promesse);
  return promesse;
}

/** Dès le tirage : la fiche et sa photo sont déjà là quand on ouvre la page. */
export function prechargerFiche(commune: Commune): void {
  void fichePrete(commune.code).then((f) => {
    if (f?.image) new Image().src = f.image.url;
  });
}

export const sourceFiches: SourceFiches = {
  async obtenir(commune) {
    const prete = await fichePrete(commune.code);
    if (prete) {
      if (enAppli()) garder(prete); // lisible ensuite sans réseau, une fois sur place
      return prete;
    }
    const connue = lireCache(commune.code);
    if (connue) return connue;

    const manquantes: string[] = [];
    const [wd, lieux] = await Promise.all([
      wikidata(commune.code).catch(() => null),
      osm(commune).catch(() => null),
    ]);
    if (!wd) manquantes.push('Wikidata');
    // L'article vient du lien Wikidata de la commune, jamais d'une recherche par nom (risque d'homonyme).
    const wp = !wd ? undefined : wd.titre ? await wikipedia(wd.titre).catch(() => undefined) : null;
    if (wp === undefined) manquantes.push('Wikipédia');
    if (!lieux) manquantes.push('OpenStreetMap');

    const fiche = construireFiche(
      commune,
      { wikipedia: wp ?? null, personnes: wd?.personnes ?? [], tournages: wd?.tournages ?? [], osm: lieux ?? [], manquantes },
      new Date().toISOString(),
    );
    if (manquantes.length === 0) {
      garder(fiche);
    } else if (!wd && !lieux) {
      // Rien ne répond (pas de réseau) : une fiche ancienne vaut mieux qu'une fiche vide.
      return lireCache(commune.code, true) ?? fiche;
    }
    return fiche;
  },
};
