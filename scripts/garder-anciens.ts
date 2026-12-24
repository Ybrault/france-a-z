/**
 * À la mise en ligne : garde les fichiers des versions précédentes (scripts, styles, polices).
 * GitHub sert encore l'ancien accueil jusqu'à 10 minutes, et un onglet peut rester ouvert plusieurs jours :
 * sans ces fichiers, la page s'affiche mais ne répond plus.
 * Lancer : npx tsx scripts/garder-anciens.ts https://abcdetour.fr/
 */
import { readdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const JOURS = 7;
/** Nom du fichier → dernière mise en ligne où il servait. */
type Liste = Record<string, string>;
const NOM_SUR = /^[\w.-]+-[\w-]{8}\.(m?js|css|woff2)$/;

/** Site en ligne sans liste (première fois) : on suit les noms de fichiers cités par l'accueil, puis par chaque fichier trouvé. */
async function explorer(site: string, date: string, lire: typeof fetch): Promise<Liste> {
  const trouves: Liste = {};
  const visiter = async (adresse: string): Promise<void> => {
    const reponse = await lire(adresse);
    if (!reponse.ok) return;
    const noms = [...new Set((await reponse.text()).match(/[\w.-]+-[\w-]{8}\.(?:m?js|css|woff2)\b/g) ?? [])].filter((nom) => !(nom in trouves));
    for (const nom of noms) trouves[nom] = date;
    await Promise.all(noms.filter((nom) => !nom.endsWith('.woff2')).map((nom) => visiter(`${site}assets/${nom}`)));
  };
  await visiter(site);
  return trouves;
}

export async function garderAnciens(site: string, dossier: string, maintenant = new Date(), lire: typeof fetch = fetch) {
  const actuels = (await readdir(dossier)).filter((nom) => NOM_SUR.test(nom));
  const liste: Liste = Object.fromEntries(actuels.map((nom) => [nom, maintenant.toISOString()]));
  const gardes: string[] = [];
  const perdus: string[] = [];
  // « ?… » : évite de lire une liste restée en cache.
  const reponse = await lire(`${site}assets/versions.json?${maintenant.getTime()}`);
  if (!reponse.ok && reponse.status !== 404) throw new Error(`Liste des anciens fichiers illisible (${reponse.status})`);
  const anciens = reponse.ok ? ((await reponse.json()) as Liste) : await explorer(site, maintenant.toISOString(), lire);
  const limite = maintenant.getTime() - JOURS * 86_400_000;
  await Promise.all(
    Object.entries(anciens).map(async ([nom, date]) => {
      if (nom in liste || !NOM_SUR.test(nom) || !(Date.parse(date) >= limite)) return;
      const fichier = await lire(`${site}assets/${nom}`);
      if (!fichier.ok) return void perdus.push(nom);
      await writeFile(`${dossier}/${nom}`, Buffer.from(await fichier.arrayBuffer()));
      liste[nom] = date;
      gardes.push(nom);
    }),
  );
  await writeFile(`${dossier}/versions.json`, JSON.stringify(liste));
  return { actuels: actuels.length, gardes, perdus };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { actuels, gardes, perdus } = await garderAnciens(process.argv[2]!, 'dist/assets');
  console.log(`${actuels} fichiers actuels, ${gardes.length} anciens gardés${perdus.length ? `, introuvables : ${perdus.join(', ')}` : ''}`);
}
