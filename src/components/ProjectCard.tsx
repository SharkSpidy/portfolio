import { useRef } from "react";
import { motion, type Variants } from "framer-motion";
import { useProjectData } from "../hooks/useProjectData";
import { getTilt } from "../utils/cards";
import { CardBack, CardFront } from "./CardFaces";
import type { ProjectData } from "../types/project";

/** Where a card starts its deal, relative to its final slot. */
export interface DealOrigin {
  x: number;
  y: number;
  scale: number;
  rotate: number;
  ready: boolean;
}

/** Geometry of the card the moment it was clicked, so the modal can grow from it. */
export interface OpenedCard {
  index: number;
  url: string;
  data: ProjectData;
  cx: number;
  cy: number;
  w: number;
  h: number;
  tilt: number;
}

interface ProjectCardProps {
  url: string;
  index: number;
  total: number;
  dealt: boolean;
  interactive: boolean;
  origin: DealOrigin;
  hidden: boolean;
  wrapperRef: (el: HTMLDivElement | null) => void;
  onOpen: (card: OpenedCard) => void;
}

const DEAL_STAGGER = 0.11;
const EASE_FLIP = [0.65, 0, 0.35, 1] as const;
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

interface VariantCtx {
  origin: DealOrigin;
  index: number;
  total: number;
}

/** Position, scale, tilt: stacked on the deck, then dealt into the slot. */
const travel: Variants = {
  stacked: ({ origin, index, total }: VariantCtx) => ({
    x: origin.x,
    y: origin.y,
    scale: origin.scale,
    rotate: origin.rotate,
    opacity: origin.ready ? 1 : 0,
    transition: { duration: 0.55, ease: EASE_FLIP, delay: (total - 1 - index) * 0.035 },
  }),
  dealt: ({ index }: VariantCtx) => ({
    x: 0,
    y: 0,
    scale: 1,
    rotate: getTilt(index),
    opacity: 1,
    transition: {
      x: { duration: 0.95, ease: EASE_OUT, delay: 0.1 + index * DEAL_STAGGER },
      y: { duration: 0.95, ease: EASE_OUT, delay: 0.1 + index * DEAL_STAGGER },
      scale: { duration: 0.95, ease: EASE_OUT, delay: 0.1 + index * DEAL_STAGGER },
      rotate: { duration: 0.95, ease: EASE_OUT, delay: 0.1 + index * DEAL_STAGGER },
      opacity: { duration: 0.2, delay: 0.1 + index * DEAL_STAGGER },
    },
  }),
};

/** Face-down while on the deck, flips face-up in mid-air as it's dealt. */
const flip: Variants = {
  stacked: ({ index, total }: VariantCtx) => ({
    rotateY: 180,
    transition: { duration: 0.5, ease: EASE_FLIP, delay: (total - 1 - index) * 0.035 },
  }),
  dealt: ({ index }: VariantCtx) => ({
    rotateY: 0,
    transition: { duration: 0.75, ease: EASE_FLIP, delay: 0.25 + index * DEAL_STAGGER },
  }),
};

/**
 * ProjectCard: one playing card in the dealt hand. Text and image resolve
 * non-blockingly (useProjectData), so the card is usable immediately and
 * quietly upgrades once the live metadata arrives.
 */
export default function ProjectCard({
  url,
  index,
  total,
  dealt,
  interactive,
  origin,
  hidden,
  wrapperRef,
  onOpen,
}: ProjectCardProps) {
  const { data } = useProjectData(url);
  const localRef = useRef<HTMLDivElement | null>(null);
  const ctx: VariantCtx = { origin, index, total };

  function open() {
    const el = localRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    onOpen({
      index,
      url,
      data,
      // The centre of a rotated box is unaffected by its rotation
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
      w: el.offsetWidth,
      h: el.offsetHeight,
      tilt: getTilt(index),
    });
  }

  return (
    <motion.div
      ref={(el) => {
        localRef.current = el;
        wrapperRef(el);
      }}
      className="relative aspect-[5/7] w-full will-change-transform"
      style={{ zIndex: index }}
      variants={travel}
      custom={ctx}
      initial="stacked"
      animate={dealt ? "dealt" : "stacked"}
    >
      <div
        className={`h-full w-full transition-[transform,box-shadow] duration-500 ease-smooth ${
          interactive ? "hover:-translate-y-2 hover:scale-[1.04]" : "pointer-events-none"
        } rounded-2xl [perspective:1100px]`}
        style={{ opacity: hidden ? 0 : 1 }}
      >
        <button
          type="button"
          onClick={open}
          aria-label={`Open project: ${data.title}`}
          className="block h-full w-full rounded-2xl text-left outline-none transition-shadow duration-500 ease-smooth hover:shadow-[0_0_0_1px_rgb(var(--accent)/0.75),0_0_26px_2px_rgb(var(--accent)/0.4),0_18px_34px_-14px_rgb(0_0_0/0.55)] focus-visible:shadow-[0_0_0_2px_rgb(var(--accent)),0_0_26px_2px_rgb(var(--accent)/0.4)]"
        >
          <motion.span
            className="relative block h-full w-full"
            style={{ transformStyle: "preserve-3d" }}
            variants={flip}
            custom={ctx}
          >
            <span className="absolute inset-0 block [backface-visibility:hidden]">
              <CardFront url={url} index={index} title={data.title} domain={data.domain} />
            </span>
            <span className="absolute inset-0 block [backface-visibility:hidden] [transform:rotateY(180deg)]">
              <CardBack />
            </span>
          </motion.span>
        </button>
      </div>
    </motion.div>
  );
}
