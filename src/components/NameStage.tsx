import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { RotateCcw, SkipForward } from "lucide-react";
import { engine, ease, kick, tween, wait, together } from "../robot/engine";
import { Rig } from "../robot/rig";
import { Letters } from "../robot/letters";
import { idlePose, playIntro, startIdle, type Layout, type Run } from "../robot/director";
import { prefersReducedMotion } from "../utils/intro";

export interface NameLine {
  text: string;
  className?: string;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/**
 * NameStage: the hero's name, and DUM-E, the workshop robot who builds it.
 *
 * The name is real text (so it is selectable, searchable and read out in full by screen readers);
 * each letter is its own element so the arm can pick it up. The arm is an illustrated SVG laid
 * over the whole hero and driven by the rig in /robot. When `go` turns true the four-act script
 * plays; afterwards the arm idles, breathing and following the pointer.
 */
export default function NameStage({
  lines,
  go,
  onReveal,
  onReplay,
  onSettled,
  className,
}: {
  lines: NameLine[];
  /** Start the show (the page sets this once the opening badge has landed). */
  go: boolean;
  /** Act 4: bring in the rest of the hero. */
  onReveal: () => void;
  /** Replay was pressed: hide the rest of the hero again. */
  onReplay: () => void;
  /** The show has finished (or was skipped). */
  onSettled: () => void;
  className?: string;
}) {
  const reduced = useRef(prefersReducedMotion()).current;
  const h1 = useRef<HTMLHeadingElement>(null);
  const letterEls = useRef<HTMLElement[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);
  const [section, setSection] = useState<HTMLElement | null>(null);
  const [phase, setPhase] = useState<"waiting" | "playing" | "idle">("waiting");

  const stage = useRef<{
    rig: Rig;
    letters: Letters;
    layout: Layout;
    run: Run;
    pointer: { x: number; y: number; cx: number; cy: number; active: boolean };
    lineRanges: { from: number; to: number }[];
    reacting: boolean;
    started: boolean;
  } | null>(null);
  const cb = useRef({ onReveal, onReplay, onSettled });
  cb.current = { onReveal, onReplay, onSettled };

  const lineRanges = (() => {
    let at = 0;
    return lines.map((l) => {
      const from = at;
      at += [...l.text].length;
      return { from, to: at - 1 };
    });
  })();

  useEffect(() => {
    setSection((h1.current?.closest("section") as HTMLElement) ?? null);
  }, []);

  /** Work out the scale and floor line for the current screen. */
  const computeLayout = (sec: HTMLElement): Layout => {
    const W = sec.getBoundingClientRect().width;
    const H = window.innerHeight;
    // the arm stands about 70% as tall as the first screen
    const s = clamp((0.7 * H) / 1326, 0.24, 0.6);
    return { W, H, floorY: H * 0.74, s };
  };

  /* Build the rig once the overlay exists */
  useEffect(() => {
    if (!section || !svgRef.current || !h1.current) return;
    const rig = new Rig(svgRef.current);
    const letters = new Letters(letterEls.current);
    const layout = computeLayout(section);
    rig.layout(layout.W, layout.floorY, layout.s);
    rig.alpha.v = 0; // off stage until the show starts
    rig.start();
    stage.current = {
      rig,
      letters,
      layout,
      run: { skipped: false, cancelled: false },
      pointer: { x: 0, y: 0, cx: 0, cy: 0, active: false },
      lineRanges,
      reacting: false,
      started: false,
    };
    const unframe = engine.onFrame(() => {
      letters.apply(rig);
      const st = stage.current;
      if (st?.pointer.active && svgRef.current) {
        const r = svgRef.current.getBoundingClientRect();
        st.pointer.x = st.pointer.cx - r.left;
        st.pointer.y = st.pointer.cy - r.top;
      }
    });

    const onMove = (e: PointerEvent) => {
      const p = stage.current?.pointer;
      if (!p) return;
      p.cx = e.clientX;
      p.cy = e.clientY;
      p.active = e.pointerType === "mouse";
    };
    const onLeave = () => stage.current && (stage.current.pointer.active = false);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      unframe();
      stage.current?.run && (stage.current.run.cancelled = true);
      engine.cancelAll();
      rig.stop();
      letters.items.forEach((it) => {
        it.el.style.transform = "";
        it.el.style.opacity = "";
      });
      stage.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section]);

  /** Put everything in its final state without any animation. */
  const settleNow = (st: NonNullable<typeof stage.current>) => {
    const { rig, letters, layout } = st;
    letters.release();
    letters.items.forEach((it) => {
      it.x.v = it.y.v = it.rot.v = it.jx.v = 0;
      it.scale.v = 1;
      it.op.v = 1;
    });
    const home = idlePose(rig, layout);
    rig.stopSprings();
    rig.baseX.v = home.bx;
    rig.hx.v = home.wx;
    rig.hy.v = home.wy;
    rig.theta.v = home.theta;
    rig.open.v = 0.5;
    rig.sag.v = rig.q.v = rig.nod.v = 0;
    rig.alpha.v = layout.W < 640 ? 0.3 : 1;
  };

  const showFinished = (st: NonNullable<typeof stage.current>) => {
    settleNow(st);
    if (!reduced) startIdle(st.rig, st.layout, st.pointer);
  };

  /** Play (or replay) the whole show. */
  const play = async () => {
    const st = stage.current;
    if (!st || !section) return;
    st.started = true;
    st.run = { skipped: false, cancelled: false };
    const run = st.run;
    setPhase("playing");

    await document.fonts?.ready;
    st.layout = computeLayout(section);
    st.rig.layout(st.layout.W, st.layout.floorY, st.layout.s);
    st.rig.stopSprings();
    st.letters.release();
    st.letters.measure(section);
    st.letters.items.forEach((it) => {
      it.x.v = it.y.v = it.rot.v = it.jx.v = 0;
      it.scale.v = 1;
      it.op.v = 0;
    });
    st.rig.alpha.v = 1;

    let revealed = false;
    await playIntro(
      {
        rig: st.rig,
        letters: st.letters,
        layout: st.layout,
        lines: st.lineRanges,
        onReveal: () => {
          revealed = true;
          cb.current.onReveal();
        },
      },
      run
    );
    if (run.cancelled) return;
    if (!revealed) cb.current.onReveal();
    showFinished(st);
    setPhase("idle");
    cb.current.onSettled();
  };

  /* Start when told to, or straight to the end for reduced motion */
  useEffect(() => {
    const st = stage.current;
    if (!st || !section || !go || st.started) return;
    if (reduced) {
      st.started = true;
      void document.fonts?.ready.then(() => {
        if (!stage.current) return;
        st.layout = computeLayout(section);
        st.rig.layout(st.layout.W, st.layout.floorY, st.layout.s);
        st.letters.measure(section);
        showFinished(st);
        cb.current.onReveal();
        setPhase("idle");
        cb.current.onSettled();
      });
      return;
    }
    void play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [go, section]);

  /* Keep the arm in the right place if the window changes size once the show is over */
  useEffect(() => {
    if (!section) return;
    let t = 0;
    const onResize = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        const st = stage.current;
        if (!st || phase !== "idle") return;
        st.layout = computeLayout(section);
        st.rig.layout(st.layout.W, st.layout.floorY, st.layout.s);
        st.letters.measure(section);
        showFinished(st);
      }, 200);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("resize", onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, phase]);

  const skip = () => {
    const st = stage.current;
    if (!st || phase !== "playing") return;
    st.run.skipped = true;
    engine.cancelAll();
  };

  const replay = async () => {
    const st = stage.current;
    if (!st || phase !== "idle") return;
    st.rig.stopSprings();
    cb.current.onReplay();
    await play();
  };

  /** Poking the arm: it waves shyly, or gets confused. */
  const poke = async () => {
    const st = stage.current;
    if (!st || phase !== "idle" || st.reacting) return;
    st.reacting = true;
    const { rig } = st;
    if (Math.random() < 0.5) {
      // a shy wave
      for (let i = 0; i < 3; i++) {
        await together(tween(rig.nod, 20, 140, ease.inOut), tween(rig.open, 0.95, 140));
        await together(tween(rig.nod, -16, 150, ease.inOut), tween(rig.open, 0.2, 150));
      }
      await together(tween(rig.nod, 0, 200, ease.out), tween(rig.open, 0.5, 200));
    } else {
      // a confused twitch
      void tween(rig.q, 1, 260, ease.back);
      void kick(rig.nod, 7);
      void kick(rig.sag, 10);
      await tween(rig.open, 0.05, 70);
      await tween(rig.open, 0.55, 90);
      await wait(900);
      await tween(rig.q, 0, 220);
    }
    st.reacting = false;
  };

  let n = 0;
  return (
    <>
      <h1 ref={h1} aria-label={lines.map((l) => l.text).join(" ")} className={className}>
        {lines.map((line, li) => (
          <span key={li} className={`block ${line.className ?? ""}`} aria-hidden>
            {[...line.text].map((ch) => {
              const i = n++;
              return (
                <span
                  key={i}
                  ref={(el) => {
                    if (el) letterEls.current[i] = el;
                  }}
                  className="inline-block will-change-transform"
                  style={{ opacity: reduced ? 1 : 0 }}
                >
                  {ch}
                </span>
              );
            })}
          </span>
        ))}
      </h1>

      {section &&
        createPortal(
          <>
            <svg
              ref={svgRef}
              aria-hidden
              onClick={(e) => (e.target as Element).closest('[data-p="arm"],[data-p="claw"]') && void poke()}
              className="dume-svg pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
            />
            {!reduced && (phase === "playing" || phase === "idle") && (
              <button
                type="button"
                onClick={phase === "playing" ? skip : replay}
                className="absolute bottom-3 right-4 z-30 flex items-center gap-1.5 rounded-full border border-line bg-bg/70 px-3 py-1.5 font-mono text-[11px] uppercase tracking-widest2 text-muted backdrop-blur transition-colors hover:border-accent hover:text-accent sm:right-8"
              >
                {phase === "playing" ? (
                  <>
                    Skip <SkipForward size={12} />
                  </>
                ) : (
                  <>
                    <RotateCcw size={12} /> Replay
                  </>
                )}
              </button>
            )}
          </>,
          section
        )}
    </>
  );
}
