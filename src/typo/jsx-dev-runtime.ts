import * as react from 'react/jsx-dev-runtime';
import { avecTypographie } from './enfants';

export type { JSX } from 'react/jsx-dev-runtime';
export const Fragment = react.Fragment;
export const jsxDEV: typeof react.jsxDEV = (type, props, ...reste) => react.jsxDEV(type, avecTypographie(type, props), ...reste);
