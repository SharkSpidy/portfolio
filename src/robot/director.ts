import { ARM } from "./armArt";
import { ease, kick, spring, together, tween, wait } from "./engine";
import type { Letters } from "./letters";
import type { Rig } from "./rig";

/**
 * Director: the four-act "DUM-E" gag, as a script.
 *
 *  Act 1  Overconfident assembly. The arm rolls in and builds the name at top speed,
 *         swapping two letters (Josehp) and dropping the last one upside-down (Shibn).
 *  Act 2  Proud pause, then the double-take: a slow head tilt, a "?", a closer look, a double blink.
 *  Act 3  The sheepish scramble: a startled recoil, the swap undone, the letter flipped upright,
 *         and a gentle shove along each line so everything sits straight.
 *  Act 4  Relief: a nod, a claw-click, and a settle into the corner while the page fades in.
 *
 * Every step goes through helpers that honour `run.skipped`, so Skip simply fast-forwards
 * to the end of the script with all durations at zero.
 */

export interface Layout {
  W: number;
  H: number;
  floorY: number;
  s: number;
}

export interface Run {
  skipped: boolean;
  cancelled: boolean;
}

export interface Stage {
  rig: Rig;
  letters: Letters;
  layout: Layout;
  /** Line breakdown: first and last letter index of each line. */
  lines: { from: number; to: number }[];
  /** Called at the start of Act 4, when the rest of the hero should appear. */
  onReveal: () => void;
}

/** Where the arm waits when the show is over. */
export function idlePose(rig: Rig, L: Layout) {
  const mobile = L.W < 640;
  const bx = mobile ? L.W * 0.74 : Math.min(L.W - 190 * L.s - 40, L.W * 0.84);
  const sh = L.floorY - ARM.SH * L.s;
  return { bx, wx: bx - 360 * L.s, wy: sh - 470 * L.s, theta: 14 };
}

export async function playIntro(st: Stage, run: Run) {
  const { rig, letters, layout: L, lines } = st;
  const s = L.s;
  const sh = L.floorY - ARM.SH * s;
  // global tempo: scripted durations are authored at 1x and compressed to hit the 6.2s brief
  const K = 0.77;
  const ms = (n: number) => (run.skipped ? 0 : n * K);
  const pause = (n: number) => (run.skipped ? Promise.resolve() : wait(n * K));
  const items = letters.items;

  /** A good place for the base to stand so the arm can reach a wrist position comfortably. */
  const baseFor = (wx: number, wy: number) => {
    const dy = wy - sh;
    const dm = rig.comfyReach * 0.8;
    const dx = Math.sqrt(Math.max(dm * dm - dy * dy, 0));
    return Math.min(Math.max(wx + Math.max(dx, 70 * s), L.W * 0.18), L.W + 120);
  };

  /** Move the claw tip to (tx, ty) with the claw at `theta`, rolling the base to suit. */
  const goTip = (tx: number, ty: number, theta: number, t: number, e = ease.snap, base?: number) => {
    const w = rig.wristFor(tx, ty, theta);
    const bx = base ?? baseFor(w.x, w.y);
    return together(
      tween(rig.hx, w.x, ms(t), e),
      tween(rig.hy, w.y, ms(t), e),
      tween(rig.theta, theta, ms(t), e),
      tween(rig.baseX, bx, ms(t), e)
    );
  };
  const openTo = (v: number, t: number, e = ease.snap) => tween(rig.open, v, ms(t), e);

  const slotTip = (slot: number) => {
    const it = items[slot];
    return { x: it.cx, y: it.cy - letters.gripOffset(it) };
  };
  /** Where a letter's own offsets must be for it to sit in `slot`. */
  const slotOffset = (i: number, slot: number) => ({ x: items[slot].cx - items[i].cx, y: items[slot].cy - items[i].cy });

  const pickTip = (bx: number) => ({ x: bx + 120 * s, y: sh - 40 * s });

  /** Set the letter down in `slot`, leaving the claw free to go. */
  const setDown = (i: number, slot: number, finalRot: number) => {
    const it = items[i];
    letters.release();
    const o = slotOffset(i, slot);
    it.x.v = o.x;
    it.y.v = o.y - 7;
    const drop = tween(it.y, o.y, ms(110), ease.back);
    const turn = tween(it.rot, finalRot, ms(110), ease.out);
    // a little jostle as it lands
    void kick(it.jx, 1.2);
    return together(drop, turn);
  };

  const popIn = (i: number) => {
    const it = items[i];
    it.scale.v = 0.55;
    it.op.v = 1;
    return tween(it.scale, 1, ms(90), ease.back);
  };

  if (run.cancelled) return;

  /* ------------------------------ Act 1 ------------------------------ */
  rig.alpha.v = 1;
  rig.baseX.v = L.W + 300 * s;
  const first = pickTip(L.W * 0.55);
  const w0 = rig.wristFor(first.x, first.y, 0);
  rig.hx.v = L.W + 120;
  rig.hy.v = sh - 300 * s;
  rig.theta.v = 0;
  rig.open.v = 0.9;
  // roll in, eager
  await together(
    tween(rig.baseX, L.W * 0.55, ms(520), ease.out),
    tween(rig.hx, w0.x, ms(520), ease.out),
    tween(rig.hy, w0.y, ms(520), ease.out)
  );

  // which slot each letter ends up in: swap p and h in "Joseph"; "u" goes in crooked and upside-down
  const l1 = lines[0];
  const swapA = l1.to - 1; // p
  const swapB = l1.to; // h
  const lastU = lines[lines.length - 1].to;
  const slotOf = (i: number) => (i === swapA ? swapB : i === swapB ? swapA : i);
  const rotOf = (i: number) => (i === lastU ? 172 : 0);

  const order = items.map((_, i) => i);
  for (const i of order) {
    if (run.cancelled) return;
    const slot = slotOf(i);
    // grab a fresh letter from behind the pedestal
    letters.grab(i);
    void popIn(i);
    await openTo(0.1, 38);
    // carry it over, hard and fast
    const t = slotTip(slot);
    await goTip(t.x, t.y, 0, 108, ease.snap);
    void openTo(0.95, 40);
    void setDown(i, slot, rotOf(i));
    // straight back for the next one
    let nextBase = rig.baseX.v;
    if (i + 1 < order.length) {
      const nt = slotTip(slotOf(i + 1));
      const nw = rig.wristFor(nt.x, nt.y, 0);
      nextBase = baseFor(nw.x, nw.y);
    }
    const np = pickTip(nextBase);
    await goTip(np.x, np.y, 0, 62, ease.inOut, nextBase);
  }

  /* ------------------------------ Act 2 ------------------------------ */
  // proud pull-back: roll away a little, claw slightly open, admiring the work
  const nameRight = Math.max(...items.map((it) => it.cx + it.w / 2));
  const nameTop = Math.min(...items.map((it) => it.cy - it.h / 2));
  const nameMidY = (nameTop + Math.max(...items.map((it) => it.cy + it.h / 2))) / 2;
  const pull = { x: nameRight + 60 * s + 90, y: nameTop - 26 };
  await together(goTip(pull.x, pull.y, 10, 460, ease.out), openTo(0.4, 460, ease.out));
  await pause(520);

  // sudden freeze, then the slow confused head-tilt
  void tween(rig.sag, 0, ms(60));
  await pause(140);
  const tilt = tween(rig.theta, 26, ms(520), ease.inOut);
  await pause(180);
  void tween(rig.q, 1, ms(320), ease.back);
  await tilt;
  await pause(120);

  // lean in for a closer look, still tilted
  const look = { x: items[swapA].cx + 60, y: nameTop - 34 };
  await together(goTip(look.x, look.y, 24, 430, ease.inOut), tween(rig.open, 0.25, ms(300)));
  // double blink: two quick pinches of the claw
  for (let b = 0; b < 2; b++) {
    await openTo(0, 48);
    await openTo(0.42, 62);
  }
  // hydraulic sag and a servo twitch
  void tween(rig.sag, 12, ms(200), ease.out);
  void kick(rig.nod, 4);
  await pause(300);

  /* ------------------------------ Act 3 ------------------------------ */
  // "oh no!": a startled recoil
  void tween(rig.q, 0, ms(160));
  void tween(rig.sag, 0, ms(90));
  void kick(rig.sag, -22);
  await together(
    tween(rig.baseX, rig.baseX.v + 50, ms(100), ease.out),
    tween(rig.hy, rig.hy.v - 26, ms(100), ease.out),
    tween(rig.theta, -8, ms(120), ease.back),
    openTo(1, 90)
  );

  // faster, flustered: unswap the two letters using a parking spot to the right of the line
  const parkX = nameRight + 50;
  const parkSlotY = items[swapB].cy;
  const pa = swapA; // element p currently sits in slot swapB
  const ph = swapB; // element h currently sits in slot swapA
  const park = { x: parkX, y: parkSlotY - letters.gripOffset(items[ph]) };
  const move = async (i: number, from: number, to: { x: number; y: number } | number, finalRot = 0) => {
    const fromTip = slotTip(from);
    await goTip(fromTip.x, fromTip.y, 0, 125, ease.snap);
    letters.grab(i);
    await openTo(0.1, 34);
    const dest = typeof to === "number" ? slotTip(to) : to;
    // lift a hair first so it doesn't scrape the neighbours
    await goTip(dest.x, dest.y, 0, 135, ease.snap);
    void openTo(0.95, 36);
    if (typeof to === "number") await setDown(i, to, finalRot);
    else {
      // parked: stays where it was dropped, with its own offsets
      letters.release();
    }
  };
  await move(ph, swapA, park);
  await move(pa, swapB, swapA);
  // the parked 'h' goes into its proper slot
  await goTip(park.x, park.y, 0, 125, ease.snap);
  letters.grab(ph);
  await openTo(0.1, 34);
  const hs = slotTip(swapB);
  await goTip(hs.x, hs.y, 0, 135, ease.snap);
  void openTo(0.95, 36);
  await setDown(ph, swapB, 0);

  // flip the upside-down letter: pick it up, spin it over in the claw, set it down upright
  {
    const u = lastU;
    const tipU = slotTip(u);
    await goTip(tipU.x, tipU.y - 6, 0, 130, ease.snap);
    // it is stuck on the claw at its crooked angle; take hold of it
    const roll = letters.grab(u, 172);
    await openTo(0.1, 34);
    await goTip(tipU.x, tipU.y - 70 * s - 40, 0, 120, ease.out);
    await tween(roll, 0, ms(300), ease.back);
    await goTip(tipU.x, tipU.y, 0, 120, ease.snap);
    void openTo(0.95, 36);
    await setDown(u, u, 0);
  }

  // a gentle shove with the back of the claw along each line, so everything sits straight
  for (const ln of lines) {
    const first = items[ln.from];
    const last = items[ln.to];
    const y = first.cy + first.h * 0.05;
    const xs = first.cx - first.w * 0.5 - 70 * s - 30;
    const xe = last.cx + last.w * 0.5 + 18;
    await together(goTip(xs, y - 6, -90, 150, ease.out), openTo(0, 80));
    // as the claw passes each letter, it jostles
    const sweep = goTip(xe, y - 6, -90, Math.max(220, (ln.to - ln.from) * 55), ease.inOut);
    for (let k = ln.from; k <= ln.to && !run.skipped; k++) {
      const trigger = items[k].cx - items[k].w * 0.5 - 16;
      const t0 = performance.now();
      while (!run.skipped && rig.tip.x < trigger && performance.now() - t0 < 900) await wait(16);
      void kick(items[k].jx, 3.2);
    }
    await sweep;
  }

  /* ------------------------------ Act 4 ------------------------------ */
  // relief: pull back, nod, click-click
  st.onReveal();
  const home = idlePose(rig, L);
  await together(
    tween(rig.hx, home.wx, ms(650), ease.out),
    tween(rig.hy, home.wy, ms(650), ease.out),
    tween(rig.theta, 0, ms(650), ease.out),
    tween(rig.baseX, home.bx, ms(650), ease.out),
    openTo(0.5, 400)
  );
  for (const d of [11, -4, 8, 0]) await tween(rig.nod, d, ms(110), ease.inOut);
  for (let c = 0; c < 2; c++) {
    await openTo(0.05, 50);
    await openTo(0.55, 70);
  }
  await tween(rig.theta, home.theta, ms(300), ease.out);
}

/** Springs that make the arm breathe and follow the pointer. Returns a function that stops them. */
export function startIdle(rig: Rig, L: Layout, pointer: { x: number; y: number; active: boolean }) {
  const home = idlePose(rig, L);
  const t0 = performance.now();
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
  const look = () => {
    if (!pointer.active) return { dx: 0, dy: 0, a: 0 };
    return {
      dx: clamp((pointer.x - rig.wrist.x) * 0.09, -60, 60),
      dy: clamp((pointer.y - rig.wrist.y) * 0.06, -34, 34),
      a: clamp(Math.atan2(rig.wrist.x - pointer.x, pointer.y - rig.wrist.y) * (180 / Math.PI) * 0.8, -60, 60),
    };
  };
  spring(rig.baseX, () => home.bx + Math.sin((performance.now() - t0) / 2300) * 2.5, 60, 9);
  spring(rig.hx, () => home.wx + look().dx + Math.sin((performance.now() - t0) / 1900) * 5, 50, 8);
  spring(rig.hy, () => home.wy + look().dy + Math.sin((performance.now() - t0) / 1500) * 5, 50, 8);
  spring(rig.theta, () => home.theta + look().a, 70, 8);
  spring(rig.sag, () => Math.sin((performance.now() - t0) / 1100) * 3, 40, 8);
}
