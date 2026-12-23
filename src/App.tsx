import { Route, Routes } from 'react-router-dom';

function Provisoire({ titre }: { titre: string }) {
  return (
    <main className="page">
      <h1>{titre}</h1>
    </main>
  );
}

export function Routes_() {
  return (
    <Routes>
      <Route path="/" element={<Provisoire titre="France de A à Z" />} />
      <Route path="/depart" element={<Provisoire titre="Ton point de départ" />} />
      <Route path="/tirage" element={<Provisoire titre="Tirage" />} />
      <Route path="/fiche/:code" element={<Provisoire titre="Fiche" />} />
      <Route path="/alphabet" element={<Provisoire titre="Mon alphabet" />} />
      <Route path="*" element={<Provisoire titre="Page introuvable" />} />
    </Routes>
  );
}
