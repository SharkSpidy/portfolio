import { motion } from "framer-motion";

/** Reveals text word by word, each word rising out from behind its own mask. */
export default function WordReveal({
  children,
  className,
  delay = 0,
}: {
  children: string;
  className?: string;
  delay?: number;
}) {
  const words = children.split(" ");
  return (
    <motion.span
      className={className}
      aria-label={children}
      initial="hide"
      whileInView="show"
      viewport={{ once: true, margin: "-80px" }}
      variants={{ hide: {}, show: { transition: { staggerChildren: 0.045, delayChildren: delay } } }}
    >
      {words.map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.15em] align-bottom">
          <motion.span
            className="inline-block"
            variants={{
              hide: { y: "110%" },
              show: { y: 0, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } },
            }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </motion.span>
  );
}
