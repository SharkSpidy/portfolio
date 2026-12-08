import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { EASE_OUT, introBase, prefersReducedMotion } from "../utils/intro";

const STRING = 80; // px of string above the item's top edge

/**
 * Hang: lowers its child on a string. The string is pinned above the screen and
 * swings like a pendulum from a slant, the child is let down along it, then it
 * settles, locks into place, and the string draws up and disappears.
 *
 * Two layers keep the physics honest: the outer layer swings about a fixed
 * anchor point above the item, the inner layer is lowered along the string.
 */
export default function Hang({
  index,
  children,
  className = "",
}: {
  index: number;
  children: ReactNode;
  className?: string;
}) {
  if (prefersReducedMotion()) return <div className={className}>{children}</div>;

  const delay = introBase() + 0.15 + index * 0.12;
  const slant = index % 2 === 0 ? 17 : -17; // alternate sides so they don't swing in unison

  return (
    <motion.div
      className={`relative ${className}`}
      style={{ transformOrigin: `50% -${STRING}px` }}
      initial={{ rotate: slant }}
      animate={{ rotate: 0 }}
      transition={{ type: "spring", stiffness: 42, damping: 5.2, mass: 1, delay: delay + 0.1 }}
    >
      <motion.div
        className="relative"
        initial={{ y: -(STRING + 70) }}
        animate={{ y: 0 }}
        transition={{ duration: 1.05, delay, ease: EASE_OUT }}
      >
        {/* The string, with a small knot where it meets the item */}
        <motion.span
          aria-hidden
          className="pointer-events-none absolute bottom-full left-[calc(50%-0.5px)] flex w-px origin-bottom flex-col items-center bg-gradient-to-b from-transparent to-fg/45"
          style={{ height: STRING + 140 }}
          initial={{ scaleY: 1, opacity: 1 }}
          animate={{ scaleY: 0, opacity: 0 }}
          transition={{ delay: delay + 1.7, duration: 0.7, ease: EASE_OUT }}
        >
          <span className="absolute bottom-0 h-1.5 w-1.5 translate-y-1/2 rounded-full bg-accent" />
        </motion.span>
        {children}
      </motion.div>
    </motion.div>
  );
}
