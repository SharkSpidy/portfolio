import { useLayoutEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue } from "framer-motion";
import { EASE_IO, EASE_OUT, INTRO, prefersReducedMotion } from "../utils/intro";

/**
 * The "Open for freelance work" badge, with its own opening flight:
 *   1. it waits in the middle of the screen, a little larger than life, hidden
 *      underneath the loader, which has just rendered the same badge pixel by pixel
 *   2. the loader dissolves, leaving the finished badge in the middle of the screen
 *   3. the whole badge glides to its place in the hero, shrinking as it goes
 *   4. a soft ripple marks the landing
 * Everything runs on motion values, so no React re-renders during the flight.
 */
export default function FreelanceBadge({ onLanded }: { onLanded: () => void }) {
  const reduced = useRef(prefersReducedMotion()).current;
  const wrapRef = useRef<HTMLDivElement>(null);
  const onLandedRef = useRef(onLanded);
  onLandedRef.current = onLanded;

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const s = useMotionValue(1);
  const show = useMotionValue(reduced ? 1 : 0);
  const ringOpacity = useMotionValue(reduced ? 0.35 : 1);
  const [landed, setLanded] = useState(false);

  useLayoutEffect(() => {
    if (reduced) {
      onLandedRef.current();
      return;
    }
    const el = wrapRef.current;
    if (!el) return;

    // Where the badge naturally sits (offsets ignore transforms, so this is safe to re-run)
    let left = 0;
    let top = 0;
    for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) {
      left += n.offsetLeft;
      top += n.offsetTop;
    }
    const cx = left + el.offsetWidth / 2 - window.scrollX;
    const cy = top + el.offsetHeight / 2 - window.scrollY;

    // Park it in the middle of the screen before the first paint
    x.set(window.innerWidth / 2 - cx);
    y.set(window.innerHeight / 2 - cy);
    s.set(INTRO.startScale);
    ringOpacity.set(1);
    show.set(1);
    setLanded(false);

    const moveAt = INTRO.lead + INTRO.hold;
    const fly = { duration: INTRO.move, delay: moveAt, ease: EASE_IO };
    const runs = [
      animate(x, 0, fly),
      animate(y, 0, fly),
      animate(s, 1, {
        ...fly,
        onComplete: () => {
          setLanded(true);
          onLandedRef.current();
        },
      }),
      animate(ringOpacity, 0.35, { duration: 0.9, delay: moveAt + INTRO.move * 0.6, ease: "easeOut" }),
    ];
    return () => runs.forEach((r) => r.stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The slow spin and the float only start once the badge sets off, so the badge is
  // an exact match for the loader's rendering while it waits in the middle
  const idle = { animationDelay: reduced ? "0s" : `${INTRO.lead + INTRO.hold}s` };

  return (
    <motion.div
      ref={wrapRef}
      role="img"
      aria-label="Open for freelance work"
      style={{ x, y, scale: s, opacity: show }}
      className="relative z-30 mx-auto flex h-52 w-52 shrink-0 items-center justify-center will-change-transform lg:mx-0 lg:h-64 lg:w-64"
    >
      <svg viewBox="0 0 200 200" className="absolute inset-0 text-accent" aria-hidden>
        <motion.circle
          cx="100"
          cy="100"
          r="96"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          style={{ opacity: ringOpacity }}
        />
      </svg>

      <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full animate-spin-slow text-accent" style={idle} aria-hidden>
        <defs>
          <path id="circ" d="M100,100 m-80,0 a80,80 0 1,1 160,0 a80,80 0 1,1 -160,0" />
        </defs>
        <text className="fill-current font-mono" fontSize="11">
          <textPath href="#circ" textLength="496" lengthAdjust="spacing">
            OPEN FOR FREELANCE WORK • OPEN FOR FREELANCE WORK •
          </textPath>
        </text>
      </svg>

      <div
        style={idle}
        className="flex h-28 w-28 animate-floaty items-center justify-center rounded-full border border-line bg-surface font-display text-4xl font-semibold text-fg lg:h-32 lg:w-32 lg:text-5xl"
      >
        JS<span className="text-hot">.</span>
      </div>

      {/* A soft ripple when it settles into place */}
      {landed && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-2 rounded-full border border-accent"
          initial={{ scale: 0.9, opacity: 0.55 }}
          animate={{ scale: 1.3, opacity: 0 }}
          transition={{ duration: 1.4, ease: EASE_OUT }}
        />
      )}
    </motion.div>
  );
}
