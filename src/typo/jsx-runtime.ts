/** Passage obligé de tout le JSX (`jsxImportSource`) : la ponctuation est corrigée une fois pour toutes, fiches comprises. */
import * as react from 'react/jsx-runtime';
import { avecTypographie } from './enfants';

export type { JSX } from 'react/jsx-runtime';
export const Fragment = react.Fragment;
export const jsx: typeof react.jsx = (type, props, cle) => react.jsx(type, avecTypographie(type, props), cle);
export const jsxs: typeof react.jsxs = (type, props, cle) => react.jsxs(type, avecTypographie(type, props), cle);
