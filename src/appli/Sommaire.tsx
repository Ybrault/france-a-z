import { useEffect, useRef, useState } from 'react';

type Chapitre = { id: string; titre: string };

/** Page de gauche du livre : les chapitres de la fiche. Affiché seulement quand la fiche tient sur deux pages (pli.css). */
export function Sommaire({ cle }: { cle: string }) {
  const [chapitres, setChapitres] = useState<Chapitre[]>([]);
  const [courant, setCourant] = useState('');
  /** Chapitre touché : il reste allumé jusqu'à ce qu'on fasse défiler soi-même, même s'il est trop court pour arriver en haut. */
  const choisi = useRef('');

  useEffect(() => {
    // Les bons plans n'ont pas encore de contenu : inutile d'y mener.
    const titres = [...document.querySelectorAll<HTMLElement>('.fiche__corps .rubrique h2[id]')].filter((t) => t.textContent !== 'Bons plans partenaires');
    const suivre = () => {
      if (choisi.current) return setCourant(choisi.current);
      const enBas = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const passes = titres.filter((t) => t.getBoundingClientRect().top < window.innerHeight * 0.4);
      setCourant((enBas ? titres.at(-1) : passes.at(-1) ?? titres[0])?.id ?? '');
    };
    const image = requestAnimationFrame(() => {
      setChapitres(titres.map((t) => ({ id: t.id, titre: t.textContent ?? '' })));
      suivre();
    });
    const relacher = () => { choisi.current = ''; };
    relacher();
    window.addEventListener('scroll', suivre, { passive: true });
    window.addEventListener('wheel', relacher, { passive: true });
    window.addEventListener('touchmove', relacher, { passive: true });
    window.addEventListener('keydown', relacher);
    return () => {
      cancelAnimationFrame(image);
      window.removeEventListener('scroll', suivre);
      window.removeEventListener('wheel', relacher);
      window.removeEventListener('touchmove', relacher);
      window.removeEventListener('keydown', relacher);
    };
  }, [cle]);

  function ouvrir(id: string) {
    choisi.current = id;
    setCourant(id);
    const doux = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(id)?.closest('.rubrique')?.scrollIntoView({ behavior: doux ? 'smooth' : 'auto', block: 'start' });
  }

  if (chapitres.length < 2) return null;
  return (
    <nav className="sommaire" aria-label="Chapitres de la fiche">
      {chapitres.map((c) => (
        <button key={c.id} type="button" aria-current={c.id === courant ? 'true' : undefined} onClick={() => ouvrir(c.id)}>{c.titre}</button>
      ))}
    </nav>
  );
}
