import { useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { PROJECT_URLS } from "../config/projectsConfig";
import { useProjectData } from "../hooks/useProjectData";
import { shortTitle } from "../utils/cards";
import ProjectImage from "./ProjectImage";
import Reveal from "./Reveal";
import SectionLabel from "./SectionLabel";

const EASE = [0.22, 1, 0.36, 1] as const;
const pad = (n: number) => String(n + 1).padStart(2, "0");
const isDesktop = () => window.matchMedia("(min-width: 1024px)").matches;

/**
 * Portfolio: an editorial project index.
 *
 * This component knows nothing about individual projects. It maps over
 * PROJECT_URLS (src/config/projectsConfig.ts), so adding a project is still
 * a one-line change: paste the deployed link.
 *
 * Desktop: a list of large rows on the left, a sticky live preview on the
 * right that follows whichever row you hover or focus. Click a row to open the
 * site. Mobile: rows expand in place when tapped, with the preview inside.
 */
export default function Portfolio() {
  const total = PROJECT_URLS.length;
  const [active, setActive] = useState(0);

  return (
    <section id="work" className="relative overflow-x-clip border-t border-line px-6 py-20 sm:px-10 sm:py-24 lg:px-16">
      <div className="mx-auto max-w-6xl">
        <Reveal variant="wipe">
          <div className="flex items-end gap-6">
            <SectionLabel>03 / Work</SectionLabel>
            <span className="font-mono text-xs text-muted">{String(total).padStart(2, "0")} projects</span>
          </div>
          <p className="mt-6 max-w-2xl font-display text-3xl leading-tight text-fg sm:text-5xl">
            Things I've built, <span className="text-accent">live on the web.</span>
          </p>
          <p className="mt-3 font-mono text-xs text-muted">
            <span className="hidden lg:inline">Hover a project to preview it, click to open the live site.</span>
            <span className="lg:hidden">Tap a project to preview it.</span>
          </p>
        </Reveal>

        <div className="mt-12 grid gap-x-16 lg:mt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
          <ol className="group/list">
            {PROJECT_URLS.map((url, i) => (
              <Row key={url} url={url} index={i} total={total} active={active === i} onActivate={setActive} />
            ))}
          </ol>

          <aside className="relative hidden lg:block" aria-label="Project preview">
            <div className="sticky top-28">
              <Preview url={PROJECT_URLS[active]} index={active} total={total} />
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

function Row({
  url,
  index,
  total,
  active,
  onActivate,
}: {
  url: string;
  index: number;
  total: number;
  active: boolean;
  onActivate: (i: number) => void;
}) {
  const { data } = useProjectData(url);

  return (
    <motion.li
      className="relative border-t border-line last:border-b"
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.9, delay: (index % 6) * 0.05, ease: EASE }}
    >
      {/* The accent line draws across the top of the active row */}
      <span
        aria-hidden
        className="absolute inset-x-0 -top-px h-px origin-left bg-accent transition-transform duration-700 ease-smooth"
        style={{ transform: `scaleX(${active ? 1 : 0})` }}
      />

      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onMouseEnter={() => onActivate(index)}
        onFocus={() => onActivate(index)}
        onClick={(e) => {
          // On touch layouts a tap expands the row; the site opens from the button inside it
          if (!isDesktop()) {
            e.preventDefault();
            onActivate(index);
          }
        }}
        aria-expanded={active}
        className={`group flex items-center gap-4 py-5 outline-none transition-opacity duration-500 sm:gap-7 sm:py-7 ${
          active ? "opacity-100" : "opacity-60 hover:opacity-100 lg:group-hover/list:opacity-45 lg:group-hover/list:hover:opacity-100"
        }`}
      >
        <span
          className={`w-7 shrink-0 font-mono text-xs transition-colors duration-500 ${active ? "text-accent" : "text-muted"}`}
        >
          {pad(index)}
        </span>

        <span className="min-w-0 flex-1">
          <span
            className={`block truncate font-display text-[1.65rem] font-semibold leading-tight transition-[transform,color] duration-500 ease-smooth sm:text-4xl ${
              active ? "translate-x-2 text-fg sm:translate-x-3" : "text-fg"
            }`}
          >
            {shortTitle(data.title)}
          </span>
          <span className="mt-1 block truncate font-mono text-[11px] uppercase tracking-widest2 text-muted">
            {data.domain}
          </span>
        </span>

        <ArrowUpRight
          aria-hidden
          size={22}
          className={`shrink-0 transition-[transform,color] duration-500 ease-smooth ${
            active ? "text-accent lg:translate-x-0" : "text-muted lg:-translate-x-2"
          } lg:group-hover:translate-x-0 lg:group-hover:text-accent`}
        />
      </a>

      {/* Phones and tablets: the preview opens right inside the row */}
      <AnimatePresence initial={false}>
        {active && (
          <motion.div
            key="detail"
            className="overflow-hidden lg:hidden"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <div className="pb-7 pl-0 sm:pl-14">
              <Detail url={url} index={index} total={total} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

/* ------------------------------------------------------------------ */

/** Desktop preview: a browser window that tilts gently toward the pointer. */
function Preview({ url, index, total }: { url: string; index: number; total: number }) {
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const spring = { stiffness: 120, damping: 18, mass: 0.6 };
  const rotY = useSpring(useTransform(px, [-0.5, 0.5], [-4, 4]), spring);
  const rotX = useSpring(useTransform(py, [-0.5, 0.5], [3, -3]), spring);

  return (
    <motion.div
      style={{ rotateX: rotX, rotateY: rotY, transformPerspective: 1200 }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        px.set((e.clientX - r.left) / r.width - 0.5);
        py.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onPointerLeave={() => {
        px.set(0);
        py.set(0);
      }}
    >
      <Detail url={url} index={index} total={total} swap />
    </motion.div>
  );
}

/** The browser frame plus the project's name, blurb and link. */
function Detail({ url, index, total, swap = false }: { url: string; index: number; total: number; swap?: boolean }) {
  const { data } = useProjectData(url);

  const frame = (
    <div className="relative aspect-[16/10] overflow-hidden bg-surface">
      {/* Shimmer shows until the screenshot has arrived */}
      <div aria-hidden className="absolute inset-0 animate-pulse bg-line/30" />
      {swap ? (
        <AnimatePresence initial={false}>
          <motion.div
            key={url}
            className="absolute inset-0"
            initial={{ clipPath: "inset(0 100% 0 0)" }}
            animate={{ clipPath: "inset(0 0% 0 0)" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: EASE }}
          >
            <ProjectImage url={url} title={data.title} className="h-full w-full object-cover object-top" />
          </motion.div>
        </AnimatePresence>
      ) : (
        <ProjectImage url={url} title={data.title} className="h-full w-full object-cover object-top" />
      )}
    </div>
  );

  return (
    <div>
      <div className="overflow-hidden rounded-xl border border-line bg-bg shadow-[0_30px_70px_-34px_rgb(var(--accent)/0.55),0_20px_40px_-24px_rgb(0_0_0/0.55)]">
        <div className="flex items-center gap-3 border-b border-line bg-surface px-3 py-2.5">
          <span className="flex gap-1.5" aria-hidden>
            <i className="h-2.5 w-2.5 rounded-full bg-line" />
            <i className="h-2.5 w-2.5 rounded-full bg-line" />
            <i className="h-2.5 w-2.5 rounded-full bg-line" />
          </span>
          <span className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-md bg-bg px-3 py-1 font-mono text-[11px] text-muted">
            <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-hot" />
            <span className="truncate">{data.domain}</span>
          </span>
        </div>
        {frame}
      </div>

      <div className="mt-6">
        <p className="font-mono text-[11px] uppercase tracking-widest2 text-muted">
          {pad(index)} <span className="text-accent">/</span> {String(total).padStart(2, "0")}
        </p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={url}
            initial={swap ? { opacity: 0, y: 10 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <h3 className="mt-2 font-display text-2xl font-semibold leading-tight text-fg sm:text-3xl">
              {shortTitle(data.title)}
            </h3>
            <p className="mt-2 line-clamp-3 text-muted">{data.description}</p>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary mt-5 !inline-flex w-full justify-center sm:w-auto"
            >
              Visit live site
              <ArrowUpRight size={14} />
            </a>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
