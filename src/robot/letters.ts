import { Val } from "./engine";
import type { Rig } from "./rig";

const D2R = Math.PI / 180;

/** One letter of the name: a real DOM element the arm picks up, carries and sets down. */
export interface LetterItem {
  el: HTMLElement;
  /** Natural centre and size, in stage pixels (the hero section's coordinates). */
  cx: number;
  cy: number;
  w: number;
  h: number;
  /** Offsets from the natural spot. */
  x: Val;
  y: Val;
  rot: Val;
  scale: Val;
  op: Val;
  /** An extra push (px) used for the nudges and jostles. */
  jx: Val;
}

/**
 * Letters: owns the letter elements and writes their transforms every frame.
 * While a letter is held it is glued to the claw tip, so it can never drift away from the arm.
 */
export class Letters {
  items: LetterItem[];
  /** Which letter the claw is holding, and a rotation (degrees) the letter has within the claw. */
  held: { i: number; roll: Val } | null = null;

  constructor(els: HTMLElement[]) {
    this.items = els.map((el) => ({
      el,
      cx: 0,
      cy: 0,
      w: 0,
      h: 0,
      x: new Val(),
      y: new Val(),
      rot: new Val(),
      scale: new Val(1),
      op: new Val(0),
      jx: new Val(),
    }));
  }

  /** Measure natural positions with every transform switched off. */
  measure(stage: HTMLElement) {
    const origin = stage.getBoundingClientRect();
    for (const it of this.items) {
      const prev = it.el.style.transform;
      it.el.style.transform = "none";
      const r = it.el.getBoundingClientRect();
      it.el.style.transform = prev;
      it.cx = r.left + r.width / 2 - origin.left;
      it.cy = r.top + r.height / 2 - origin.top;
      it.w = r.width;
      it.h = r.height;
    }
  }

  /** Put the letter in the claw. Its pose in the claw is kept, so a letter picked up crooked stays crooked. */
  grab(i: number, roll = 0) {
    this.held = { i, roll: new Val(roll) };
    return this.held.roll;
  }

  /** Let go: the letter keeps the pose it had, as offsets, ready to fall into place. */
  release() {
    if (!this.held) return;
    const it = this.items[this.held.i];
    // freeze the held pose into the letter's own values
    it.x.v = this.lastHeld.x;
    it.y.v = this.lastHeld.y;
    it.rot.v = this.lastHeld.rot;
    this.held = null;
  }

  private lastHeld = { x: 0, y: 0, rot: 0 };

  /** Where the claw grips: a little below the letter's top edge. */
  gripOffset(it: LetterItem) {
    return it.h * 0.36;
  }

  apply(rig: Rig) {
    for (let k = 0; k < this.items.length; k++) {
      const it = this.items[k];
      let x = it.x.v;
      let y = it.y.v;
      let rot = it.rot.v;
      if (this.held && this.held.i === k) {
        const th = rig.theta.v + rig.nod.v;
        const g = this.gripOffset(it);
        // the letter hangs from the claw tip, along the claw's axis
        const cx = rig.tip.x - Math.sin(th * D2R) * g;
        const cy = rig.tip.y + Math.cos(th * D2R) * g;
        x = cx - it.cx;
        y = cy - it.cy;
        rot = th + this.held.roll.v;
        this.lastHeld = { x, y, rot };
      }
      it.el.style.transform = `translate(${x + it.jx.v}px,${y}px) rotate(${rot}deg) scale(${it.scale.v})`;
      it.el.style.opacity = String(it.op.v);
    }
  }
}
