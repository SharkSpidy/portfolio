import { badgeBase } from "./intro";

const MONO = '"Spline Sans Mono Variable", ui-monospace, monospace';
const DISPLAY = '"Fraunces Variable", Georgia, serif';
const RING_TEXT = "OPEN FOR FREELANCE WORK • OPEN FOR FREELANCE WORK •";

/** Reads a theme colour (stored as space-separated RGB channels) as a canvas colour. */
function themeColor(name: string): string {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
  return `rgb(${raw.split(/\s+/).join(",")})`;
}

/**
 * Paints the freelance badge (ring, lettering on the circle, JS disc) onto an
 * offscreen canvas. It mirrors the SVG badge in the hero, so the pixel
 * rendering in the loader can hand over to the real thing without a visible seam.
 * `size` is the badge's CSS size at its opening scale; `dpr` the pixel ratio.
 */
export async function createBadgeArt(size: number, dpr: number): Promise<HTMLCanvasElement> {
  // Canvas can only use a web font that is already loaded
  try {
    await Promise.all([
      document.fonts.load(`400 12px ${MONO}`),
      document.fonts.load(`600 40px ${DISPLAY}`),
    ]);
  } catch {
    /* fall back to the system fonts */
  }

  const art = document.createElement("canvas");
  art.width = Math.round(size * dpr);
  art.height = Math.round(size * dpr);
  const ctx = art.getContext("2d")!;
  ctx.scale(dpr, dpr);

  const accent = themeColor("accent");
  const u = size / 200; // one unit of the badge's 200 x 200 SVG space
  const k = size / badgeBase(); // scale from the hero's CSS pixels
  const c = size / 2;

  // The ring
  ctx.strokeStyle = accent;
  ctx.lineWidth = u;
  ctx.beginPath();
  ctx.arc(c, c, 96 * u, 0, Math.PI * 2);
  ctx.stroke();

  // The lettering, set clockwise around a radius-80 circle starting at 9 o'clock
  ctx.fillStyle = accent;
  ctx.font = `400 ${11 * u}px ${MONO}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const advance = 496 / RING_TEXT.length;
  [...RING_TEXT].forEach((ch, i) => {
    const glyph = ctx.measureText(ch).width / u;
    const phi = Math.PI + (i * advance + glyph / 2) / 80;
    ctx.save();
    ctx.translate(c + 80 * u * Math.cos(phi), c + 80 * u * Math.sin(phi));
    ctx.rotate(phi + Math.PI / 2);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  });

  // The disc
  const lg = badgeBase() >= 256;
  const radius = ((lg ? 128 : 112) * k) / 2;
  ctx.fillStyle = themeColor("surface");
  ctx.strokeStyle = themeColor("line");
  ctx.lineWidth = k;
  ctx.beginPath();
  ctx.arc(c, c, radius - k / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // "JS." in the middle of it
  const fontSize = (lg ? 48 : 36) * k;
  ctx.font = `600 ${fontSize}px ${DISPLAY}`;
  ctx.textAlign = "left";
  const js = ctx.measureText("JS").width;
  const dot = ctx.measureText(".").width;
  const x = c - (js + dot) / 2;
  const y = c + fontSize * 0.35;
  ctx.fillStyle = themeColor("fg");
  ctx.fillText("JS", x, y);
  ctx.fillStyle = themeColor("hot");
  ctx.fillText(".", x + js, y);

  return art;
}
