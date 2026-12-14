/**
 * A tiny animation engine for the DUM-E intro: values, tweens, springs and waits,
 * all driven by one requestAnimationFrame loop. It has no dependencies so the
 * rig can be tested on its own. Every run can be cancelled instantly (Skip / Replay):
 * cancelled waits and tweens resolve at once, so choreography code just falls through.
 */

export type Ease = (t: number) => number;

/** CSS-style cubic bezier easing. */
export function bezier(x1: number, y1: number, x2: number, y2: number): Ease {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const e = sx(t) - x;
      const d = dx(t);
      if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    return sy(Math.min(Math.max(t, 0), 1));
  };
}

export const ease = {
  linear: ((t: number) => t) as Ease,
  /** Servo-like: firm start, firm brake. */
  snap: bezier(0.55, 0, 0.15, 1),
  inOut: bezier(0.5, 0, 0.2, 1),
  out: bezier(0.22, 1, 0.36, 1),
  /** Overshoots the target and settles back: the cartoon "oops, too far". */
  back: bezier(0.34, 1.56, 0.64, 1),
  /** Pulls back a little before launching: anticipation. */
  anticipate: bezier(0.6, -0.45, 0.3, 1),
};

export class Val {
  v: number;
  /** Bumped whenever a new tween takes over, so the old one stops. */
  token = 0;
  constructor(v = 0) {
    this.v = v;
  }
}

interface Job {
  update(dt: number, now: number): boolean; // returns true when finished
  finish(): void;
}

class Engine {
  private jobs = new Set<Job>();
  private frameSubs = new Set<(dt: number, now: number) => void>();
  private raf = 0;
  private last = 0;
  private running = false;
  /** Everything started before this generation is dead. Bumped on cancelAll(). */
  gen = 0;

  private tick = (now: number) => {
    const dt = Math.min(now - this.last, 50); // never leap after a stalled frame
    this.last = now;
    for (const j of [...this.jobs]) if (j.update(dt, now)) this.jobs.delete(j);
    this.frameSubs.forEach((f) => f(dt, now));
    this.raf = requestAnimationFrame(this.tick);
  };

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }
  add(j: Job) {
    this.jobs.add(j);
    this.start();
  }
  onFrame(f: (dt: number, now: number) => void) {
    this.frameSubs.add(f);
    this.start();
    return () => this.frameSubs.delete(f);
  }
  /** Stop every tween, spring and wait, resolving them immediately. */
  cancelAll() {
    this.gen++;
    this.jobs.forEach((j) => j.finish());
    this.jobs.clear();
  }
}

export const engine = new Engine();

/** Resolve after `ms` of animation time. */
export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    let t = 0;
    engine.add({
      update: (dt) => {
        t += dt;
        if (t >= ms) {
          resolve();
          return true;
        }
        return false;
      },
      finish: resolve,
    });
  });
}

/** Tween a value to `to` over `ms`. A newer tween on the same value replaces this one. */
export function tween(val: Val, to: number, ms: number, e: Ease = ease.inOut): Promise<void> {
  const token = ++val.token;
  const from = val.v;
  if (ms <= 0) {
    val.v = to;
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let t = 0;
    engine.add({
      update: (dt) => {
        if (val.token !== token) {
          resolve();
          return true;
        }
        t += dt;
        const k = Math.min(t / ms, 1);
        val.v = from + (to - from) * e(k);
        if (k >= 1) {
          resolve();
          return true;
        }
        return false;
      },
      finish: () => {
        if (val.token === token) val.v = to;
        resolve();
      },
    });
  });
}

/** Run several tweens at once. */
export const together = (...ps: Promise<void>[]) => Promise.all(ps).then(() => undefined);

/**
 * Pull `val` towards `to` like a spring on a cord. Springs never "finish" on their own;
 * they run until another tween or spring takes over the value. Used for floppy and
 * lagging parts, and for the cursor-tracking claw.
 */
export function spring(val: Val, to: () => number, k = 90, c = 12) {
  const token = ++val.token;
  let vel = 0;
  engine.add({
    update: (dt) => {
      if (val.token !== token) return true;
      const s = dt / 1000;
      vel += (to() - val.v) * k * s;
      vel *= Math.exp(-c * s);
      val.v += vel * s;
      return false;
    },
    finish: () => undefined,
  });
}

/** A one-shot impulse that decays: the value is kicked by `amount`, then rings back to zero. */
export function kick(val: Val, amount: number, k = 260, c = 11): Promise<void> {
  const token = ++val.token;
  let vel = amount * 12;
  return new Promise((resolve) => {
    engine.add({
      update: (dt) => {
        if (val.token !== token) {
          resolve();
          return true;
        }
        const s = dt / 1000;
        vel += (0 - val.v) * k * s;
        vel *= Math.exp(-c * s);
        val.v += vel * s;
        if (Math.abs(val.v) < 0.02 && Math.abs(vel) < 0.2) {
          val.v = 0;
          resolve();
          return true;
        }
        return false;
      },
      finish: () => {
        if (val.token === token) val.v = 0;
        resolve();
      },
    });
  });
}
