/** Shared timing for the opening sequence, so the loader, hero and navbar stay in step. */

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_IO = [0.65, 0, 0.35, 1] as const;

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Seconds, counted from the moment the loader starts to lift. */
export const INTRO = {
  lead: 0.55, // loader is still fading out
  draw: 1.3, // the circle draws itself in the middle of the screen
  hold: 0.35, // a beat to admire it
  move: 1.25, // then it glides to its place in the hero
  startScale: 1.35, // it is drawn a little larger than its final size
} as const;

/** When the rest of the page should start easing in. */
export const CONTENT_AT = INTRO.lead + INTRO.draw + INTRO.hold + 0.2;

/** Delay to add to page animations: nothing for people who prefer reduced motion. */
export const introBase = () => (prefersReducedMotion() ? 0 : CONTENT_AT);
