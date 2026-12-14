/**
 * The illustrated DUM-E arm, as SVG markup. Drawing conventions:
 *  - Everything in the "arm" group is drawn facing RIGHT in arm units; the rig mirrors
 *    the group so the arm faces left on screen (towards the name).
 *  - Bones are drawn along their local +x axis from their joint; the rig rotates them.
 *  - The claw and cables live in screen space (outside the mirrored group) so they never flip.
 *  - Moving parts carry data-p="..." so the rig can find and drive them.
 */

export const ARM = {
  SH: 262, // shoulder pivot height above the floor
  A: 410, // lower boom length
  B0: 430, // upper (telescopic) arm length when retracted
  EXT: 170, // how far the upper arm can telescope out
  CL: 172, // wrist joint to fingertips
} as const;

const GOLD = "#e3b23c";
const GOLD_D = "#a97c14";

/** One omni/mecanum wheel. The tyre is static; the roller ring turns as the base rolls. */
function wheel(part: string, x: number, r: number, dark: boolean) {
  const tyre = dark ? "#0c0e12" : "#15181d";
  const rollers = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * 360;
    return `<ellipse cx="0" cy="${-(r - 5)}" rx="${r * 0.15}" ry="${r * 0.26}" transform="rotate(${a}) rotate(35 0 ${-(r - 5)})" fill="${dark ? "#262b33" : "#323943"}"/>`;
  }).join("");
  return `<g transform="translate(${x},${-r})">
    <circle r="${r}" fill="${tyre}"/>
    <g data-p="${part}" data-r="${r}">${rollers}<circle r="${r * 0.52}" fill="${dark ? "#1b1f25" : "#2a3038"}"/>
      <path d="M0,${-r * 0.5}V${r * 0.5}M${-r * 0.5},0H${r * 0.5}" stroke="#0d0f13" stroke-width="3"/></g>
    <circle r="${r * 0.2}" fill="#4a535f"/>
    <circle r="${r}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="2"/>
  </g>`;
}

/** A hydraulic piston: a cylinder pinned at the pedestal and a chrome rod pinned to the boom. */
function piston(id: string) {
  return `<g data-p="${id}">
    <g data-p="${id}-cyl"><rect x="0" y="-11" width="190" height="22" rx="6" fill="url(#gSteel)"/>
      <rect x="0" y="-11" width="190" height="22" rx="6" fill="none" stroke="#0d0f13" stroke-opacity=".7" stroke-width="2"/>
      <rect x="150" y="-13" width="14" height="26" rx="3" fill="#2a3038"/><rect x="40" y="-13" width="9" height="26" rx="3" fill="#2a3038"/></g>
    <g data-p="${id}-rod"><rect x="0" y="-5" width="100" height="10" rx="4" fill="url(#gChrome)"/></g>
    <circle data-p="${id}-p0" r="8" fill="#5a6573" stroke="#0d0f13" stroke-width="2"/>
    <circle data-p="${id}-p1" r="8" fill="#5a6573" stroke="#0d0f13" stroke-width="2"/>
  </g>`;
}

function finger(side: "L" | "R" | "C") {
  const fill = side === "C" ? "url(#gClawDark)" : "url(#gClaw)";
  // proximal segment with a cut-out slot, distal segment with a tapered tip
  return `<g data-p="f${side}">
    <path fill-rule="evenodd" fill="${fill}" stroke="#0d0f13" stroke-width="2" stroke-linejoin="round"
      d="M-9,-4 H9 Q10,-4 10,0 L10,52 Q10,60 0,60 Q-10,60 -10,52 L-10,0 Q-10,-4 -9,-4 Z M-3.5,12 H3.5 V42 H-3.5 Z"/>
    <g data-p="f${side}-d" transform="translate(0,58)">
      <path fill-rule="evenodd" fill="${fill}" stroke="#0d0f13" stroke-width="2" stroke-linejoin="round"
        d="M-9,-4 H9 L7,40 Q6,50 0,56 Q-6,50 -7,40 Z M-2.5,8 H2.5 V30 H-2.5 Z"/>
      <path d="M-6,38 Q0,52 6,38" fill="none" stroke="${side === "C" ? "#2c333c" : "#566170"}" stroke-width="2" stroke-linecap="round"/>
    </g>
    <circle r="6.5" fill="#566170" stroke="#0d0f13" stroke-width="2"/>
  </g>`;
}

export function armMarkup(): string {
  return `
<defs>
  <linearGradient id="gBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6572"/><stop offset=".4" stop-color="#363e48"/><stop offset="1" stop-color="#1b2027"/></linearGradient>
  <linearGradient id="gCyl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1b2027"/><stop offset=".3" stop-color="#58626f"/><stop offset=".55" stop-color="#394149"/><stop offset="1" stop-color="#14181d"/></linearGradient>
  <linearGradient id="gSteel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d99a8"/><stop offset=".45" stop-color="#5b6675"/><stop offset="1" stop-color="#2c333c"/></linearGradient>
  <linearGradient id="gChrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f5f9"/><stop offset=".4" stop-color="#b7c1cd"/><stop offset="1" stop-color="#6c7886"/></linearGradient>
  <linearGradient id="gGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6d36b"/><stop offset=".5" stop-color="${GOLD}"/><stop offset="1" stop-color="${GOLD_D}"/></linearGradient>
  <linearGradient id="gClaw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6b7684"/><stop offset=".5" stop-color="#3d4651"/><stop offset="1" stop-color="#232930"/></linearGradient>
  <linearGradient id="gClawDark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#303843"/><stop offset="1" stop-color="#171b21"/></linearGradient>
  <radialGradient id="gShadow"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
</defs>

<!-- the rail the base rolls on -->
<g data-p="floor"><line data-p="floor-line" stroke="rgb(var(--accent))" stroke-opacity=".38" stroke-width="1.5"/><g data-p="floor-ticks" stroke="rgb(var(--accent))" stroke-opacity=".22"></g></g>
<ellipse data-p="shadow" rx="250" ry="22" fill="url(#gShadow)"/>

<!-- cables (screen space, so they droop downwards whichever way the arm faces) -->
<path data-p="cable1" fill="none" stroke="#080a0d" stroke-width="7" stroke-linecap="round"/>
<path data-p="cable1" data-hi fill="none" stroke="#ffffff" stroke-opacity=".14" stroke-width="2" stroke-linecap="round"/>
<path data-p="cable2" fill="none" stroke="#080a0d" stroke-width="5" stroke-linecap="round"/>
<path data-p="cable2" data-hi fill="none" stroke="#ffffff" stroke-opacity=".12" stroke-width="1.6" stroke-linecap="round"/>

<g data-p="arm" style="filter:drop-shadow(0 0 1.4px rgb(var(--accent)/.7))">
  <!-- back wheels sit behind the chassis -->
  ${wheel("wB1", -92, 30, true)}${wheel("wB2", 92, 30, true)}
  <!-- chassis -->
  <path d="M-205,-44 Q-205,-60 -188,-60 H188 Q205,-60 205,-44 V-52 Q205,-92 180,-92 H-180 Q-205,-92 -205,-52 Z" fill="url(#gBody)" stroke="#0a0c10" stroke-width="3"/>
  <rect x="-200" y="-92" width="400" height="34" rx="14" fill="url(#gBody)" stroke="#0a0c10" stroke-width="3"/>
  <path d="M-190,-84 H190" stroke="#59636f" stroke-opacity=".5" stroke-width="2"/>
  <rect x="-150" y="-76" width="60" height="9" rx="3" fill="#0d0f13"/><rect x="-80" y="-76" width="60" height="9" rx="3" fill="#0d0f13"/>
  <rect x="150" y="-82" width="30" height="16" rx="3" fill="#0d0f13"/><circle cx="165" cy="-74" r="3" fill="rgb(var(--hot))"/>
  ${wheel("wF1", -145, 38, false)}${wheel("wF2", 145, 38, false)}
  <!-- turntable -->
  <ellipse cx="0" cy="-96" rx="118" ry="14" fill="#14181d" stroke="#59636f" stroke-opacity=".5" stroke-width="2"/>
  <ellipse cx="0" cy="-100" rx="106" ry="11" fill="#2a3038"/>
  <!-- pedestal -->
  <rect x="-66" y="-262" width="132" height="168" rx="10" fill="url(#gCyl)" stroke="#0a0c10" stroke-width="3"/>
  <rect x="-66" y="-262" width="132" height="168" rx="10" fill="none" stroke="#59636f" stroke-opacity=".25" stroke-width="2"/>
  <g stroke="#0a0c10" stroke-width="3" stroke-linecap="round">${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M16,${-170 + i * 12}H52"/>`).join("")}</g>
  <path d="M-50,-250V-110" stroke="#0a0c10" stroke-opacity=".6" stroke-width="2"/>
  <!-- shoulder housing, with the bracket the piston cylinders pin to -->
  <rect x="-96" y="-326" width="190" height="124" rx="18" fill="url(#gBody)" stroke="#0a0c10" stroke-width="3"/>
  <rect x="-96" y="-326" width="190" height="24" rx="14" fill="#39414c" opacity=".7"/>
  <rect x="-118" y="-204" width="54" height="92" rx="9" fill="url(#gBody)" stroke="#0a0c10" stroke-width="3"/>
  <path d="M-108,-196V-120" stroke="#59636f" stroke-opacity=".45" stroke-width="2"/>
  <rect x="-60" y="-308" width="36" height="46" rx="6" fill="#14181d" stroke="#0a0c10" stroke-width="2"/>
  <circle cx="0" cy="-262" r="52" fill="#14181d" stroke="#0a0c10" stroke-width="3"/>
  <circle cx="0" cy="-262" r="46" fill="url(#gCyl)"/>

  ${piston("pA")}${piston("pB")}

  <!-- lower boom -->
  <g data-p="boom">
    <path d="M0,-30 L410,-21 Q422,-21 422,-9 V9 Q422,21 410,21 L0,30 Q-22,30 -22,8 V-8 Q-22,-30 0,-30 Z" fill="url(#gBody)" stroke="#0a0c10" stroke-width="3" stroke-linejoin="round"/>
    <path d="M24,-21 L396,-14" stroke="#7f8b99" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>
    <path d="M70,6 H370" stroke="#0a0c10" stroke-opacity=".6" stroke-width="2"/>
    <rect x="132" y="22" width="52" height="16" rx="5" fill="#2a3038" stroke="#0a0c10" stroke-width="2"/>
    <rect x="236" y="-12" width="10" height="24" rx="3" fill="#0a0c10" opacity=".7"/><rect x="262" y="-12" width="10" height="24" rx="3" fill="#0a0c10" opacity=".7"/>
    <circle cx="410" cy="0" r="34" fill="#14181d" stroke="#0a0c10" stroke-width="3"/>
  </g>
  <!-- shoulder pivot with the signature gold hex cap, which turns with the shoulder -->
  <g data-p="hex">
    <polygon points="38,0 19,33 -19,33 -38,0 -19,-33 19,-33" fill="url(#gGold)" stroke="#6b4a08" stroke-width="3" stroke-linejoin="round"/>
    <polygon points="30,0 15,26 -15,26 -30,0 -15,-26 15,-26" fill="none" stroke="#fff6cf" stroke-opacity=".55" stroke-width="2.5"/>
    <circle r="11" fill="#6b4a08"/><circle r="6" fill="#e9c35a"/>
  </g>

  <!-- upper arm: a sleeve with a telescoping inner tube -->
  <g data-p="upper">
    <rect x="-52" y="-24" width="52" height="48" rx="10" fill="url(#gBody)" stroke="#0a0c10" stroke-width="3"/>
    <rect x="0" y="-19" width="270" height="38" rx="8" fill="url(#gBody)" stroke="#0a0c10" stroke-width="3"/>
    <path d="M10,-11 H260" stroke="#7f8b99" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>
    <rect x="262" y="-23" width="16" height="46" rx="4" fill="#2a3038" stroke="#0a0c10" stroke-width="2"/>
    <rect data-p="tube" x="150" y="-12" width="280" height="24" rx="6" fill="url(#gCyl)" stroke="#0a0c10" stroke-width="3"/>
    <path data-p="tube-hi" d="M160,-5 H420" stroke="#9aa6b4" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>
    <circle r="29" fill="#14181d" stroke="#0a0c10" stroke-width="3"/><circle r="9" fill="#59636f"/>
  </g>
</g>

<!-- the head: wrist servo and the three-prong claw (screen space; the rig scales and rotates it) -->
<g data-p="claw" style="filter:drop-shadow(0 0 1.4px rgb(var(--accent)/.7))">
  <rect x="-33" y="-20" width="66" height="64" rx="16" fill="url(#gBody)" stroke="#0a0c10" stroke-width="3"/>
  <path d="M-24,-10 Q0,-16 24,-10" fill="none" stroke="#7f8b99" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>
  <rect x="-33" y="12" width="66" height="7" fill="url(#gGold)" stroke="#6b4a08" stroke-width="1.5"/>
  <circle class="dume-led" cx="0" cy="31" r="4.5" fill="rgb(var(--hot))"/>
  <path d="M-26,44 H26 L32,82 H-32 Z" fill="url(#gClawDark)" stroke="#0a0c10" stroke-width="3" stroke-linejoin="round"/>
  <g transform="translate(0,80)">${finger("C")}</g>
  <g data-p="fL-wrap" transform="translate(-24,80)">${finger("L")}</g>
  <g data-p="fR-wrap" transform="translate(24,80) scale(-1,1)">${finger("R")}</g>
  <rect x="-33" y="-20" width="66" height="64" rx="16" fill="none" stroke="#fff" stroke-opacity=".06" stroke-width="2"/>
</g>

<!-- the "?" the arm gets when it spots its mistake -->
<g data-p="q" opacity="0"><circle r="30" fill="rgb(var(--surface))" stroke="rgb(var(--hot))" stroke-width="3"/>
  <text y="14" text-anchor="middle" font-size="42" font-weight="700" fill="rgb(var(--hot))" style="font-family:'Fraunces Variable',Georgia,serif">?</text>
  <path d="M-46,-26 L-60,-36 M46,-26 L60,-36 M0,-44 V-60" stroke="rgb(var(--hot))" stroke-width="3" stroke-linecap="round"/></g>
`;
}
