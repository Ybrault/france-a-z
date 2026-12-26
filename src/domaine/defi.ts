import { useStore } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { RELANCES_MAX } from './tirage';
import { LETTRES, type Commune, type Duree, type Lettre, type Point, type Reglages, type Transport } from './types';

export const CLE_STOCKAGE = 'faz.defi';
const VERSION = 1;

export type Depart = Point & { libelle: string };
export type EtatLettre = {
  commune: Commune | null;
  ecartees: string[];
  relances: number;
  reglages: Reglages;
  rayonEffectifKm: number | null;
  faite: boolean;
  faiteLe?: string;
};
export type Donnees = { depart: Depart | null; lettres: Partial<Record<Lettre, EtatLettre>> };
export type Defi = Donnees & {
  lettreCourante(): Lettre | null;
  definirDepart(d: Depart): void;
  /** Oublie le point de départ ; les lettres déjà tirées restent. */
  oublierDepart(): void;
  /** Réglages en cours, pas encore tirés : gardés le temps de la visite, pour changer de départ sans les refaire. */
  brouillon: { lettre: Lettre; reglages: Reglages } | null;
  esquisser(lettre: Lettre, reglages: Reglages): void;
  reglagesProposes(): Reglages;
  enregistrerTirage(l: Lettre, c: Commune, r: Reglages, rayonEffectifKm: number | null): void;
  relancer(l: Lettre, c: Commune, rayonEffectifKm: number | null): void;
  marquerFaite(l: Lettre): void;
  /** Appui par erreur : possible tant que la lettre suivante n'est pas tirée. */
  peutAnnuler(l: Lettre): boolean;
  annulerFaite(l: Lettre): void;
  reinitialiser(): void;
};

export const POP_MIN_DEFAUT = 1000;
/** Distance minimale proposée d'office, en km. Le joueur peut toujours la changer. */
const MIN_PAR_TRANSPORT: Record<Transport, number> = { voiture: 50, moto: 25, train: 100, velo: 0 };
export const POP_MAX_GRANDE_VILLE = 100000;
export const REGLAGES_DEFAUT: Reglages = { rayonKm: 150, duree: 'weekend', transports: ['voiture'], popMin: POP_MIN_DEFAUT, popMax: null, minKm: MIN_PAR_TRANSPORT.voiture };
const RAYON_PAR_DUREE = { weekend: 150, semaine: 500, libre: 300 } as const;
/** Au moins 100 km en train : 150 km de rayon ne laisseraient presque rien près des côtes. */
const RAYON_EN_TRAIN = { weekend: 300, semaine: 500, libre: 300 } as const;
const RAYON_A_VELO = { weekend: 75, semaine: 300, libre: 150 } as const;
/** Rayon proposé d'office : plus court à vélo seul, plus long en train (avec ou sans vélo). */
export const rayonPropose = (duree: Duree, transports: Transport[]): number =>
  (veloSeul(transports) ? RAYON_A_VELO : enTrain(transports) ? RAYON_EN_TRAIN : RAYON_PAR_DUREE)[duree];
const VIERGE: Donnees = { depart: null, lettres: {} };

const veloSeul = (transports: Transport[]) => transports.length > 0 && transports.every((t) => t === 'velo');
const enTrain = (transports: Transport[]) => transports.includes('train') && !transports.some((t) => t === 'voiture' || t === 'moto');
/** Plusieurs transports : le plus petit minimum, pour n'en brider aucun. */
export const minPropose = (transports: Transport[]): number =>
  transports.length > 0 ? Math.min(...transports.map((t) => MIN_PAR_TRANSPORT[t])) : MIN_PAR_TRANSPORT.voiture;
/** Rayon et distance minimale proposés suivent les transports, sauf si le joueur en a choisi d'autres. */
export function changerTransports(r: Reglages, transports: Transport[]): Reglages {
  return {
    ...r, transports,
    rayonKm: r.rayonKm === rayonPropose(r.duree, r.transports) ? rayonPropose(r.duree, transports) : r.rayonKm,
    minKm: r.minKm === minPropose(r.transports) ? minPropose(transports) : r.minKm,
  };
}

const estObjet = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const estNombre = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

const rayonValide = (v: unknown) => v === null || (estNombre(v) && v > 0 && v <= 2000);
const TRANSPORTS = ['voiture', 'moto', 'train', 'velo'];
const DUREES = ['weekend', 'semaine', 'libre'];
const popValide = (v: unknown) => v === undefined || v === null || (estNombre(v) && v >= 0);
const reglagesValides = (r: unknown) =>
  estObjet(r) && rayonValide(r.rayonKm) && DUREES.includes(r.duree as string) && Array.isArray(r.transports) && r.transports.every((t) => TRANSPORTS.includes(t as string)) && popValide(r.popMin) && popValide(r.popMax) && (r.minKm === undefined || (estNombre(r.minKm) && r.minKm >= 0));
const communeValide = (c: unknown) =>
  estObjet(c) && typeof c.code === 'string' && typeof c.nom === 'string' && typeof c.dep === 'string' && estNombre(c.lat) && estNombre(c.lon) && estNombre(c.pop);

/** L'avion n'est plus proposé : on le retire des lettres déjà tirées, sans perdre la progression. */
function sansAvion(e: unknown): unknown {
  if (!estObjet(e) || !estObjet(e.reglages) || !Array.isArray(e.reglages.transports) || !e.reglages.transports.includes('avion')) return e;
  const transports = e.reglages.transports.filter((t) => t !== 'avion');
  return { ...e, reglages: { ...e.reglages, transports: transports.length > 0 ? transports : ['train'] } };
}

/** Ne garde que ce qui a la forme attendue ; tout le reste repart d'un défi vierge. */
function valider(brut: unknown): Donnees {
  if (!estObjet(brut) || !estObjet(brut.lettres)) return VIERGE;
  const d = brut.depart;
  const depart = estObjet(d) && estNombre(d.lat) && estNombre(d.lon) && typeof d.libelle === 'string' ? (d as Depart) : null;
  const lettres: Donnees['lettres'] = {};
  for (const l of LETTRES) {
    const e = sansAvion(brut.lettres[l]);
    if (!estObjet(e) || !reglagesValides(e.reglages) || !Array.isArray(e.ecartees) || !e.ecartees.every((x) => typeof x === 'string')) continue;
    if (!estNombre(e.relances) || e.relances < 0 || !rayonValide(e.rayonEffectifKm)) continue;
    const c = e.commune;
    if (c !== null && !communeValide(c)) continue;
    lettres[l] = e as unknown as EtatLettre;
  }
  return { depart, lettres };
}

export function creerDefi(): StoreApi<Defi> {
  return createStore<Defi>()(
    persist(
      (set, get) => ({
        ...VIERGE,
        lettreCourante: () => LETTRES.find((l) => !get().lettres[l]?.faite) ?? null,
        brouillon: null,
        definirDepart: (depart) => set({ depart }),
        oublierDepart: () => set({ depart: null }),
        esquisser: (lettre, reglages) => set({ brouillon: { lettre, reglages } }),
        reglagesProposes: () => {
          const tirees = LETTRES.filter((l) => get().lettres[l]?.commune);
          const derniere = tirees.at(-1);
          // Un défi commencé avant ce réglage le reçoit pour les lettres suivantes.
          if (!derniere) return REGLAGES_DEFAUT;
          const { reglages } = get().lettres[derniere]!;
          return { ...reglages, minKm: reglages.minKm ?? minPropose(reglages.transports) };
        },
        enregistrerTirage: (l, commune, reglages, rayonEffectifKm) => {
          if (get().lettres[l]?.commune) return; // déjà tirée : seules les relances changent la commune
          set({ lettres: { ...get().lettres, [l]: { commune, ecartees: [], relances: 0, reglages, rayonEffectifKm, faite: false } } });
        },
        relancer: (l, commune, rayonEffectifKm) => {
          const e = get().lettres[l];
          if (!e?.commune || e.faite || e.relances >= RELANCES_MAX) return;
          set({
            lettres: {
              ...get().lettres,
              [l]: { ...e, commune, ecartees: [...e.ecartees, e.commune.code], relances: e.relances + 1, rayonEffectifKm },
            },
          });
        },
        marquerFaite: (l) => {
          const e = get().lettres[l];
          if (get().lettreCourante() !== l || !e?.commune) return;
          set({ lettres: { ...get().lettres, [l]: { ...e, faite: true, faiteLe: new Date().toISOString() } } });
        },
        peutAnnuler: (l) => {
          const suivante = LETTRES[LETTRES.indexOf(l) + 1];
          return get().lettres[l]?.faite === true && !(suivante && get().lettres[suivante]?.commune);
        },
        annulerFaite: (l) => {
          if (!get().peutAnnuler(l)) return;
          set({ lettres: { ...get().lettres, [l]: { ...get().lettres[l]!, faite: false, faiteLe: undefined } } });
        },
        reinitialiser: () => set({ ...VIERGE, brouillon: null }),
      }),
      {
        name: CLE_STOCKAGE,
        version: VERSION,
        storage: createJSONStorage(() => localStorage),
        partialize: ({ depart, lettres }) => ({ depart, lettres }),
        migrate: () => VIERGE,
        merge: (persiste, courant) => ({ ...courant, ...valider(persiste) }),
      },
    ),
  );
}

export const defi = creerDefi();

export function useDefi(): Defi;
export function useDefi<T>(selecteur: (d: Defi) => T): T;
export function useDefi<T>(selecteur?: (d: Defi) => T) {
  return useStore(defi, selecteur ?? ((d) => d as unknown as T));
}
