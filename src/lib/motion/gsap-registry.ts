import { useEffect, useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { clamp01, linearProgress } from '../scroll-progress';

let registered = false;

export const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function registerGsapPlugins(): boolean {
  if (typeof window === 'undefined') return false;
  if (!registered) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    registered = true;
  }
  return true;
}

export type WordLightingState = {
  opacity: number;
  current: boolean;
};

/**
 * Pure deterministic calculation for About section word-by-word reading light.
 * Avoids layout queries inside scroll callbacks and snaps cleanly when reduced motion is active.
 */
export function computeAboutWordLighting(
  readProgress: number,
  wordIndex: number,
  totalWords: number,
  reduced: boolean,
): WordLightingState {
  if (reduced) {
    return { opacity: 1, current: false };
  }
  const safeTotal = Math.max(1, totalWords - 1);
  const clampedProgress = clamp01(readProgress);
  const wordPos = clamp01(wordIndex / safeTotal);
  const lit = linearProgress(clampedProgress, wordPos - 0.06, wordPos + 0.045);
  // Eight steps per word instead of a new value every frame: the eye can't tell, the style engine can.
  const opacity = Math.round((0.62 + (Math.round(lit * 8) / 8) * 0.38) * 1000) / 1000;
  const current =
    clampedProgress > 0.015 &&
    clampedProgress < 0.985 &&
    Math.abs(clampedProgress - wordPos) <= 0.05;
  return { opacity, current };
}

export type HeroExitFrame = {
  shadeOpacity: number;
  photoScale: number;
  photoOpacity: number;
  portraitYvh: number;
  portraitOpacity: number;
  copyYvh: number;
  copyOpacity: number;
};

/**
 * Pure Hero scroll-exit interpolation using compositor-only transform/opacity properties.
 */
export function computeHeroExitFrame(exitRatio: number, reduced: boolean): HeroExitFrame {
  if (reduced) {
    return {
      shadeOpacity: 0,
      photoScale: 1,
      photoOpacity: 1,
      portraitYvh: 0,
      portraitOpacity: 1,
      copyYvh: 0,
      copyOpacity: 1,
    };
  }
  const exit = clamp01(exitRatio);
  // Depth hand-off: the mosque pushes in and dims, the copy leaves first,
  // the portrait lingers a beat longer, so the eye lands on About's title.
  return {
    shadeOpacity: clamp01((exit - 0.12) / 0.6),
    photoScale: 1 + exit * 0.08,
    photoOpacity: 1 - exit * 0.6,
    portraitYvh: exit === 0 ? 0 : exit * -6,
    portraitOpacity: 1 - clamp01((exit - 0.3) / 0.65),
    copyYvh: exit === 0 ? 0 : exit * -8,
    copyOpacity: 1 - clamp01(exit / 0.62),
  };
}

export { gsap, ScrollTrigger };
