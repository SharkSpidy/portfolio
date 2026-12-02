import { getCardFace, shortTitle } from "../utils/cards";
import ProjectImage from "./ProjectImage";

/** Rank over suit, the little index printed in a playing card's corner. */
export function CardCorner({ index, className = "" }: { index: number; className?: string }) {
  const { rank, suit } = getCardFace(index);
  return (
    <span
      className={`flex flex-col items-center leading-none ${suit.red ? "text-hot" : "text-accent"} ${className}`}
      aria-hidden
    >
      <span className="font-display text-lg font-semibold">{rank}</span>
      <span className="text-base">{suit.symbol}</span>
    </span>
  );
}

interface CardFrontProps {
  url: string;
  index: number;
  title: string;
  domain: string;
}

/** The face-up side of a project card: corner indices, screenshot window, title. */
export function CardFront({ url, index, title, domain }: CardFrontProps) {
  return (
    <span className="relative block h-full w-full overflow-hidden rounded-2xl border border-line bg-surface">
      <CardCorner index={index} className="absolute left-2.5 top-2" />
      <CardCorner index={index} className="absolute bottom-2 right-2.5 rotate-180" />

      <span className="absolute inset-x-3 top-[3.1rem] block h-[50%] overflow-hidden rounded-lg border border-line bg-bg">
        <ProjectImage url={url} title={title} className="h-full w-full object-cover object-top" />
      </span>

      <span className="absolute inset-x-3 bottom-3 block pr-9">
        <span className="line-clamp-2 block font-display text-[15px] font-semibold leading-tight text-fg sm:text-base">
          {shortTitle(title)}
        </span>
        <span className="mt-1 block truncate font-mono text-[10px] uppercase tracking-widest2 text-muted">
          {domain}
        </span>
      </span>
    </span>
  );
}

/** The face-down side: lattice pattern with the JS monogram. */
export function CardBack({ small = false }: { small?: boolean }) {
  return (
    <span className="card-back relative block h-full w-full overflow-hidden rounded-2xl border border-line">
      <span className="absolute inset-2 rounded-xl border border-accent/40" />
      <span className="absolute inset-0 flex items-center justify-center">
        <span
          className={`flex items-center justify-center rounded-full border border-accent/50 bg-bg font-display font-semibold text-fg ${
            small ? "h-9 w-9 text-sm" : "h-14 w-14 text-xl"
          }`}
        >
          JS<span className="text-hot">.</span>
        </span>
      </span>
    </span>
  );
}
