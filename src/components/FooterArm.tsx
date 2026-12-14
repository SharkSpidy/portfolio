import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { engine, ease, kick, spring, tween, together } from "../robot/engine";
import { Rig } from "../robot/rig";
import { ARM } from "../robot/armArt";
import { prefersReducedMotion } from "../utils/intro";

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/**
 * FooterArm: DUM-E again. When the visitor scrolls to the footer he comes speeding in from the
 * right, skids to a stop, and then keeps his head (the claw) turned toward the pointer.
 * It is a second, independent Rig living in the footer, so it never touches the hero's show.
 */
export default function FooterArm({ targetId = "contact" }: { targetId?: string }) {
  const reduced = useRef(prefersReducedMotion()).current;
  const svgRef = useRef<SVGSVGElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);

  useEffect(() => setHost(document.getElementById(targetId)), [targetId]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!host || !svg) return;
    const rig = new Rig(svg);
    const ptr = { cx: 0, cy: 0, x: 0, y: 0, active: false };
    let L = { W: 0, H: 0, floorY: 0, s: 0.3 };
    let home = { bx: 0, wx: 0, wy: 0, theta: 12 };
    let here = false;
    let token = 0;
    let t0 = 0;

    const measure = () => {
      const r = host.getBoundingClientRect();
      const s = clamp((Math.min(r.height, window.innerHeight) * 0.62) / 1326, 0.22, 0.4);
      L = { W: r.width, H: r.height, floorY: r.height - 30, s };
      rig.layout(L.W, L.floorY, s);
      const sh = L.floorY - ARM.SH * s;
      const bx = Math.min(L.W - 170 * s - 36, L.W * 0.9);
      home = { bx, wx: bx - 330 * s, wy: sh - 440 * s, theta: 12 };
    };

    const look = () => {
      if (!ptr.active) return { dx: 0, dy: 0, a: 0 };
      return {
        dx: clamp((ptr.x - rig.wrist.x) * 0.09, -60, 60),
        dy: clamp((ptr.y - rig.wrist.y) * 0.06, -34, 34),
        a: clamp(Math.atan2(rig.wrist.x - ptr.x, ptr.y - rig.wrist.y) * (180 / Math.PI) * 0.8, -60, 60),
      };
    };

    const idle = () => {
      t0 = performance.now();
      spring(rig.baseX, () => home.bx + Math.sin((performance.now() - t0) / 2300) * 2.5, 60, 9);
      spring(rig.hx, () => home.wx + look().dx + Math.sin((performance.now() - t0) / 1900) * 5, 50, 8);
      spring(rig.hy, () => home.wy + look().dy + Math.sin((performance.now() - t0) / 1500) * 5, 50, 8);
      spring(rig.theta, () => home.theta + look().a, 70, 8);
      spring(rig.sag, () => Math.sin((performance.now() - t0) / 1100) * 3, 40, 8);
    };

    const enter = async () => {
      const mine = ++token;
      measure();
      rig.stopSprings();
      rig.alpha.v = 1;
      rig.sag.v = rig.q.v = rig.nod.v = 0;
      rig.open.v = 0.9;
      if (reduced) {
        rig.baseX.v = home.bx;
        rig.hx.v = home.wx;
        rig.hy.v = home.wy;
        rig.theta.v = home.theta;
        rig.open.v = 0.5;
        return;
      }
      // speed in from off-stage, overshoot, skid back
      rig.baseX.v = L.W + 320 * L.s;
      rig.hx.v = L.W + 120;
      rig.hy.v = home.wy - 40 * L.s;
      rig.theta.v = -18;
      await together(
        tween(rig.baseX, home.bx - 46, 380, ease.out),
        tween(rig.hx, home.wx - 70, 380, ease.out),
        tween(rig.hy, home.wy, 380, ease.out),
        tween(rig.theta, 8, 380, ease.out)
      );
      if (mine !== token) return;
      void kick(rig.sag, -14);
      await together(
        tween(rig.baseX, home.bx, 260, ease.inOut),
        tween(rig.hx, home.wx, 260, ease.inOut),
        tween(rig.theta, home.theta, 260, ease.out),
        tween(rig.open, 0.5, 260)
      );
      if (mine !== token) return;
      idle();
    };

    const leave = () => {
      token++;
      rig.stopSprings();
      rig.alpha.v = 0;
    };

    const onMove = (e: PointerEvent) => {
      ptr.cx = e.clientX;
      ptr.cy = e.clientY;
      ptr.active = e.pointerType === "mouse";
    };
    const onOut = () => (ptr.active = false);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onOut);

    measure();
    rig.alpha.v = 0;
    rig.start();
    const unframe = engine.onFrame(() => {
      if (!here || !ptr.active) return;
      const r = svg.getBoundingClientRect();
      ptr.x = ptr.cx - r.left;
      ptr.y = ptr.cy - r.top;
    });

    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !here) {
          here = true;
          void enter();
        } else if (!e.isIntersecting && here) {
          here = false;
          leave();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(host);

    let rt = 0;
    const onResize = () => {
      window.clearTimeout(rt);
      rt = window.setTimeout(() => here && void enter(), 200);
    };
    window.addEventListener("resize", onResize);

    return () => {
      io.disconnect();
      token++;
      unframe();
      window.clearTimeout(rt);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onOut);
      rig.stopSprings();
      rig.stop();
    };
  }, [host, reduced]);

  if (!host) return null;
  return createPortal(
    <svg
      ref={svgRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 z-0 hidden h-full w-full overflow-visible sm:block"
    />,
    host
  );
}
