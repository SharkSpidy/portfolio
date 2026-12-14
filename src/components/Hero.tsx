import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, ArrowUpRight, Download } from "lucide-react";
import { SITE } from "../config/siteConfig";
import { RESUME_HREF } from "../config/resumeConfig";
import { introBase } from "../utils/intro";
import FreelanceBadge from "./FreelanceBadge";
import CountUp from "./CountUp";
import NameStage from "./NameStage";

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
  // The badge lands first; then DUM-E builds the name; only then does the rest of the hero arrive
  const [badgeLanded, setBadgeLanded] = useState(false);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    // Never wait on the badge forever
    const t = window.setTimeout(() => setBadgeLanded(true), 9000);
    return () => window.clearTimeout(t);
  }, []);
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 28 },
    animate: revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 },
    transition: revealed ? { duration: 0.9, delay: delay + 0.05, ease: EASE } : { duration: 0.35 },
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
      className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden px-6 pb-16 pt-24 sm:px-10 sm:pb-20 sm:pt-28 lg:px-16"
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
        <div className="flex flex-col gap-8 sm:gap-12 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <motion.p {...rise(0)} className="font-mono text-sm text-muted">
              <span className="text-accent">~/</span>kochi-kerala
              <span className="ml-1 inline-block h-4 w-2 translate-y-0.5 bg-accent animate-blink" aria-hidden />
            </motion.p>

            <NameStage
              go={badgeLanded}
              onReveal={() => setRevealed(true)}
              onReplay={() => setRevealed(false)}
              onSettled={onIntroDone}
              className="mt-5 font-display text-[3.4rem] font-semibold leading-[0.95] tracking-tight text-fg min-[400px]:text-6xl sm:text-7xl lg:text-8xl"
              lines={[{ text: "Joseph" }, { text: "Shibu", className: "text-accent" }]}
            />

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

          {/* Opens the page: drawn in the middle of the screen, then glides to the top-right corner */}
          <FreelanceBadge onLanded={() => setBadgeLanded(true)} />
        </div>

        <motion.div
          {...rise(0.5)}
          className="mt-12 grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-line bg-line sm:mt-16 lg:max-w-2xl"
        >
          {STATS.map((s) => (
            <div key={s.label} className="bg-surface px-3 py-4 transition-colors duration-500 hover:bg-bg sm:px-6 sm:py-5">
              <p className="font-display text-2xl font-semibold tabular-nums text-fg sm:text-3xl">
                <CountUp value={s.value} delay={0.5} when={revealed} />
              </p>
              <p className="mt-1 text-xs leading-snug text-muted sm:text-sm">{s.label}</p>
            </div>
          ))}
        </motion.div>

        <motion.div {...rise(0.6)} className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 sm:gap-x-5 lg:max-w-2xl">
          {STACK.map((tech, i) => (
            <span key={tech} className="flex items-center gap-4 font-mono text-xs text-muted sm:gap-5">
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
        animate={{ opacity: revealed ? 1 : 0 }}
        transition={{ duration: 1, delay: revealed ? 1.2 : 0 }}
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-muted transition-colors hover:text-accent sm:flex"
      >
        <ArrowDown size={16} className="animate-bounce" />
      </motion.a>
    </section>
  );
}
