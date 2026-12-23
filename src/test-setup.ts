import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

/** Par défaut, les tests tournent avec « réduire les animations » activé. */
export function simulerAnimations(reduites: boolean): void {
  window.matchMedia = ((requete: string) => ({
    matches: requete.includes('prefers-reduced-motion') ? reduites : false,
    media: requete,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
}
beforeEach(() => simulerAnimations(true));
