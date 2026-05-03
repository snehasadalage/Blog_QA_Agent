import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#0A0A0A",
        surface: "#141414",
        "surface-2": "#1A1A1A",
        "surface-3": "#202020",
        border: "#262626",
        "border-strong": "#333333",
        muted: "#7A7A7A",
        "muted-2": "#9A9A9A",
        ink: "#EDEDED",
        accent: "#7C5CFF",
        "accent-soft": "#5B3FE8",
        ok: "#3FB950",
        warn: "#E6A23C",
        bad: "#F85149",
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "ui-sans-serif", "system-ui"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "SFMono-Regular"],
      },
      letterSpacing: {
        widest2: "0.18em",
      },
      boxShadow: {
        card: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 0 0 1px rgba(255,255,255,0.04)",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        shimmer: "shimmer 2.4s linear infinite",
      },
    },
  },
  plugins: [],
};
export default config;
