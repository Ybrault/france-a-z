import type { ElementType } from 'react';
import { typographie } from './typographie';

const corriger = (e: unknown): unknown => (typeof e === 'string' ? typographie(e) : e);

/** Applique la typographie française à tout texte affiché, sans toucher aux scripts, aux styles ni aux attributs. */
export function avecTypographie<P>(type: ElementType, props: P): P {
  if (type === 'script' || type === 'style') return props;
  const enfants = (props as { children?: unknown } | null)?.children;
  if (typeof enfants === 'string') {
    const children = typographie(enfants);
    return children === enfants ? props : { ...props, children };
  }
  return Array.isArray(enfants) && enfants.some((e) => corriger(e) !== e) ? { ...props, children: enfants.map(corriger) } : props;
}
