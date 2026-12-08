import type { ReactNode } from "react";
import { motion } from "framer-motion";

/** The small "01 / About" label: a rule draws itself, then the text slides in. */
export default function SectionLabel({ children, as = "h2" }: { children: ReactNode; as?: "h2" | "p" }) {
  const common = {
    className: "section-label",
    initial: { opacity: 0, x: -12 },
    whileInView: { opacity: 1, x: 0 },
    viewport: { once: true, margin: "-80px" },
    transition: { duration: 0.8, delay: 0.25, ease: [0.22, 1, 0.36, 1] as const },
  };
  return (
    <span className="inline-flex items-center gap-3">
      <motion.span
        aria-hidden
        className="h-px w-10 origin-left bg-accent"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      />
      {as === "p" ? <motion.p {...common}>{children}</motion.p> : <motion.h2 {...common}>{children}</motion.h2>}
    </span>
  );
}
