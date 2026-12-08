import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { EASE_IO, EASE_OUT } from "../utils/intro";

const MIN_MS = 2200;

/** Resolves once the fonts and the page's own assets are ready. */
function useAssetsReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    const load =
      document.readyState === "complete"
        ? Promise.resolve()
        : new Promise<void>((res) => window.addEventListener("load", () => res(), { once: true }));
    // Never hold the visitor hostage to a slow asset
    const timeout = new Promise<void>((res) => window.setTimeout(res, 6000));
    Promise.race([Promise.all([fonts, load]), timeout]).then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);
  return ready;
}

/**
 * Loader: a minimal opening screen. A small card turns over while a counter
 * climbs to 100, then the screen dissolves, leaving a clear stage for the
 * hero's opening sequence. The counter and bar run on motion values, so they
 * glide instead of re-rendering React every frame.
 */
export default function Loader({ onLeave, onDone }: { onLeave: () => void; onDone: () => void }) {
  const ready = useAssetsReady();
  const [minElapsed, setMinElapsed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const onLeaveRef = useRef(onLeave);
  onLeaveRef.current = onLeave;

  const progress = useMotionValue(0);
  const label = useTransform(progress, (v) => String(Math.round(v)).padStart(2, "0"));
  const bar = useTransform(progress, [0, 100], [0, 1]);

  // Climb steadily towards 90 and wait there for the real assets
  useEffect(() => {
    const climb = animate(progress, 90, { duration: 2, ease: EASE_OUT });
    const timer = window.setTimeout(() => setMinElapsed(true), MIN_MS);
    return () => {
      climb.stop();
      window.clearTimeout(timer);
    };
  }, [progress]);

  // Then finish the last stretch and lift the curtain
  useEffect(() => {
    if (!ready || !minElapsed) return;
    let timer = 0;
    const finish = animate(progress, 100, {
      duration: 0.7,
      ease: EASE_IO,
      onComplete: () => {
        timer = window.setTimeout(() => {
          setLeaving(true);
          onLeaveRef.current();
        }, 180);
      },
    });
    return () => {
      finish.stop();
      window.clearTimeout(timer);
    };
  }, [ready, minElapsed, progress]);

  return (
    <motion.div
      className={`fixed inset-0 z-[200] bg-bg ${leaving ? "pointer-events-none" : ""}`}
      initial={{ opacity: 1 }}
      animate={{ opacity: leaving ? 0 : 1 }}
      transition={{ duration: 0.7, delay: leaving ? 0.3 : 0, ease: "easeInOut" }}
      onAnimationComplete={() => leaving && onDone()}
      role="status"
      aria-label="Loading"
    >
      <motion.div
        className="flex h-full flex-col justify-between px-6 py-6 sm:px-10"
        initial={{ opacity: 0, y: 14 }}
        animate={leaving ? { opacity: 0, y: -22, scale: 0.985 } : { opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: leaving ? 0.6 : 0.8, ease: EASE_OUT }}
      >
        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-widest2 text-muted">
          <span>Joseph Shibu</span>
          <span>Portfolio · {new Date().getFullYear()}</span>
        </div>

        <div className="flex flex-col items-center gap-6">
          <div className="[perspective:600px]">
            <motion.div
              className="relative h-[3.6rem] w-[2.6rem]"
              style={{ transformStyle: "preserve-3d" }}
              animate={{ rotateY: 360 }}
              transition={{ duration: 2.6, ease: "easeInOut", repeat: Infinity, repeatDelay: 0.15 }}
            >
              <span className="absolute inset-0 flex items-center justify-center rounded-md border border-accent bg-surface font-display text-xl text-accent [backface-visibility:hidden]">
                ♠
              </span>
              <span className="card-back absolute inset-0 rounded-md border border-accent [backface-visibility:hidden] [transform:rotateY(180deg)]" />
            </motion.div>
          </div>
          <p className="font-mono text-[11px] uppercase tracking-widest2 text-muted">Shuffling the deck</p>
        </div>

        <div>
          <div className="flex items-end justify-between">
            <motion.span className="font-display text-7xl leading-none tabular-nums text-fg sm:text-9xl">
              {label}
            </motion.span>
            <span className="pb-2 font-mono text-xs text-accent sm:pb-4">%</span>
          </div>
          <div className="mt-5 h-px w-full bg-line">
            <motion.div className="h-full origin-left bg-accent" style={{ scaleX: bar }} />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
