import { motion, type Variants } from "framer-motion";
import { GraduationCap } from "lucide-react";
import { EDUCATION, SKILLS, SUMMARY } from "../config/resumeConfig";
import Reveal from "./Reveal";
import SectionLabel from "./SectionLabel";
import WordReveal from "./WordReveal";

const chipGroup: Variants = {
  hide: {},
  show: { transition: { staggerChildren: 0.045, delayChildren: 0.2 } },
};
const chipItem: Variants = {
  hide: { opacity: 0, y: 10, scale: 0.88 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

export default function About() {
  return (
    <section id="about" className="border-t border-line px-6 py-20 sm:px-10 sm:py-24 lg:px-16">
      <div className="mx-auto max-w-6xl">
        <div>
          <SectionLabel>01 / About</SectionLabel>
          <p className="mt-6 max-w-3xl font-display text-3xl leading-tight text-fg sm:text-4xl">
            <WordReveal delay={0.2}>{SUMMARY}</WordReveal>
          </p>
        </div>

        <div className="mt-16 grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <Reveal>
              <h3 className="font-mono text-xs uppercase tracking-widest2 text-muted">Skills</h3>
            </Reveal>
            <div className="mt-6 space-y-7">
              {SKILLS.map((g, i) => (
                <Reveal key={g.group} variant={i % 2 === 0 ? "left" : "right"} delay={i * 0.06}>
                  <p className="font-display text-lg text-fg">{g.group}</p>
                  <motion.div
                    className="mt-3 flex flex-wrap gap-2"
                    variants={chipGroup}
                    initial="hide"
                    whileInView="show"
                    viewport={{ once: true, margin: "-60px" }}
                  >
                    {g.items.map((item) => (
                      <motion.span key={item} className="chip" variants={chipItem} whileHover={{ y: -3 }}>
                        {item}
                      </motion.span>
                    ))}
                  </motion.div>
                </Reveal>
              ))}
            </div>
          </div>

          <div>
            <Reveal>
              <h3 className="font-mono text-xs uppercase tracking-widest2 text-muted">Education</h3>
            </Reveal>
            <div className="mt-6 space-y-5">
              {EDUCATION.map((e, i) => (
                <Reveal key={e.school} variant="flip" delay={i * 0.1}>
                  <div className="group rounded-lg border border-line bg-surface p-5 transition-[transform,border-color,box-shadow] duration-500 hover:-translate-y-1 hover:border-accent/60 hover:shadow-[0_18px_34px_-18px_rgb(var(--accent)/0.45)]">
                    <GraduationCap size={18} className="text-accent transition-transform duration-500 group-hover:-rotate-12 group-hover:scale-110" aria-hidden />
                    <p className="mt-3 font-display text-lg leading-snug text-fg">{e.school}</p>
                    <p className="mt-1 text-sm text-muted">{e.degree}</p>
                    <p className="mt-3 font-mono text-xs text-muted">{e.years}</p>
                    <p className="mt-2 text-sm text-muted">{e.activities}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
