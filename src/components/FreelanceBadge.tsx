import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue } from "framer-motion";
import { EASE_IO, EASE_OUT, INTRO, prefersReducedMotion } from "../utils/intro";

/**
 * The "Open for freelance work" badge, with its own opening sequence:
 *   1. it starts in the exact middle of the screen, a little larger than life
 *   2. the ring draws itself, the lettering turns in, the JS disc pops
 *   3. it glides to its place in the hero, shrinking as it goes
 *   4. a soft ripple marks the landing
 *
 * Centring: the outer box is the badge's real slot in the layout and is never
 * transformed, so its position can always be measured truthfully. The badge
 * inside is offset from that slot to the centre of the *visible* screen
 * (clientWidth/Height, which exclude the scrollbar), and the offset is
 * re-measured at the moment of take-off, so layout changes can't leave it off-centre.
 */
export default function FreelanceBadge({ onLanded }: { onLanded: () => void }) {
  const reduced = useRef(prefersReducedMotion()).current;
  const slotRef = useRef<HTMLDivElement>(null);
  const onLandedRef = useRef(onLanded);
  onLandedRef.current = onLanded;

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const s = useMotionValue(1);
  const show = useMotionValue(reduced ? 1 : 0);
  const ring = useMotionValue(reduced ? 1 : 0);
  const ringOpacity = useMotionValue(reduced ? 0.35 : 1);
  const disc = useMotionValue(reduced ? 1 : 0);
  const textOpacity = useMotionValue(reduced ? 1 : 0);
  const textRotate = useMotionValue(reduced ? 0 : -70);
  const [landed, setLanded] = useState(false);
  const flying = useRef(false);

  /** Offset from the badge's slot to the centre of the visible screen. */
  const measure = () => {
    const slot = slotRef.current;
    if (!slot) return { dx: 0, dy: 0 };
    const r = slot.getBoundingClientRect();
    return {
      dx: document.documentElement.clientWidth / 2 - (r.left + r.width / 2),
      dy: document.documentElement.clientHeight / 2 - (r.top + r.height / 2),
    };
  };

  useLayoutEffect(() => {
    if (reduced) {
      onLandedRef.current();
      return;
    }

    const centre = () => {
      if (flying.current) return;
      const { dx, dy } = measure();
      x.set(dx);
      y.set(dy);
    };
    centre();
    s.set(INTRO.startScale);
    show.set(1);
    setLanded(false);

    // Stay centred if the window is resized or the layout settles before take-off
    window.addEventListener("resize", centre);
    const ro = new ResizeObserver(centre);
    if (slotRef.current) ro.observe(slotRef.current);
    document.fonts?.ready.then(centre);

    const moveAt = INTRO.lead + INTRO.draw + INTRO.hold;
    const runs = [
      animate(ring, 1, { duration: INTRO.draw, delay: INTRO.lead, ease: EASE_IO }),
      animate(disc, 1, { type: "spring", stiffness: 150, damping: 15, delay: INTRO.lead + 0.45 }),
      animate(textOpacity, 1, { duration: 0.9, delay: INTRO.lead + 0.7, ease: "easeOut" }),
      animate(textRotate, 0, { duration: 1.6, delay: INTRO.lead + 0.7, ease: EASE_OUT }),
    ];

    // Take off: re-measure right now, then glide the offset to zero
    const timer = window.setTimeout(() => {
      const { dx, dy } = measure();
      x.set(dx);
      y.set(dy);
      flying.current = true;
      const fly = { duration: INTRO.move, ease: EASE_IO };
      runs.push(
        animate(x, 0, fly),
        animate(y, 0, fly),
        animate(s, 1, {
          ...fly,
          onComplete: () => {
            setLanded(true);
            onLandedRef.current();
          },
        }),
        animate(ringOpacity, 0.35, { duration: 0.9, delay: INTRO.move * 0.6, ease: "easeOut" })
      );
    }, moveAt * 1000);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", centre);
      ro.disconnect();
      runs.forEach((r) => r.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Safety net: never leave the page waiting if the animation was interrupted
  useEffect(() => {
    if (reduced) return;
    const id = window.setTimeout(
      () => onLandedRef.current(),
      (INTRO.lead + INTRO.draw + INTRO.hold + INTRO.move + 1) * 1000
    );
    return () => window.clearTimeout(id);
  }, [reduced]);

  return (
    <div
      ref={slotRef}
      role="img"
      aria-label="Open for freelance work"
      className="relative z-30 order-1 mx-auto h-44 w-44 shrink-0 sm:h-52 sm:w-52 lg:order-2 lg:mx-0 lg:h-64 lg:w-64"
    >
      <motion.div
        style={{ x, y, scale: s, opacity: show }}
        className="absolute inset-0 flex items-center justify-center will-change-transform"
      >
        {/* The ring that draws itself, starting from the top */}
        <svg viewBox="0 0 200 200" className="absolute inset-0 text-accent" aria-hidden>
          <g transform="rotate(-90 100 100)">
            <motion.circle
              cx="100"
              cy="100"
              r="96"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinecap="round"
              style={{ pathLength: ring, opacity: ringOpacity }}
            />
          </g>
        </svg>

        {/* The lettering turns into place, then keeps slowly spinning */}
        <motion.div className="absolute inset-0" style={{ rotate: textRotate, opacity: textOpacity }} aria-hidden>
          <svg viewBox="0 0 200 200" className="h-full w-full animate-spin-slow text-accent">
            <defs>
              <path id="circ" d="M100,100 m-80,0 a80,80 0 1,1 160,0 a80,80 0 1,1 -160,0" />
            </defs>
            <text className="fill-current font-mono" fontSize="11">
              <textPath href="#circ" textLength="496" lengthAdjust="spacing">
                OPEN FOR FREELANCE WORK • OPEN FOR FREELANCE WORK •
              </textPath>
            </text>
          </svg>
        </motion.div>

        <motion.div style={{ scale: disc }}>
          <div className="flex h-24 w-24 animate-floaty items-center justify-center rounded-full border border-line bg-surface font-display text-3xl font-semibold text-fg sm:h-28 sm:w-28 sm:text-4xl lg:h-32 lg:w-32 lg:text-5xl">
            JS<span className="text-hot">.</span>
          </div>
        </motion.div>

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
    </div>
  );
}
