import { engine, Val } from "./engine";
import { ARM, armMarkup } from "./armArt";

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
/** The head is drawn larger than life: it is the character's face. */
const CLAW_K = 1.32;
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/** A floppy cable end: a point that follows a target on a spring, so cables lag and swing. */
class Floppy {
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  primed = false;
  follow(tx: number, ty: number, dt: number) {
    if (!this.primed) {
      this.x = tx;
      this.y = ty;
      this.primed = true;
    }
    const s = dt / 1000;
    this.vx += (tx - this.x) * 70 * s;
    this.vy += (ty - this.y) * 70 * s;
    const damp = Math.exp(-5 * s);
    this.vx *= damp;
    this.vy *= damp;
    this.x += this.vx * s;
    this.y += this.vy * s;
  }
}

/**
 * Rig: the skeleton behind the DUM-E illustration.
 *
 * Drive it with a handful of values (all in screen pixels, relative to the SVG):
 *   baseX  where the wheeled base is on the rail
 *   hx, hy where the WRIST joint should be
 *   theta  the claw's angle in degrees (0 = pointing straight down)
 *   open   claw opening, 0 (closed) to 1 (wide open)
 *   sag    extra droop of the wrist in px (hydraulic sag, breathing)
 * Each frame it solves a two-bone IK (lower boom + telescoping upper arm) and then
 * positions every part from the solved joints, so nothing can detach: the pistons are
 * pinned to a fixed bracket on the pedestal at one end and a bracket on the boom at the
 * other, and the cables are anchored to the housing and the wrist.
 */
export class Rig {
  baseX = new Val(0);
  hx = new Val(0);
  hy = new Val(0);
  theta = new Val(0);
  open = new Val(0.6);
  sag = new Val(0);
  /** The "?" bubble, 0 to 1. */
  q = new Val(0);
  /** Extra nod/lean, in degrees, applied on top of theta (for micro-acting). */
  nod = new Val(0);
  /** Overall opacity, for fading the arm in and out. */
  alpha = new Val(1);

  /** Pixels per arm unit. */
  s = 0.45;
  floorY = 600;
  width = 1200;
  /** Where the wrist and claw tip are after the last solve, in screen pixels. */
  wrist = { x: 0, y: 0 };
  tip = { x: 0, y: 0 };
  elbow = { x: 0, y: 0 };

  private root: SVGSVGElement;
  private q$ = (sel: string) => this.root.querySelector(sel) as SVGElement;
  private qa$ = (sel: string) => [...this.root.querySelectorAll(sel)] as SVGElement[];
  private parts: Record<string, SVGElement | SVGElement[]> = {};
  private cableA = [new Floppy(), new Floppy()];
  private cableB = [new Floppy(), new Floppy()];
  private off: (() => void) | null = null;
  private ledPhase = 0;

  constructor(root: SVGSVGElement) {
    this.root = root;
    root.innerHTML = armMarkup();
    const one = (n: string) => (this.parts[n] = this.q$(`[data-p="${n}"]`));
    const many = (n: string) => (this.parts[n] = this.qa$(`[data-p="${n}"]`));
    [
      "arm", "boom", "hex", "upper", "tube", "tube-hi", "claw", "shadow", "q",
      "fL", "fR", "fC", "fL-d", "fR-d", "fC-d", "floor-line", "floor-ticks",
      "pA-cyl", "pA-rod", "pA-p0", "pA-p1", "pB-cyl", "pB-rod", "pB-p0", "pB-p1",
    ].forEach(one);
    ["cable1", "cable2", "wB1", "wB2", "wF1", "wF2"].forEach(many);
  }

  /** Stop any springs (idle tracking) so a script can take over the values directly. */
  stopSprings() {
    [this.baseX, this.hx, this.hy, this.theta, this.open, this.sag, this.q, this.nod, this.alpha].forEach((v) => v.token++);
  }

  start() {
    this.off?.();
    this.off = engine.onFrame((dt) => this.frame(dt));
  }
  stop() {
    this.off?.();
    this.off = null;
  }

  /** Set the scale and floor line for the current layout. */
  layout(width: number, floorY: number, s: number) {
    this.width = width;
    this.floorY = floorY;
    this.s = s;
    const line = this.parts["floor-line"] as SVGElement;
    line.setAttribute("x1", "0");
    line.setAttribute("x2", String(width));
    line.setAttribute("y1", String(floorY));
    line.setAttribute("y2", String(floorY));
    const ticks = this.parts["floor-ticks"] as SVGElement;
    let d = "";
    for (let x = 0; x < width; x += 36) d += `M${x},${floorY}v7`;
    ticks.innerHTML = `<path d="${d}" fill="none"/>`;
  }

  /** The claw tip for a given wrist position and angle. */
  tipFor(wx: number, wy: number, theta: number) {
    const r = ARM.CL * CLAW_K * this.s;
    return { x: wx - Math.sin(theta * D2R) * r, y: wy + Math.cos(theta * D2R) * r };
  }
  /** The wrist position that puts the claw tip at (tx, ty) for a given angle. */
  wristFor(tx: number, ty: number, theta: number) {
    const r = ARM.CL * CLAW_K * this.s;
    return { x: tx + Math.sin(theta * D2R) * r, y: ty - Math.cos(theta * D2R) * r };
  }
  /** Longest straight-line distance from the shoulder the arm can reach, in px. */
  get maxReach() {
    return (ARM.A + ARM.B0 + ARM.EXT) * this.s;
  }
  get comfyReach() {
    return (ARM.A + ARM.B0) * this.s * 0.96;
  }
  shoulderAt(baseX: number) {
    return { x: baseX, y: this.floorY - ARM.SH * this.s };
  }

  private set(el: SVGElement | SVGElement[], attr: string, v: string) {
    if (Array.isArray(el)) el.forEach((e) => e.setAttribute(attr, v));
    else el.setAttribute(attr, v);
  }

  private frame(dt: number) {
    const { s, floorY } = this;
    const bx = this.baseX.v;
    const P = this.parts;

    // --- target in the mirrored local frame (arm units, y up is negative) ---
    const wxL = (bx - this.hx.v) / s;
    const wyL = (this.hy.v + this.sag.v - floorY) / s;
    const Sx = 0;
    const Sy = -ARM.SH;
    let vx = wxL - Sx;
    let vy = wyL - Sy;
    let d = Math.hypot(vx, vy) || 0.01;

    // The upper arm telescopes out when the target is beyond the folded reach
    const folded = ARM.A + ARM.B0;
    const ext = clamp(d - folded * 0.96, 0, ARM.EXT);
    const B = ARM.B0 + ext;
    const dMin = Math.abs(ARM.A - B) + 2;
    const dMax = ARM.A + B - 0.5;
    const dc = clamp(d, dMin, dMax);
    vx = (vx / d) * dc;
    vy = (vy / d) * dc;
    d = dc;

    // Two-bone IK, elbow up
    const cosG = clamp((ARM.A * ARM.A + d * d - B * B) / (2 * ARM.A * d), -1, 1);
    const phi1 = Math.atan2(vy, vx) - Math.acos(cosG);
    const Ex = Sx + ARM.A * Math.cos(phi1);
    const Ey = Sy + ARM.A * Math.sin(phi1);
    const Wx = Sx + vx;
    const Wy = Sy + vy;
    const phi2 = Math.atan2(Wy - Ey, Wx - Ex);

    // --- to screen ---
    const sx = (lx: number) => bx - lx * s;
    const sy = (ly: number) => floorY + ly * s;
    this.wrist = { x: sx(Wx), y: sy(Wy) };
    this.elbow = { x: sx(Ex), y: sy(Ey) };
    this.tip = this.tipFor(this.wrist.x, this.wrist.y, this.theta.v + this.nod.v);

    // --- the arm group: mirrored so it faces the name ---
    this.set(P.arm, "transform", `translate(${bx},${floorY}) scale(${-s},${s})`);
    this.set(P.arm, "opacity", String(this.alpha.v));
    const roll = (-bx / s) * R2D; // wheels turn as the base rolls
    for (const w of ["wB1", "wB2", "wF1", "wF2"]) {
      (P[w] as SVGElement[]).forEach((el) => {
        const r = Number(el.getAttribute("data-r"));
        el.setAttribute("transform", `rotate(${roll / (r / 34)})`);
      });
    }
    this.set(P.boom, "transform", `translate(${Sx},${Sy}) rotate(${phi1 * R2D})`);
    this.set(P.hex, "transform", `translate(${Sx},${Sy}) rotate(${phi1 * R2D})`);
    this.set(P.upper, "transform", `translate(${Ex},${Ey}) rotate(${phi2 * R2D})`);
    this.set(P.tube, "width", String(ARM.B0 - 150 + ext));
    this.set(P["tube-hi"], "d", `M160,-5 H${ARM.B0 - 10 + ext}`);

    // --- pistons: cylinders pinned to the pedestal bracket, rods pinned to the boom ---
    const ux = Math.cos(phi1);
    const uy = Math.sin(phi1);
    const nx = -uy;
    const ny = ux; // the underside of the boom
    const pins = [
      { id: "pA", p0: { x: -92, y: -170 }, along: 0.36, off: 38 },
      { id: "pB", p0: { x: -92, y: -146 }, along: 0.4, off: 33 },
    ];
    for (const p of pins) {
      const qx = Sx + ux * ARM.A * p.along + nx * p.off;
      const qy = Sy + uy * ARM.A * p.along + ny * p.off;
      const dx = qx - p.p0.x;
      const dy = qy - p.p0.y;
      const L = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx) * R2D;
      const cyl = Math.min(190, Math.max(L - 30, 40)); // the cylinder shrinks if the rod has no room
      const rod = Math.max(L - cyl, 10);
      this.set(P[`${p.id}-cyl`], "transform", `translate(${p.p0.x},${p.p0.y}) rotate(${ang})`);
      (P[`${p.id}-cyl`] as SVGElement).firstElementChild?.setAttribute("width", String(cyl));
      (P[`${p.id}-cyl`] as SVGElement).children[1]?.setAttribute("width", String(cyl));
      this.set(
        P[`${p.id}-rod`],
        "transform",
        `translate(${p.p0.x + Math.cos(ang * D2R) * cyl},${p.p0.y + Math.sin(ang * D2R) * cyl}) rotate(${ang})`
      );
      (P[`${p.id}-rod`] as SVGElement).firstElementChild?.setAttribute("width", String(rod));
      this.set(P[`${p.id}-p0`], "transform", `translate(${p.p0.x},${p.p0.y})`);
      this.set(P[`${p.id}-p1`], "transform", `translate(${qx},${qy})`);
    }

    // --- the claw: the wrist servo and three prongs ---
    const th = this.theta.v + this.nod.v;
    this.set(P.claw, "transform", `translate(${this.wrist.x},${this.wrist.y}) scale(${s * CLAW_K}) rotate(${th})`);
    this.set(P.claw, "opacity", String(this.alpha.v));
    const o = clamp(this.open.v, 0, 1.15);
    const prox = -5 + 38 * o;
    const curl = 30 - 22 * o;
    this.set(P.fL, "transform", `rotate(${prox})`);
    this.set(P.fR, "transform", `rotate(${prox})`);
    this.set(P["fL-d"], "transform", `translate(0,58) rotate(${-curl})`);
    this.set(P["fR-d"], "transform", `translate(0,58) rotate(${-curl})`);
    this.set(P.fC, "transform", `scale(1,${0.8 + 0.12 * (1 - o)}) rotate(${(0.5 - o) * 6})`);
    this.set(P["fC-d"], "transform", `translate(0,58) rotate(${-curl * 0.4})`);

    // --- cables: anchored to the housing and the wrist, drooping and swinging ---
    const c0 = { x: sx(-70), y: sy(-312) };
    const c1 = { x: sx(Ex - ux * 20), y: sy(Ey - uy * 20) };
    const w = { x: this.wrist.x - Math.sin(th * D2R) * -10 * s, y: this.wrist.y - 6 * s };
    const droop = (a: { x: number; y: number }, b: { x: number; y: number }, k: number) => {
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      return len * k;
    };
    const mk = (a: { x: number; y: number }, b: { x: number; y: number }, f: Floppy[], k: number) => {
      const sag = droop(a, b, k);
      f[0].follow(a.x + (b.x - a.x) * 0.3, a.y + (b.y - a.y) * 0.3 + sag, dt);
      f[1].follow(a.x + (b.x - a.x) * 0.72, a.y + (b.y - a.y) * 0.72 + sag * 1.15, dt);
      return `M${a.x},${a.y} C${f[0].x},${f[0].y} ${f[1].x},${f[1].y} ${b.x},${b.y}`;
    };
    this.set(P.cable1, "d", mk(c0, w, this.cableA, 0.2));
    this.set(P.cable2, "d", mk(c1, w, this.cableB, 0.14));

    // --- shadow, "?" bubble, status light ---
    this.set(P.shadow, "transform", `translate(${bx},${floorY + 4}) scale(${s * 1.05},${s})`);
    const q = this.q.v;
    const wob = Math.sin(performance.now() / 140) * 6 * q;
    this.set(
      P.q,
      "transform",
      `translate(${this.wrist.x + 64 * s * 1.2},${this.wrist.y - 78 * s * 1.2}) scale(${s * 1.35 * q}) rotate(${wob})`
    );
    this.set(P.q, "opacity", String(clamp(q * 1.4, 0, 1)));
    this.ledPhase += dt;
  }
}

export { ARM };
