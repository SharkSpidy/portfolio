import { useEffect, useMemo, useRef, useState } from "react";
import { animate, motion, motionValue, useTransform, type MotionValue } from "framer-motion";
import { prefersReducedMotion } from "../utils/intro";

/** One line of the name, plus how it is styled. */
export interface NameLine {
  text: string;
  className?: string;
}

const WRIST = 28; // distance from the wrist joint down to the gripping point
const REACH_BELOW = 0.2; // where on a letter's box the claw grips it (fraction of its height)
const DROP = [0.55, 0, 0.2, 1] as const; // hard start, firm brake: servo-like but not jerky
const SWING = [0.5, 0, 0.2, 1] as const;

interface ArmState {
  handX: MotionValue<number>;
  handY: MotionValue<number>;
  grip: MotionValue<number>; // 1 = open, 0 = closed
  shoulder: { x: number; y: number };
  upper: number;
  fore: number;
  bend: 1 | -1; // which way the elbow folds
}

function makeArm(): ArmState {
  return {
    handX: motionValue(0),
    handY: motionValue(-400),
    grip: motionValue(1),
    shoulder: { x: 0, y: 0 },
    upper: 300,
    fore: 300,
    bend: 1,
  };
}

/** Inverse kinematics for a two-link arm: where the elbow must be for the hand to reach (x, y). */
function elbow(arm: ArmState, x: number, y: number) {
  const { upper, fore, shoulder } = arm;
  const dx = x - shoulder.x;
  const dy = y - shoulder.y;
  const len = Math.hypot(dx, dy) || 0.01;
  const d = Math.min(len, upper + fore - 0.01);
  const a = (upper * upper - fore * fore + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(upper * upper - a * a, 0));
  const ux = dx / len;
  const uy = dy / len;
  return { ex: shoulder.x + ux * a + arm.bend * uy * h, ey: shoulder.y + uy * a - arm.bend * ux * h };
}

/** Fisher-Yates shuffle. */
function shuffled<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * RobotName: the name is assembled by several robot arms working at once,
 * each grabbing a random letter, lowering it into its slot and going back for
 * the next, until the name is complete. Each arm is a real two-link arm solved
 * with inverse kinematics, reaching in from above the screen.
 *
 * Letters are ordinary text in the layout (hidden until delivered), so nothing
 * shifts, and screen readers get the full name from the aria-label.
 */
export default function RobotName({
  lines,
  start,
  className,
}: {
  lines: NameLine[];
  /** Seconds from mount until the arms start working. */
  start: number;
  className?: string;
}) {
  const reduced = useRef(prefersReducedMotion()).current;
  const rootRef = useRef<HTMLHeadingElement>(null);
  const letterEls = useRef<(HTMLSpanElement | null)[]>([]);
  const [armsOn, setArmsOn] = useState(false); // arms are only drawn while they work

  const letters = lines.flatMap((l) => [...l.text]);

  // One set of motion values per letter: its offset from its slot, and its opacity
  const vals = useMemo(
    () => letters.map(() => ({ x: motionValue(0), y: motionValue(0), o: motionValue(reduced ? 1 : 0) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const arms = useMemo(() => Array.from({ length: 4 }, makeArm), []);

  useEffect(() => {
    if (reduced) return;
    let cancelled = false;
    vals.forEach((v) => v.o.set(0)); // hidden until an arm delivers each letter
    const timer = window.setTimeout(() => void run(), start * 1000);

    async function run() {
      const root = rootRef.current;
      if (!root) return;
      try {
        await document.fonts?.ready;
        const box = root.getBoundingClientRect();
        const vw = document.documentElement.clientWidth;
        const crew = arms.slice(0, vw < 640 ? 3 : 4);

        // Where an arm's wrist sits when its letter is in place (relative to the heading)
        const spots = letters.map((_, i) => {
          const r = letterEls.current[i]!.getBoundingClientRect();
          return { x: r.left + r.width / 2 - box.left, y: r.top + r.height * REACH_BELOW - box.top - WRIST };
        });
        const above = -120 - box.top; // a height above the top edge of the screen

        // The arms hang from above the screen, spread across the width of the name
        const minX = Math.min(...spots.map((s) => s.x)) - 70;
        const maxX = Math.max(...spots.map((s) => s.x)) + 70;
        crew.forEach((arm, k) => {
          const frac = crew.length === 1 ? 0.5 : k / (crew.length - 1);
          arm.shoulder.x = minX + frac * (maxX - minX);
          arm.shoulder.y = -260 - box.top;
          arm.bend = frac < 0.5 ? -1 : 1; // the outer arms fold outwards, away from the name
          const reach = Math.max(...spots.map((s) => Math.hypot(s.x - arm.shoulder.x, s.y - arm.shoulder.y)));
          arm.upper = arm.fore = reach * 0.6; // long enough for every slot, with a gentle bend
          arm.handX.set(arm.shoulder.x);
          arm.handY.set(above);
          arm.grip.set(1);
        });
        setArmsOn(true);

        // All the arms pull letters from one shared, shuffled queue
        const queue = shuffled(letters.map((_, i) => i));

        const work = async (arm: ArmState, k: number) => {
          await new Promise((r) => setTimeout(r, k * 70)); // staggered, so they don't move in lockstep
          while (queue.length && !cancelled) {
            const i = queue.shift()!;
            const v = vals[i];
            const spot = spots[i];

            // Lift out of sight and swing across to the letter's column (one smooth move)
            await Promise.all([
              animate(arm.handX, spot.x, { duration: 0.17, ease: SWING }),
              animate(arm.handY, above, { duration: 0.17, ease: SWING }),
            ]);
            // Grab it
            v.x.set(0);
            v.y.set(above - spot.y);
            v.o.set(1);
            await animate(arm.grip, 0, { duration: 0.04 });
            // Carry it down into place: one firm drop that brakes just above the slot
            const follow = arm.handY.on("change", (y) => v.y.set(y - spot.y));
            await animate(arm.handY, spot.y - 4, { duration: 0.22, ease: DROP });
            follow();
            // Let go. The arm is already free to leave; the letter settles on its own
            animate(arm.grip, 1, { duration: 0.05 });
            animate(v.y, [-4, 0, -1.2, 0], { duration: 0.16, ease: "easeOut" });
          }
          // Nothing left to fetch: withdraw out of sight
          await animate(arm.handY, above - 260, { duration: 0.3, ease: SWING });
        };

        await Promise.all(crew.map((arm, k) => work(arm, k)));
      } finally {
        if (!cancelled) {
          vals.forEach((v) => {
            v.x.set(0);
            v.y.set(0);
            v.o.set(1);
          });
          setArmsOn(false);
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

      {/* The arms. Zero-sized with visible overflow, so their coordinates are the heading's own */}
      {armsOn && (
        <svg aria-hidden className="pointer-events-none absolute left-0 top-0 z-40 overflow-visible" width="1" height="1">
          {arms.map((arm, k) => (
            <ArmSvg key={k} arm={arm} />
          ))}
        </svg>
      )}
    </h1>
  );
}

/** One arm: upper arm, forearm, elbow joint, wrist, claw and a status light. */
function ArmSvg({ arm }: { arm: ArmState }) {
  const { handX, handY, grip, shoulder } = arm;
  const upperPath = useTransform([handX, handY], ([x, y]: number[]) => {
    const { ex, ey } = elbow(arm, x, y);
    return `M${shoulder.x},${shoulder.y} L${ex},${ey}`;
  });
  const forePath = useTransform([handX, handY], ([x, y]: number[]) => {
    const { ex, ey } = elbow(arm, x, y);
    return `M${ex},${ey} L${x},${y}`;
  });
  const elbowX = useTransform([handX, handY], ([x, y]: number[]) => elbow(arm, x, y).ex);
  const elbowY = useTransform([handX, handY], ([x, y]: number[]) => elbow(arm, x, y).ey);
  const clawL = useTransform(grip, (g) => `M${-3 - g * 9},${WRIST - 2} L${-3 - g * 9},${WRIST + 8} L0,${WRIST + 8}`);
  const clawR = useTransform(grip, (g) => `M${3 + g * 9},${WRIST - 2} L${3 + g * 9},${WRIST + 8} L0,${WRIST + 8}`);

  return (
    <g>
      {/* a dark outline, then the lighter metal on top */}
      <motion.path d={upperPath} fill="none" strokeLinecap="round" strokeWidth={17} style={{ stroke: "rgb(var(--bg))" }} />
      <motion.path d={upperPath} fill="none" strokeLinecap="round" strokeWidth={12} style={{ stroke: "rgb(var(--line))" }} />
      <motion.path d={forePath} fill="none" strokeLinecap="round" strokeWidth={13} style={{ stroke: "rgb(var(--bg))" }} />
      <motion.path d={forePath} fill="none" strokeLinecap="round" strokeWidth={8} style={{ stroke: "rgb(var(--line))" }} />
      <motion.circle cx={elbowX} cy={elbowY} r={9} style={{ fill: "rgb(var(--surface))", stroke: "rgb(var(--accent))", strokeWidth: 2 }} />
      <motion.g style={{ x: handX, y: handY }}>
        <rect x={-7} y={-3} width={14} height={WRIST - 2} rx={3} style={{ fill: "rgb(var(--surface))", stroke: "rgb(var(--accent))", strokeWidth: 1.5 }} />
        <circle cx={0} cy={WRIST / 2 - 4} r={2} className="animate-blink" style={{ fill: "rgb(var(--hot))" }} />
        <motion.path d={clawL} fill="none" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "rgb(var(--accent))" }} />
        <motion.path d={clawR} fill="none" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "rgb(var(--accent))" }} />
      </motion.g>
    </g>
  );
}
