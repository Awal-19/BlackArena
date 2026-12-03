import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#05070A",
        charcoal: "rgba(14, 18, 24, 0.44)",
        graphite: "rgba(24, 30, 38, 0.46)",
        borderline: "rgba(240, 249, 255, 0.18)",
        alabaster: "#F0F9FF",
        ash: "#CBD5E1",
        gold: {
          DEFAULT: "#DC2626",
          light: "#EF4444",
          muted: "#991B1B",
        },
        crimson: {
          DEFAULT: "#DC2626",
          light: "#EF4444",
          dark: "#991B1B",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-space-grotesk)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;

