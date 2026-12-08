import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, ArrowUpRight, Download } from "lucide-react";
import { SITE } from "../config/siteConfig";
import { RESUME_HREF } from "../config/resumeConfig";
import { introBase } from "../utils/intro";
import FreelanceBadge from "./FreelanceBadge";
import CountUp from "./CountUp";

const STACK = ["React", "Next.js", "TypeScript", "Node.js", "Tailwind CSS", "Supabase"];

const STATS = [
  { value: "4", label: "teams and communities led" },
  { value: "30-40", label: "people coordinated at once" },
  { value: "8", label: "sites built or in progress" },
];

const EASE = [0.22, 1, 0.36, 1] as const;

export default function Hero({ onIntroDone }: { onIntroDone: () => void }) {
  // Everything except the badge waits for the badge's opening flight
  const base = introBase();
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 28 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 1, delay: base + delay, ease: EASE },
  });

  // Gentle parallax: the glow and grid drift slower than the page
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end start"] });
  const glowY = useTransform(scrollYProgress, [0, 1], [0, 140]);
  const gridY = useTransform(scrollYProgress, [0, 1], [0, 60]);
  // As you scroll away, the hero recedes: it drifts up, shrinks and fades
  const heroY = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, 0.95]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.15]);

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-screen flex-col justify-center overflow-hidden px-6 pt-28 pb-20 sm:px-10 lg:px-16"
    >
      <motion.div
        aria-hidden
        className="absolute inset-0"
        style={{ y: gridY }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.6, delay: base, ease: "easeOut" }}
      >
        <div className="dot-grid absolute inset-0" />
      </motion.div>
      <div aria-hidden className="absolute -top-40 left-1/2 -translate-x-1/2">
        <motion.div style={{ y: glowY }}>
          <motion.div
            className="h-[28rem] w-[44rem] rounded-full bg-accent/10 blur-3xl animate-drift"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 2, delay: base, ease: "easeOut" }}
          />
        </motion.div>
      </div>

      <motion.div className="relative mx-auto w-full max-w-6xl" style={{ y: heroY, scale: heroScale, opacity: heroOpacity }}>
        <div className="flex flex-col gap-12 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <motion.p {...rise(0)} className="font-mono text-sm text-muted">
              <span className="text-accent">~/</span>kochi-kerala
              <span className="ml-1 inline-block h-4 w-2 translate-y-0.5 bg-accent animate-blink" aria-hidden />
            </motion.p>

            <h1 className="mt-5 font-display text-6xl font-semibold leading-[0.95] tracking-tight text-fg sm:text-7xl lg:text-8xl">
              {/* Each line rises out from behind its own mask */}
              <span className="-mb-[0.12em] block overflow-hidden pb-[0.12em]">
                <motion.span
                  className="block"
                  initial={{ y: "110%" }}
                  animate={{ y: 0 }}
                  transition={{ duration: 1.1, delay: base + 0.1, ease: EASE }}
                >
                  Joseph
                </motion.span>
              </span>
              <span className="-mb-[0.12em] block overflow-hidden pb-[0.12em] text-accent">
                <motion.span
                  className="block"
                  initial={{ y: "110%" }}
                  animate={{ y: 0 }}
                  transition={{ duration: 1.1, delay: base + 0.22, ease: EASE }}
                >
                  Shibu
                </motion.span>
              </span>
            </h1>

            <motion.p {...rise(0.2)} className="mt-6 font-display text-xl text-fg sm:text-2xl">
              {SITE.role}. I build things for the web and keep teams moving.
            </motion.p>

            <motion.p {...rise(0.3)} className="mt-4 max-w-xl text-lg leading-relaxed text-muted">
              B.Tech student at AISAT, class of 2027. I've shipped sites for jewellery, brand and community
              clients, and I've led campus tech communities and event teams along the way.
            </motion.p>

            <motion.div {...rise(0.4)} className="mt-9 flex flex-wrap gap-3">
              <a href="#work" className="btn btn-primary">
                See my work
                <ArrowUpRight size={14} />
              </a>
              <a href={RESUME_HREF} download className="btn btn-ghost">
                <Download size={14} />
                Download resume
              </a>
            </motion.div>
          </div>

          {/* Opens the page: drawn in the middle of the screen, then glides into place */}
          <FreelanceBadge onLanded={onIntroDone} />
        </div>

        <motion.div
          {...rise(0.5)}
          className="mt-16 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3"
        >
          {STATS.map((s) => (
            <div key={s.label} className="bg-surface px-6 py-5 transition-colors duration-500 hover:bg-bg">
              <p className="font-display text-3xl font-semibold tabular-nums text-fg">
                <CountUp value={s.value} delay={base + 0.7} />
              </p>
              <p className="mt-1 text-sm text-muted">{s.label}</p>
            </div>
          ))}
        </motion.div>

        <motion.div {...rise(0.6)} className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2">
          {STACK.map((tech, i) => (
            <span key={tech} className="flex items-center gap-5 font-mono text-xs text-muted">
              {tech}
              {i < STACK.length - 1 && <span className="text-accent">/</span>}
            </span>
          ))}
        </motion.div>
      </motion.div>

      <motion.a
        href="#about"
        aria-label="Scroll to about"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: base + 1.2 }}
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-muted transition-colors hover:text-accent sm:flex"
      >
        <ArrowDown size={16} className="animate-bounce" />
      </motion.a>
    </section>
  );
}
