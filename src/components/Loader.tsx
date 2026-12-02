import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

const MIN_MS = 1900;
const EASE = [0.76, 0, 0.24, 1] as const;

/** Resolves once the fonts and the page's own assets are ready. */
function useAssetsReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    const load = document.readyState === "complete"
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
 * climbs to 100, then the whole screen lifts away to reveal the site.
 */
export default function Loader({ onLeave, onDone }: { onLeave: () => void; onDone: () => void }) {
  const ready = useAssetsReady();
  const [count, setCount] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const readyRef = useRef(false);
  readyRef.current = ready;

  // Keep the page still while loading
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    let timer = 0;
    const tick = (now: number) => {
      const t = Math.min((now - start) / MIN_MS, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      // Hover near the end until the real assets are in
      const cap = readyRef.current ? 100 : 94;
      const value = Math.min(Math.round(eased * 100), cap);
      setCount(value);
      if (value >= 100) {
        timer = window.setTimeout(() => {
          setLeaving(true);
          onLeave();
        }, 250);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <motion.div
      className="fixed inset-0 z-[200] flex flex-col justify-between bg-bg px-6 py-6 sm:px-10"
      initial={{ y: 0 }}
      animate={{ y: leaving ? "-100%" : 0 }}
      transition={{ duration: 0.9, ease: EASE }}
      onAnimationComplete={() => leaving && onDone()}
      role="status"
      aria-label="Loading"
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
            transition={{ duration: 2.4, ease: EASE, repeat: Infinity, repeatDelay: 0.2 }}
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
          <span className="font-display text-7xl leading-none tabular-nums text-fg sm:text-9xl">
            {String(count).padStart(2, "0")}
          </span>
          <span className="pb-2 font-mono text-xs text-accent sm:pb-4">%</span>
        </div>
        <div className="mt-5 h-px w-full bg-line">
          <div className="h-full origin-left bg-accent" style={{ transform: `scaleX(${count / 100})` }} />
        </div>
      </div>
    </motion.div>
  );
}
