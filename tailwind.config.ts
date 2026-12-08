import type { Config } from "tailwindcss";

// Colors are CSS variables (see index.css) so one set of class names
// serves both the dark default and the light theme.
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: token("bg"),
        surface: token("surface"),
        line: token("line"),
        fg: token("fg"),
        muted: token("muted"),
        accent: token("accent"),
        "on-accent": token("on-accent"),
        hot: token("hot"),
      },
      fontFamily: {
        // Self-hosted via @fontsource (imported in main.tsx)
        display: ['"Fraunces Variable"', "Georgia", "serif"],
        sans: ['"Gabarito Variable"', "system-ui", "sans-serif"],
        mono: ['"Spline Sans Mono Variable"', "ui-monospace", "monospace"],
      },
      // One easing curve for every transition so the whole site moves the same way
      transitionTimingFunction: {
        DEFAULT: "cubic-bezier(0.22, 1, 0.36, 1)",
        smooth: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      transitionDuration: {
        DEFAULT: "350ms",
      },
      letterSpacing: {
        widest2: "0.22em",
      },
      keyframes: {
        spinSlow: { to: { transform: "rotate(360deg)" } },
        blink: { "50%": { opacity: "0" } },
        drift: {
          "0%": { transform: "translate3d(0,0,0) scale(1)" },
          "100%": { transform: "translate3d(36px,-22px,0) scale(1.08)" },
        },
        floaty: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
      },
      animation: {
        "spin-slow": "spinSlow 28s linear infinite",
        blink: "blink 1.1s steps(1) infinite",
        floaty: "floaty 5s ease-in-out infinite",
        drift: "drift 14s ease-in-out infinite alternate",
      },
    },
  },
  plugins: [],
} satisfies Config;
