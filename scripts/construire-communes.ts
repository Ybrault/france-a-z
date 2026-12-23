import { mkdir, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { LETTRES } from '../src/domaine/types';
import { versFichiers, type CommuneApi } from './communes-lib';

const URL_API = 'https://geo.api.gouv.fr/communes?fields=nom,code,centre,population,codeDepartement&type=commune-actuelle';
const DOSSIER = new URL('../public/donnees/communes/', import.meta.url);

const reponse = await fetch(URL_API);
if (!reponse.ok) throw new Error(`geo.api.gouv.fr a répondu ${reponse.status}`);
const fichiers = versFichiers((await reponse.json()) as CommuneApi[]);

await mkdir(DOSSIER, { recursive: true });
let total = 0;
for (const l of LETTRES) {
  const json = JSON.stringify(fichiers[l]);
  await writeFile(new URL(`${l}.json`, DOSSIER), json);
  total += fichiers[l].length;
  console.log(`${l} : ${String(fichiers[l].length).padStart(5)} communes, ${(gzipSync(json).length / 1024).toFixed(0)} ko compressé`);
}
console.log(`Total : ${total} communes`);
