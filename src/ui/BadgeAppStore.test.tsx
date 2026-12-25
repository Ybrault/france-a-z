import { render, screen } from '@testing-library/react';
import { APP_STORE, BadgeAppStore } from './BadgeAppStore';

afterEach(() => vi.unstubAllEnvs());

it('mène à la fiche de l’app sur l’App Store', () => {
  render(<BadgeAppStore />);
  expect(screen.getByRole('link', { name: 'Télécharger ABCDétour dans l’App Store' })).toHaveAttribute('href', APP_STORE);
});

it('n’apparaît pas dans l’appli', () => {
  vi.stubEnv('VITE_APPLI', 'oui');
  const { container } = render(<BadgeAppStore />);
  expect(container).toBeEmptyDOMElement();
});
