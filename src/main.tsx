import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/inter';
import './style/jetons.css';
import { Routes_ } from './App';

// Après une mise en ligne, un onglet resté ouvert demande des fichiers qui n'existent plus : on recharge, une seule fois.
window.addEventListener('vite:preloadError', () => {
  try {
    if (Date.now() - Number(sessionStorage.getItem('faz.recharge') ?? 0) < 10000) return;
    sessionStorage.setItem('faz.recharge', String(Date.now()));
  } catch {
    return;
  }
  window.location.reload();
});

const racine = document.getElementById('root')!;
racine.removeAttribute('data-prerendu');
createRoot(racine).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Routes_ />
    </BrowserRouter>
  </StrictMode>,
);
