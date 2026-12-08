import { useEffect, useMemo, useRef, useState } from "react";
import { animate, motion, useMotionValue, useMotionValueEvent, useTransform } from "framer-motion";
import { badgeSize, EASE_IO, EASE_OUT, prefersReducedMotion } from "../utils/intro";
import { createBadgeArt } from "../utils/badgeArt";
import { pixelReveal, type PixelLevel } from "../utils/pixelReveal";

const MIN_MS = 2200;

/** Mosaic refinement: big pixels first, then finer and finer. */
const LEVELS: PixelLevel[] = [
  { cell: 32, ms: 520 },
  { cell: 16, ms: 520 },
  { cell: 8, ms: 600 },
  { cell: 4, ms: 600 },
  { cell: 2, ms: 520 },
];

/* ---- The code that "builds" the badge. It is typed out as the loader climbs. ---- */

type Tok = [kind: "c" | "k" | "s" | "f" | "v" | "p" | "n", text: string];

const sizeNote = (size: number): Tok[][] => [
  [["c", "// badge.js"]],
  [["k", "import"], ["p", " { "], ["f", "Canvas"], ["p", " } "], ["k", "from"], ["s", ' "@js/render"'], ["p", ";"]],
  [],
  [["k", "const"], ["v", " badge"], ["p", " = "], ["k", "new "], ["f", "Canvas"], ["p", "({ "], ["v", "size"], ["p", ": "], ["n", String(size)], ["p", " });"]],
  [],
  [["v", "badge"], ["p", "."], ["f", "ring"], ["p", "({ "], ["v", "r"], ["p", ": "], ["n", "96"], ["p", " });"]],
  [["v", "badge"], ["p", "."], ["f", "text"], ["p", "("], ["s", '"OPEN FOR FREELANCE WORK"'], ["p", ");"]],
  [["v", "badge"], ["p", "."], ["f", "disc"], ["p", "({ "], ["v", "label"], ["p", ": "], ["s", '"JS."'], ["p", " });"]],
  [["v", "badge"], ["p", "."], ["f", "spin"], ["p", "("], ["s", '"slow"'], ["p", ");"]],
  [],
  [["k", "await "], ["v", "badge"], ["p", "."], ["f", "render"], ["p", "({ "], ["v", "mode"], ["p", ": "], ["s", '"pixel"'], ["p", " });"]],
];

const TOKEN_CLASS: Record<Tok[0], string> = {
  c: "italic text-muted/70",
  k: "text-hot",
  s: "text-accent",
  f: "text-fg",
  v: "text-fg",
  p: "text-muted",
  n: "text-hot",
};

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

type Phase = "typing" | "rendering" | "leaving";

/**
 * Loader. While assets load, the code that builds the freelance badge types
 * itself out, line by line, tied to the progress counter. At 100 the code
 * clears and the badge is rendered pixel by pixel in the middle of the
 * screen. The finished badge then hands over to the hero, which is already
 * waiting underneath, and flies to its place.
 */
export default function Loader({ onLeave, onDone }: { onLeave: () => void; onDone: () => void }) {
  const ready = useAssetsReady();
  const reduced = useRef(prefersReducedMotion()).current;
  const size = useMemo(() => badgeSize(), []);
  const lines = useMemo(() => sizeNote(Math.round(size)), [size]);
  const total = useMemo(() => lines.reduce((sum, l) => sum + l.reduce((s, t) => s + t[1].length, 0) + 1, 0) - 1, [lines]);

  const [minElapsed, setMinElapsed] = useState(false);
  const [phase, setPhase] = useState<Phase>("typing");
  const [chars, setChars] = useState(0);
  const [cell, setCell] = useState<number | null>(null);
  const [canvasGone, setCanvasGone] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onLeaveRef = useRef(onLeave);
  onLeaveRef.current = onLeave;
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const progress = useMotionValue(0);
  const label = useTransform(progress, (v) => String(Math.round(v)).padStart(2, "0"));
  const bar = useTransform(progress, [0, 100], [0, 1]);
  // The code is revealed in step with the counter, so 100% means the last character
  useMotionValueEvent(progress, "change", (v) => setChars(Math.floor((v / 100) * total)));

  // Climb steadily towards 90 and wait there for the real assets
  useEffect(() => {
    const climb = animate(progress, 90, { duration: 2, ease: EASE_OUT });
    const timer = window.setTimeout(() => setMinElapsed(true), MIN_MS);
    return () => {
      climb.stop();
      window.clearTimeout(timer);
    };
  }, [progress]);

  // Then finish the last stretch; the finished code rests for a beat before rendering starts
  useEffect(() => {
    if (!ready || !minElapsed) return;
    let timer = 0;
    const finish = animate(progress, 100, {
      duration: 0.7,
      ease: EASE_IO,
      onComplete: () => {
        timer = window.setTimeout(() => setPhase("rendering"), 550);
      },
    });
    return () => {
      finish.stop();
      window.clearTimeout(timer);
    };
  }, [ready, minElapsed, progress]);

  // Render the badge, pixel by pixel
  useEffect(() => {
    if (phase !== "rendering") return;
    let cancelled = false;
    let run: ReturnType<typeof pixelReveal> | null = null;
    let timer = 0;
    (async () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const art = await createBadgeArt(size, dpr);
      const canvas = canvasRef.current;
      if (cancelled || !canvas) return;
      canvas.width = art.width;
      canvas.height = art.height;
      run = pixelReveal(canvas, art, reduced ? [] : LEVELS, dpr, setCell);
      await run.done;
      if (cancelled) return;
      setCell(null);
      // A short pause on the finished badge, then the curtain lifts
      timer = window.setTimeout(() => {
        setPhase("leaving");
        onLeaveRef.current();
      }, reduced ? 0 : 450);
    })();
    return () => {
      cancelled = true;
      run?.cancel();
      window.clearTimeout(timer);
    };
  }, [phase, size, reduced]);

  // The code, cut off at the number of characters typed so far
  let offset = 0;
  const starts = lines.map((line) => {
    const at = offset;
    offset += line.reduce((sum, t) => sum + t[1].length, 0) + 1; // +1 for the line break
    return at;
  });
  let cursorLine = 0;
  starts.forEach((at, i) => {
    if (chars >= at) cursorLine = i;
  });

  const rows = lines.map((line, i) => {
    let left = Math.max(0, chars - starts[i]);
    const parts: JSX.Element[] = [];
    for (let t = 0; t < line.length && left > 0; t++) {
      const [kind, text] = line[t];
      const shown = text.slice(0, left);
      left -= shown.length;
      parts.push(
        <span key={t} className={TOKEN_CLASS[kind]}>
          {shown}
        </span>
      );
    }
    return (
      <div key={i} className="flex h-[1.7em] items-center whitespace-pre">
        <span className="w-7 shrink-0 select-none pr-3 text-right text-muted/40">{chars >= starts[i] ? i + 1 : ""}</span>
        <span>
          {parts}
          {i === cursorLine && phase === "typing" && (
            <span className="ml-px inline-block h-[1.1em] w-[0.5em] translate-y-[0.15em] bg-accent animate-blink" aria-hidden />
          )}
        </span>
      </div>
    );
  });

  const leaving = phase === "leaving";

  return (
    <>
      <motion.div
        className={`fixed inset-0 z-[200] bg-bg ${leaving ? "pointer-events-none" : ""}`}
        initial={{ opacity: 1 }}
        animate={{ opacity: leaving ? 0 : 1 }}
        transition={{ duration: 0.7, delay: leaving ? 0.15 : 0, ease: "easeInOut" }}
        onAnimationComplete={() => leaving && setCanvasGone(true)}
        role="status"
        aria-label="Loading"
      >
        <motion.div
          className="flex h-full flex-col justify-between px-6 py-6 sm:px-10"
          initial={{ opacity: 0, y: 14 }}
          animate={phase === "typing" ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: -22, scale: 0.985 }}
          transition={{ duration: phase === "typing" ? 0.8 : 0.55, ease: EASE_OUT }}
        >
          <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-widest2 text-muted">
            <span>Joseph Shibu</span>
            <span>Portfolio · {new Date().getFullYear()}</span>
          </div>

          <div className="mx-auto w-full max-w-md">
            <div className="overflow-hidden rounded-lg border border-line bg-surface/70 shadow-[0_24px_60px_-30px_rgb(0_0_0/0.6)]">
              <div className="flex items-center gap-3 border-b border-line px-3 py-2">
                <span className="flex gap-1.5" aria-hidden>
                  <i className="h-2.5 w-2.5 rounded-full bg-line" />
                  <i className="h-2.5 w-2.5 rounded-full bg-line" />
                  <i className="h-2.5 w-2.5 rounded-full bg-line" />
                </span>
                <span className="font-mono text-[11px] text-muted">badge.js</span>
              </div>
              <div className="px-3 py-4 font-mono text-[11px] leading-[1.7] sm:text-[13px]" aria-hidden>
                {rows}
              </div>
            </div>
            <p className="mt-5 text-center font-mono text-[11px] uppercase tracking-widest2 text-muted">
              Compiling the badge
            </p>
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

      {/* The badge is painted here, above the curtain, so it survives the curtain lifting */}
      <motion.div
        aria-hidden
        className="pointer-events-none fixed z-[201]"
        style={{ left: "50%", top: "50%", width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 }}
        animate={{ opacity: canvasGone ? 0 : 1 }}
        transition={{ duration: 0.3 }}
        onAnimationComplete={() => canvasGone && onDoneRef.current()}
      >
        <canvas ref={canvasRef} style={{ width: size, height: size }} />
      </motion.div>

      <motion.p
        aria-hidden
        className="pointer-events-none fixed left-1/2 z-[201] -translate-x-1/2 font-mono text-[11px] uppercase tracking-widest2 text-muted"
        style={{ top: `calc(50% + ${size / 2 + 26}px)` }}
        initial={{ opacity: 0 }}
        animate={{ opacity: phase === "rendering" && cell !== null ? 1 : 0 }}
        transition={{ duration: 0.4 }}
      >
        Rendering · {cell ?? 2}px
      </motion.p>
    </>
  );
}
