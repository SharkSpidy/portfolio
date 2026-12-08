/**
 * Pixel-by-pixel generation. The image appears as a coarse mosaic of big
 * square pixels that pop in one by one, then is refined level after level
 * (each level halves the pixel size) until it snaps to the true image.
 */
export interface PixelLevel {
  /** Pixel size in CSS px. */
  cell: number;
  /** How long this level takes to fill in, in ms. */
  ms: number;
}

export interface PixelRun {
  done: Promise<void>;
  cancel: () => void;
}

interface Grid {
  small: HTMLCanvasElement;
  alpha: Uint8ClampedArray;
  n: number;
  cellDev: number;
}

function buildGrid(art: HTMLCanvasElement, cellDev: number, dpr: number): Grid {
  const n = Math.ceil(art.width / cellDev);
  const small = document.createElement("canvas");
  small.width = n;
  small.height = n;
  const sctx = small.getContext("2d", { willReadFrequently: true })!;
  sctx.imageSmoothingEnabled = true;
  sctx.imageSmoothingQuality = "high";
  // Averaging the badge down to n x n gives each mosaic pixel its colour
  sctx.drawImage(art, 0, 0, art.width / cellDev, art.height / cellDev);
  const image = sctx.getImageData(0, 0, n, n);
  const data = image.data;
  // Thin lines average down to a faint tint in big cells; boost coarse levels so they read clearly
  const boost = cellDev / dpr >= 16 ? 3.2 : cellDev / dpr >= 8 ? 2.4 : cellDev / dpr >= 4 ? 1.6 : 1.15;
  const alpha = new Uint8ClampedArray(n * n);
  for (let i = 0; i < alpha.length; i++) {
    data[i * 4 + 3] = Math.min(255, data[i * 4 + 3] * boost);
    alpha[i] = data[i * 4 + 3];
  }
  sctx.putImageData(image, 0, 0);
  return { small, alpha, n, cellDev };
}

export function pixelReveal(
  target: HTMLCanvasElement,
  art: HTMLCanvasElement,
  levels: PixelLevel[],
  dpr: number,
  onLevel?: (cell: number) => void
): PixelRun {
  const ctx = target.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  let raf = 0;
  let cancelled = false;

  const done = new Promise<void>((resolve) => {
    const finish = () => {
      // Snap to the crisp image
      ctx.clearRect(0, 0, target.width, target.height);
      ctx.drawImage(art, 0, 0);
      resolve();
    };

    let prev: Grid | null = null;
    let li = 0;

    const startLevel = () => {
      if (cancelled) return;
      if (li >= levels.length) return finish();
      const level = levels[li++];
      const grid = buildGrid(art, Math.max(1, Math.round(level.cell * dpr)), dpr);
      const { n, cellDev, alpha } = grid;
      onLevel?.(level.cell);

      // Which cells need to change: those with content now, or that held content before
      const mid = n / 2;
      const maxDist = Math.hypot(mid, mid);
      const todo: { gx: number; gy: number; key: number }[] = [];
      for (let gy = 0; gy < n; gy++) {
        for (let gx = 0; gx < n; gx++) {
          let active = alpha[gy * n + gx] > 3;
          if (!active && prev) {
            const px = Math.floor(((gx + 0.5) * cellDev) / prev.cellDev);
            const py = Math.floor(((gy + 0.5) * cellDev) / prev.cellDev);
            active = prev.alpha[py * prev.n + px] > 3;
          }
          if (!active) continue;
          // Mostly random, nudged to grow from the centre outwards
          const dist = Math.hypot(gx - mid, gy - mid) / maxDist;
          todo.push({ gx, gy, key: dist * 0.45 + Math.random() * 0.55 });
        }
      }
      todo.sort((a, b) => a.key - b.key);

      const t0 = performance.now();
      let drawn = 0;
      const frame = (now: number) => {
        if (cancelled) return;
        const t = Math.min((now - t0) / level.ms, 1);
        const eased = t * t * (3 - 2 * t); // smoothstep: gentle start, gentle end
        const upTo = Math.floor(eased * todo.length);
        for (; drawn < upTo; drawn++) {
          const { gx, gy } = todo[drawn];
          const x = gx * cellDev;
          const y = gy * cellDev;
          ctx.clearRect(x, y, cellDev, cellDev);
          ctx.drawImage(grid.small, gx, gy, 1, 1, x, y, cellDev, cellDev);
        }
        if (t < 1) raf = requestAnimationFrame(frame);
        else {
          prev = grid;
          startLevel();
        }
      };
      raf = requestAnimationFrame(frame);
    };
    startLevel();
  });

  return {
    done,
    cancel: () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    },
  };
}
