import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import './appli/pli.css';
import { SuiviRappel } from './appli/BoutonRappel';
import { enAppli } from './appli/natif';
import { Accueil } from './ecrans/Accueil';
import { CommentCaMarche } from './ecrans/CommentCaMarche';
import { Confidentialite } from './ecrans/Confidentialite';
import { Introuvable, Mentions } from './ecrans/Mentions';
import { LimiteErreur } from './ui/LimiteErreur';
import { PiedDePage } from './ui/PiedDePage';
import { Audience } from './ui/stats';
import { BasculeTheme } from './ui/BasculeTheme';
import { RetourEnHaut } from './ui/RetourEnHaut';

// Seul l'accueil est dans le chargement initial : chaque autre écran arrive à la demande.
const Alphabet = lazy(() => import('./ecrans/Alphabet').then((m) => ({ default: m.Alphabet })));
const Depart = lazy(() => import('./ecrans/Depart').then((m) => ({ default: m.Depart })));
const FicheCommune = lazy(() => import('./ecrans/FicheCommune').then((m) => ({ default: m.FicheCommune })));
const Tirage = lazy(() => import('./ecrans/Tirage').then((m) => ({ default: m.Tirage })));

export function Routes_() {
  return (
    <>
      <BasculeTheme />
      <RetourEnHaut />
      <Audience />
      {enAppli() && <SuiviRappel />}
      <LimiteErreur>
      <Suspense fallback={<main className="page page--attente" aria-busy="true" />}>
    <Routes>
      <Route path="/" element={<Accueil />} />
      <Route path="/depart" element={<Depart />} />
      <Route path="/tirage" element={<Tirage />} />
      <Route path="/fiche/:code" element={<FicheCommune />} />
      <Route path="/alphabet" element={<Alphabet />} />
      <Route path="/comment-ca-marche" element={<CommentCaMarche />} />
      <Route path="/mentions" element={<Mentions />} />
      <Route path="/confidentialite" element={<Confidentialite />} />
      <Route path="*" element={<Introuvable />} />
    </Routes>
      </Suspense>
      </LimiteErreur>
      <PiedDePage />
    </>
  );
}
