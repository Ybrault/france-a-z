import type { Commune } from '../domaine/types';

export type Lieu = {
  nom: string;
  /** Libellé lisible : « Restaurant », « Château », « Hôtel »… */
  type: string;
  lat: number;
  lon: number;
  /** Identifiant OpenStreetMap (« node/123 »), pour revérifier le lieu plus tard. */
  osmId?: string;
  /** Distance au centre de la commune, renseignée quand le lieu est aux alentours. */
  distanceKm?: number;
  detail?: string;
  horaires?: string;
  site?: string;
};

export type EnBref = { gentile?: string; superficieKm2?: number; altitudesM?: [min: number, max: number]; site?: string; jumelages?: string[] };

export type Fiche = {
  code: string;
  /** « complete » : rédigée (étape 1b). « faits-bruts » : faits sourcés assemblés sans rédaction. */
  niveau: 'complete' | 'faits-bruts';
  presentation?: string;
  enBref?: EnBref;
  image?: { url: string; page: string };
  aFaire: { titre: string; texte: string; lieu?: Lieu }[];
  manger: Lieu[];
  dormir: Lieu[];
  anecdote?: string;
  personnalites: { nom: string; role: string }[];
  tournages: { titre: string; annee?: number }[];
  specialite?: string;
  evenement?: string;
  saison?: string;
  sources: { libelle: string; url: string }[];
  /** Sources qui n'ont pas répondu : la fiche est partielle. */
  manquantes: string[];
  verifieeLe: string;
};

export interface SourceFiches {
  obtenir(commune: Commune): Promise<Fiche>;
}
