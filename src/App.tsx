import { Route, Routes } from 'react-router-dom';
import { Accueil } from './ecrans/Accueil';
import { Alphabet } from './ecrans/Alphabet';
import { Depart } from './ecrans/Depart';
import { FicheCommune } from './ecrans/FicheCommune';
import { Tirage } from './ecrans/Tirage';
import { BasculeTheme } from './ui/BasculeTheme';

function Provisoire({ titre }: { titre: string }) {
  return (
    <main className="page">
      <h1>{titre}</h1>
    </main>
  );
}

export function Routes_() {
  return (
    <>
      <BasculeTheme />
    <Routes>
      <Route path="/" element={<Accueil />} />
      <Route path="/depart" element={<Depart />} />
      <Route path="/tirage" element={<Tirage />} />
      <Route path="/fiche/:code" element={<FicheCommune />} />
      <Route path="/alphabet" element={<Alphabet />} />
      <Route path="*" element={<Provisoire titre="Page introuvable" />} />
    </Routes>
    </>
  );
}
