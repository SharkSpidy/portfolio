import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, type Variants } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import { getCardFace, shortTitle } from "../utils/cards";
import { CardBack, CardCorner, CardFront } from "./CardFaces";
import ProjectImage from "./ProjectImage";
import type { OpenedCard } from "./ProjectCard";

interface Target {
  left: number;
  top: number;
  w: number;
  h: number;
}

function computeTarget(): Target {
  const margin = window.innerWidth < 640 ? 10 : 24;
  const w = Math.min(1120, window.innerWidth - margin * 2);
  const h = Math.min(780, window.innerHeight - margin * 2);
  return { left: (window.innerWidth - w) / 2, top: (window.innerHeight - h) / 2, w, h };
}

interface Ctx {
  card: OpenedCard;
  target: Target;
}

const EASE_FLIP = [0.65, 0, 0.35, 1] as const;
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/* Opening: lift, flip over, then grow to fill the screen.
   Closing plays the same moves in reverse. */
const box: Variants = {
  closed: ({ card }: Ctx) => ({
    left: card.cx - card.w / 2,
    top: card.cy - card.h / 2,
    width: card.w,
    height: card.h,
    rotate: card.tilt,
    transition: { duration: 0.55, delay: 0.05, ease: EASE_FLIP },
  }),
  open: ({ target }: Ctx) => ({
    left: target.left,
    top: target.top,
    width: target.w,
    height: target.h,
    rotate: 0,
    transition: { duration: 0.85, delay: 0.3, ease: EASE_OUT },
  }),
};

const flipper: Variants = {
  closed: {
    rotateY: 0,
    y: 0,
    transition: { rotateY: { duration: 0.55, delay: 0.42, ease: EASE_FLIP }, y: { duration: 0.3, delay: 0.42 } },
  },
  open: {
    rotateY: 180,
    y: [0, -30, 0],
    transition: { rotateY: { duration: 0.65, ease: EASE_FLIP }, y: { duration: 0.65, ease: "easeInOut" } },
  },
};

const backdrop: Variants = {
  closed: { opacity: 0, transition: { duration: 0.5, delay: 0.3 } },
  open: { opacity: 1, transition: { duration: 0.5 } },
};

const pattern: Variants = {
  closed: { opacity: 1, transition: { duration: 0.3, delay: 0.25 } },
  open: { opacity: 0, transition: { duration: 0.45, delay: 0.45 } },
};

const panel: Variants = {
  closed: { opacity: 0, transition: { duration: 0.15 } },
  open: { opacity: 1, transition: { duration: 0.4, delay: 0.85 } },
};

export default function CardModal({ card, onClosed }: { card: OpenedCard; onClosed: () => void }) {
  const [phase, setPhase] = useState<"closed" | "open">("closed");
  const [target, setTarget] = useState<Target>(computeTarget);
  const closing = useRef(false);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const ctx: Ctx = { card, target };

  function close() {
    if (closing.current) return;
    closing.current = true;
    setPhase("closed");
    // Safety net in case the animation-complete callback never fires
    window.setTimeout(onClosed, 1600);
  }

  // Start the opening on the next frame so the card is first painted where it was clicked
  useEffect(() => {
    const id = requestAnimationFrame(() => setPhase("open"));
    return () => cancelAnimationFrame(id);
  }, []);

  // Lock page scroll while a card is open, without the layout jumping
  useEffect(() => {
    const { overflow, paddingRight } = document.body.style;
    const gap = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    // With a stable scrollbar gutter the page cannot shift, so only compensate where it is unsupported
    const stable = typeof CSS !== "undefined" && CSS.supports?.("scrollbar-gutter", "stable");
    if (gap > 0 && !stable) document.body.style.paddingRight = `${gap}px`;
    return () => {
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onResize = () => setTarget(computeTarget());
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    const focusId = window.setTimeout(() => closeBtn.current?.focus({ preventScroll: true }), 1000);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      window.clearTimeout(focusId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { rank, suit } = getCardFace(card.index);
  const { data } = card;

  return createPortal(
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label={data.title}>
      <motion.div
        className="absolute inset-0 bg-bg/80 backdrop-blur-md"
        variants={backdrop}
        initial="closed"
        animate={phase}
        onClick={close}
      />

      <motion.div
        className="absolute"
        style={{
          left: card.cx - card.w / 2,
          top: card.cy - card.h / 2,
          width: card.w,
          height: card.h,
          rotate: card.tilt,
          perspective: 1600,
        }}
        variants={box}
        custom={ctx}
        initial="closed"
        animate={phase}
      >
        <motion.div
          className="absolute inset-0"
          style={{ transformStyle: "preserve-3d" }}
          variants={flipper}
          initial="closed"
          animate={phase}
          onAnimationComplete={(def) => {
            if (def === "closed" && closing.current) onClosed();
          }}
        >
          {/* Front: the card exactly as it sat in the hand */}
          <div className="absolute inset-0 [backface-visibility:hidden]">
            <CardFront url={card.url} index={card.index} title={data.title} domain={data.domain} />
          </div>

          {/* Back: the card's "inside", a window onto the project */}
          <div className="absolute inset-0 overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_30px_80px_-20px_rgb(0_0_0/0.6)] [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <motion.div className="absolute inset-0" variants={pattern} initial="closed" animate={phase}>
              <CardBack />
            </motion.div>

            <motion.div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
              style={{ width: target.w, height: target.h }}
              variants={panel}
              initial="closed"
              animate={phase}
            >
              <div className="flex h-full w-full flex-col gap-4 p-4 md:flex-row md:gap-6 md:p-6">
                {/* The project, in a little browser window */}
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-line bg-bg">
                  <div className="flex items-center gap-3 border-b border-line px-3 py-2">
                    <span className="flex gap-1.5" aria-hidden>
                      <i className="h-2.5 w-2.5 rounded-full bg-line" />
                      <i className="h-2.5 w-2.5 rounded-full bg-line" />
                      <i className="h-2.5 w-2.5 rounded-full bg-line" />
                    </span>
                    <span className="min-w-0 flex-1 truncate rounded-md bg-surface px-3 py-1 text-center font-mono text-[11px] text-muted">
                      {data.domain}
                    </span>
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto bg-surface">
                    <ProjectImage
                      eager
                      url={card.url}
                      title={data.title}
                      className="block min-h-full w-full object-cover object-top"
                    />
                  </div>
                </div>

                {/* Details */}
                <div className="relative flex shrink-0 flex-col md:w-[300px]">
                  <div className="flex items-start justify-between gap-4">
                    <CardCorner index={card.index} className="scale-125 origin-top-left" />
                    <button
                      ref={closeBtn}
                      type="button"
                      onClick={close}
                      aria-label="Close project"
                      className="flex h-10 w-10 items-center justify-center rounded-md border border-line text-muted transition-colors hover:border-accent hover:text-accent"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <p className="mt-5 font-mono text-[11px] uppercase tracking-widest2 text-muted">
                    {rank} of {suit.symbol} · {String(card.index + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-2 font-display text-3xl font-semibold leading-tight text-fg md:text-4xl">
                    {shortTitle(data.title)}
                  </h3>
                  <p className="mt-3 line-clamp-4 text-muted md:line-clamp-6">{data.description}</p>

                  <div className="mt-5 flex flex-col gap-3 md:mt-auto md:pt-6">
                    <a href={card.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary justify-center">
                      Visit live site
                      <ArrowUpRight size={14} />
                    </a>
                    <p className="hidden text-center font-mono text-[11px] text-muted md:block">
                      Click outside the card or press Esc to put it back
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </motion.div>
    </div>,
    document.body
  );
}
