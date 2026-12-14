import { useEffect, useRef } from "react";
import { animate, useInView } from "framer-motion";
import { prefersReducedMotion } from "../utils/intro";

/** Counts numbers up when scrolled into view. "30-40" counts both ends. Non-numeric text is left alone. */
export default function CountUp({ value, delay = 0, when = true }: { value: string; delay?: number; when?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView || !when || prefersReducedMotion()) return;
    const parts = value.split("-");
    if (parts.some((p) => !/^\d+$/.test(p))) return;
    const targets = parts.map(Number);
    const run = animate(0, 1, {
      duration: 1.6,
      delay,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (t) => {
        el.textContent = targets.map((n) => Math.round(n * t)).join("-");
      },
    });
    return () => run.stop();
  }, [inView, when, value, delay]);

  // Starts at zero for numbers so the first frame doesn't flash the final value
  const initial = value.split("-").every((p) => /^\d+$/.test(p)) && !prefersReducedMotion()
    ? value.split("-").map(() => "0").join("-")
    : value;
  return <span ref={ref}>{initial}</span>;
}
