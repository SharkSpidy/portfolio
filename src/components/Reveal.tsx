import type { ReactNode } from "react";
import { motion, type TargetAndTransition, type Transition } from "framer-motion";

/** Each variant is a different way of arriving, so sections don't all move the same way. */
export type RevealVariant = "rise" | "left" | "right" | "scale" | "flip" | "wipe" | "swing";

const FROM: Record<RevealVariant, TargetAndTransition> = {
  rise: { opacity: 0, y: 32 },
  left: { opacity: 0, x: -56 },
  right: { opacity: 0, x: 56 },
  scale: { opacity: 0, scale: 0.86, y: 18 },
  flip: { opacity: 0, rotateX: -68, y: 26, transformPerspective: 900 },
  wipe: { opacity: 0, clipPath: "inset(0 100% 0 0)", x: -18 },
  swing: { opacity: 0, rotate: -9, y: -30 },
};

const TO: Record<RevealVariant, TargetAndTransition> = {
  rise: { opacity: 1, y: 0 },
  left: { opacity: 1, x: 0 },
  right: { opacity: 1, x: 0 },
  scale: { opacity: 1, scale: 1, y: 0 },
  flip: { opacity: 1, rotateX: 0, y: 0, transformPerspective: 900 },
  wipe: { opacity: 1, clipPath: "inset(0 0% 0 0)", x: 0 },
  swing: { opacity: 1, rotate: 0, y: 0 },
};

const ORIGIN: Partial<Record<RevealVariant, string>> = {
  flip: "50% 0%", // hinges from the top edge
  swing: "50% 0%", // hangs from the top edge
};

interface RevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  variant?: RevealVariant;
}

/** Brings content in once as it scrolls into view, in the style of `variant`. */
export default function Reveal({ children, delay = 0, className, variant = "rise" }: RevealProps) {
  const transition: Transition =
    variant === "swing"
      ? { type: "spring", stiffness: 70, damping: 9, delay }
      : { duration: variant === "wipe" ? 1.1 : 1, delay, ease: [0.22, 1, 0.36, 1] };
  const variants = { hidden: FROM[variant], visible: TO[variant] };

  return (
    <motion.div
      className={className}
      style={ORIGIN[variant] ? { transformOrigin: ORIGIN[variant] } : undefined}
      variants={variants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-80px" }}
      transition={transition}
    >
      {children}
    </motion.div>
  );
}
