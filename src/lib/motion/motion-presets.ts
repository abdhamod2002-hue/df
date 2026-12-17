import type { Transition, Variants } from 'motion/react';

export const EDITORIAL_EASE = [0.16, 1, 0.3, 1] as const;

export const editorialTransition: Transition = {
  duration: 0.42,
  ease: EDITORIAL_EASE,
};

export const microTransition: Transition = {
  duration: 0.22,
  ease: EDITORIAL_EASE,
};

export const pageTransitionVariants: Variants = {
  initial: { opacity: 0 },
  enter: {
    opacity: 1,
    transition: { duration: 0.3, ease: EDITORIAL_EASE },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.18, ease: EDITORIAL_EASE },
  },
};

export const dropdownMenuVariants: Variants = {
  closed: {
    opacity: 0,
    y: -6,
    scale: 0.98,
    transition: { duration: 0.16, ease: EDITORIAL_EASE },
  },
  open: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.22, ease: EDITORIAL_EASE },
  },
};

export const collapsiblePanelVariants: Variants = {
  collapsed: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.18, ease: EDITORIAL_EASE },
  },
  expanded: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.32, ease: EDITORIAL_EASE },
  },
};
