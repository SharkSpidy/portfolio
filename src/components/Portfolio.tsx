import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { PROJECT_URLS } from "../config/projectsConfig";
import ProjectCard, { type DealOrigin, type OpenedCard } from "./ProjectCard";
import CardModal from "./CardModal";
import Reveal from "./Reveal";
import SectionLabel from "./SectionLabel";

const NO_ORIGIN: DealOrigin = { x: 0, y: 0, scale: 0.5, rotate: 0, ready: false };
const DEAL_STAGGER_MS = 110;

/**
 * Portfolio: the project deck.
 *
 * This component knows nothing about individual projects. It maps over
 * PROJECT_URLS (src/config/projectsConfig.ts), so adding a project is still
 * a one-line change: paste the deployed link.
 *
 * Each URL becomes a playing card. When the section scrolls into view the
 * deck deals the cards out, face-down, flipping them as they land. Click a
 * card and it flips over and grows into a full-screen card showing the
 * project; click outside it and it returns to its place in the hand.
 */
export default function Portfolio() {
  const total = PROJECT_URLS.length;
  const gridRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<HTMLButtonElement>(null);
  const cardEls = useRef<(HTMLDivElement | null)[]>([]);
  const timers = useRef<number[]>([]);
  const inView = useInView(gridRef, { once: true, amount: 0.15 });

  const [origins, setOrigins] = useState<DealOrigin[]>(() => PROJECT_URLS.map(() => NO_ORIGIN));
  const [dealt, setDealt] = useState(false);
  // The very first stacking is a silent jump onto the deck; later ones (reshuffles) are animated
  const [instantStack, setInstantStack] = useState(true);
  const [interactive, setInteractive] = useState(false);
  const [active, setActive] = useState<OpenedCard | null>(null);

  /** Work out how far each card must travel back to the deck. */
  const measure = useCallback(() => {
    const deck = deckRef.current?.getBoundingClientRect();
    if (!deck) return;
    const dx = deck.left + deck.width / 2;
    const dy = deck.top + deck.height / 2;
    setOrigins(
      PROJECT_URLS.map((_, i) => {
        const el = cardEls.current[i];
        if (!el) return NO_ORIGIN;
        const r = el.getBoundingClientRect();
        return {
          x: dx - (r.left + r.width / 2),
          y: dy - (r.top + r.height / 2),
          scale: deck.width / el.offsetWidth,
          rotate: ((i * 53) % 40) - 20,
          ready: true,
        };
      })
    );
  }, []);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const deal = useCallback(() => {
    // Wait a frame so the measured origins are applied (face-down on the deck) before dealing
    later(() => {
      setDealt(true);
      later(() => setInteractive(true), 900 + total * DEAL_STAGGER_MS);
    }, 60);
  }, [total]);

  // First deal, once the hand scrolls into view
  useEffect(() => {
    if (!inView) return;
    measure();
    deal();
  }, [inView, measure, deal]);

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  function reshuffle() {
    if (!interactive || active) return;
    setInteractive(false);
    setInstantStack(false);
    measure(); // cards are at rest, so this is accurate even after a resize
    later(() => {
      setDealt(false);
      later(deal, 900);
    }, 40);
  }

  return (
    <section
      id="work"
      className="relative overflow-x-clip border-t border-line px-6 py-24 sm:px-10 lg:px-16"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          <Reveal variant="wipe">
            <div className="flex items-end gap-6">
              <SectionLabel>03 / Work</SectionLabel>
              <span className="font-mono text-xs text-muted">
                {String(total).padStart(2, "0")} cards in the deck
              </span>
            </div>
            <p className="mt-6 max-w-xl font-display text-3xl leading-tight text-fg sm:text-4xl">
              {total} sites, one deck. <span className="text-accent">Pick a card.</span>
            </p>
            <p className="mt-3 font-mono text-xs text-muted">Hover to light one up, click to turn it over.</p>
          </Reveal>

          {/* The deck the hand is dealt from; click to shuffle and deal again */}
          <button
            ref={deckRef}
            type="button"
            onClick={reshuffle}
            disabled={!interactive || !!active}
            aria-label="Shuffle and deal the cards again"
            className="group relative mx-auto h-[8.4rem] w-24 shrink-0 rounded-xl outline-none md:mx-0 md:mr-6"
          >
            <span className="absolute inset-0 flex items-center justify-center rounded-xl border border-dashed border-line text-muted transition-colors duration-500 group-hover:border-accent group-hover:text-accent group-focus-visible:border-accent">
              <RotateCcw size={18} />
            </span>
            {[5, 4, 3, 2, 1, 0].map((layer) => (
              <motion.span
                key={layer}
                className="card-back absolute inset-0 rounded-xl border border-line"
                style={{ x: layer * -1.5, y: layer * -1.5 }}
                animate={{ opacity: dealt ? 0 : 1 }}
                transition={{ duration: 0.3, delay: dealt ? 0.25 + layer * 0.18 : 0.3 + layer * 0.05 }}
              >
                {layer === 0 && (
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-accent/50 bg-bg font-display text-sm font-semibold text-fg">
                      JS<span className="text-hot">.</span>
                    </span>
                  </span>
                )}
              </motion.span>
            ))}
          </button>
        </div>

        <div
          ref={gridRef}
          className="mt-14 grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 sm:gap-x-7 lg:grid-cols-5"
        >
          {PROJECT_URLS.map((url, index) => (
            <ProjectCard
              key={url}
              url={url}
              index={index}
              total={total}
              dealt={dealt}
              instantStack={instantStack}
              interactive={interactive}
              origin={origins[index]}
              hidden={active?.index === index}
              wrapperRef={(el) => {
                cardEls.current[index] = el;
              }}
              onOpen={setActive}
            />
          ))}
        </div>
      </div>

      {active && <CardModal key={active.url} card={active} onClosed={() => setActive(null)} />}
    </section>
  );
}
