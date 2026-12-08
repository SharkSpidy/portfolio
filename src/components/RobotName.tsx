import { useEffect, useMemo, useRef, useState } from "react";
import { animate, motion, motionValue, useMotionValue, useTransform } from "framer-motion";
import { prefersReducedMotion } from "../utils/intro";

/** One line of the name, plus how it is styled. */
export interface NameLine {
  text: string;
  className?: string;
}

const MOVE = [0.45, 0, 0.15, 1] as const; // hard accelerate, hard brake: servo-like
const WRIST = 28; // distance from the wrist joint down to the gripping point
const REACH_BELOW = 0.2; // where on a letter's box the claw grips it (fraction of height)

interface Spot {
  /** Where the wrist sits when the letter is in place. */
  x: number;
  y: number;
}

/**
 * RobotName: the name is assembled letter by letter by a robot arm that
 * reaches in from off-screen. Per letter the arm lifts out of view, grabs the
 * next letter, lowers it straight into its slot with a stop-and-settle, lets
 * go, and goes back for another. The arm is a real two-link arm solved with
 * inverse kinematics, so its elbow folds the way an arm should.
 *
 * Letters are ordinary text in the layout (hidden until placed), so nothing
 * shifts, and screen readers get the full name from the aria-label.
 */
export default function RobotName({
  lines,
  start,
  className,
}: {
  lines: NameLine[];
  /** Seconds from mount until the arm starts working. */
  start: number;
  className?: string;
}) {
  const reduced = useRef(prefersReducedMotion()).current;
  const rootRef = useRef<HTMLHeadingElement>(null);
  const letterEls = useRef<(HTMLSpanElement | null)[]>([]);
  const [armOn, setArmOn] = useState(false); // the arm is only drawn while it is working

  // Everything the arm drives lives in motion values, so there are no re-renders while it works
  const handX = useMotionValue(0);
  const handY = useMotionValue(-400);
  const grip = useMotionValue(1); // 1 = open, 0 = closed
  const shoulder = useRef({ x: 0, y: 0 }).current;
  const links = useRef({ upper: 300, fore: 300 }).current;
  const letters = lines.flatMap((l) => [...l.text]);

  // One set of motion values per letter: its offset from its slot, and its opacity
  const vals = useMemo(
    () => letters.map(() => ({ x: motionValue(0), y: motionValue(0), o: motionValue(reduced ? 1 : 0) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  /* Inverse kinematics: the elbow bends up and to the right, away from the work */
  const solve = (x: number, y: number) => {
    const { upper, fore } = links;
    const dx = x - shoulder.x;
    const dy = y - shoulder.y;
    const d = Math.min(Math.hypot(dx, dy) || 0.01, upper + fore - 0.01);
    const a = (upper * upper - fore * fore + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(upper * upper - a * a, 0));
    const len = Math.hypot(dx, dy) || 0.01;
    const ux = dx / len;
    const uy = dy / len;
    return { ex: shoulder.x + ux * a + uy * h, ey: shoulder.y + uy * a - ux * h };
  };

  const upperPath = useTransform([handX, handY], ([x, y]: number[]) => {
    const { ex, ey } = solve(x, y);
    return `M${shoulder.x},${shoulder.y} L${ex},${ey}`;
  });
  const forePath = useTransform([handX, handY], ([x, y]: number[]) => {
    const { ex, ey } = solve(x, y);
    return `M${ex},${ey} L${x},${y}`;
  });
  const elbowX = useTransform([handX, handY], ([x, y]: number[]) => solve(x, y).ex);
  const elbowY = useTransform([handX, handY], ([x, y]: number[]) => solve(x, y).ey);
  const clawL = useTransform(grip, (g) => `M${-3 - g * 9},${WRIST - 2} L${-3 - g * 9},${WRIST + 8} L0,${WRIST + 8}`);
  const clawR = useTransform(grip, (g) => `M${3 + g * 9},${WRIST - 2} L${3 + g * 9},${WRIST + 8} L0,${WRIST + 8}`);

  useEffect(() => {
    if (reduced) return;
    let cancelled = false;
    vals.forEach((v) => v.o.set(0)); // hidden until the arm delivers each letter
    const timer = window.setTimeout(() => void run(), start * 1000);

    const move = (to: { x?: number; y?: number }, dur: number) =>
      Promise.all([
        to.x !== undefined ? animate(handX, to.x, { duration: dur, ease: MOVE }) : Promise.resolve(),
        to.y !== undefined ? animate(handY, to.y, { duration: dur, ease: MOVE }) : Promise.resolve(),
      ]);

    async function run() {
      const root = rootRef.current;
      if (!root) return;
      try {
        await document.fonts?.ready;
        const box = root.getBoundingClientRect();

        // Where each letter's wrist sits when the letter is in place (relative to the heading)
        const spots: Spot[] = letters.map((_, i) => {
          const r = letterEls.current[i]!.getBoundingClientRect();
          return { x: r.left + r.width / 2 - box.left, y: r.top + r.height * REACH_BELOW - box.top - WRIST };
        });

        // The arm hangs from above the top-left corner of the screen, out of sight
        shoulder.x = -40 - box.left;
        shoulder.y = -70 - box.top;
        const above = -110 - box.top; // a point above the top edge of the screen
        // Long enough to reach every slot, and every pick-up point above the screen
        const far = Math.max(
          ...spots.flatMap((s) => [Math.hypot(s.x - shoulder.x, s.y - shoulder.y), Math.hypot(s.x - shoulder.x, above - shoulder.y)])
        );
        links.upper = links.fore = far * 0.74;

        handX.set(spots[0].x);
        handY.set(above);
        setArmOn(true);
        await new Promise((r) => setTimeout(r, 120));

        for (let i = 0; i < letters.length && !cancelled; i++) {
          const v = vals[i];
          const spot = spots[i];
          const t = 1 - (i / letters.length) * 0.35; // the arm gets quicker as it warms up

          // Lift out of sight and swing across to the next letter's column
          await move({ x: spot.x, y: above }, 0.2 * t);
          // Grab: the claw closes and the letter is in its grip
          v.x.set(0);
          v.y.set(above - spot.y);
          v.o.set(1);
          await animate(grip, 0, { duration: 0.06 });
          const follow = handY.on("change", (y) => v.y.set(y - spot.y));
          // Lower it straight into place: a fast drop, then a slow final approach
          await move({ y: spot.y - 22 }, 0.2 * t);
          await move({ y: spot.y - 5 }, 0.1 * t);
          follow();
          // Let go: the claw opens, the letter drops the last few pixels and settles
          animate(grip, 1, { duration: 0.07 });
          v.y.set(-5);
          await animate(v.y, [-5, 0, -1.5, 0], { duration: 0.2, ease: "easeOut" });
        }

        // Job done: withdraw out of sight
        await move({ y: above - 80 }, 0.35);
      } finally {
        if (!cancelled) {
          vals.forEach((v) => {
            v.x.set(0);
            v.y.set(0);
            v.o.set(1);
          });
          setArmOn(false);
        }
      }
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      vals.forEach((v) => v.o.set(1));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  let n = 0;
  return (
    <h1 ref={rootRef} aria-label={lines.map((l) => l.text).join(" ")} className={`relative ${className ?? ""}`}>
      {lines.map((line, li) => (
        <span key={li} className={`block ${line.className ?? ""}`} aria-hidden>
          {[...line.text].map((ch) => {
            const i = n++;
            return (
              <motion.span
                key={i}
                ref={(el) => {
                  letterEls.current[i] = el;
                }}
                className="inline-block"
                style={{ x: vals[i].x, y: vals[i].y, opacity: vals[i].o }}
              >
                {ch}
              </motion.span>
            );
          })}
        </span>
      ))}

      {/* The arm. Zero-sized with visible overflow, so its coordinates are the heading's own */}
      {armOn && (
        <svg aria-hidden className="pointer-events-none absolute left-0 top-0 z-40 overflow-visible" width="1" height="1">
          {/* upper arm and forearm: a dark outline, then the lighter metal on top */}
          <motion.path d={upperPath} fill="none" strokeLinecap="round" strokeWidth={17} style={{ stroke: "rgb(var(--bg))" }} />
          <motion.path d={upperPath} fill="none" strokeLinecap="round" strokeWidth={12} style={{ stroke: "rgb(var(--line))" }} />
          <motion.path d={forePath} fill="none" strokeLinecap="round" strokeWidth={13} style={{ stroke: "rgb(var(--bg))" }} />
          <motion.path d={forePath} fill="none" strokeLinecap="round" strokeWidth={8} style={{ stroke: "rgb(var(--line))" }} />
          <motion.circle cx={elbowX} cy={elbowY} r={9} style={{ fill: "rgb(var(--surface))", stroke: "rgb(var(--accent))", strokeWidth: 2 }} />
          {/* wrist, claw and the little status light */}
          <motion.g style={{ x: handX, y: handY }}>
            <rect x={-7} y={-3} width={14} height={WRIST - 2} rx={3} style={{ fill: "rgb(var(--surface))", stroke: "rgb(var(--accent))", strokeWidth: 1.5 }} />
            <circle cx={0} cy={WRIST / 2 - 4} r={2} className="animate-blink" style={{ fill: "rgb(var(--hot))" }} />
            <motion.path d={clawL} fill="none" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "rgb(var(--accent))" }} />
            <motion.path d={clawR} fill="none" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "rgb(var(--accent))" }} />
          </motion.g>
        </svg>
      )}
    </h1>
  );
}
