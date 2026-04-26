import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        floor: {
          black: "#090909",
          panel: "#151515",
          panel2: "#1D1A15",
          border: "#2A2A2A",
          gold: "#D4B44A",
          text: "#F5F1E8",
          muted: "#A8A29E",
          danger: "#B91C1C",
          success: "#65A30D"
        }
      },
      boxShadow: {
        command: "0 24px 80px rgba(0, 0, 0, 0.45)"
      },
      fontFamily: {
        command: [
          "Bahnschrift",
          "DIN Condensed",
          "Aptos Display",
          "Arial Narrow",
          "sans-serif"
        ],
        body: ["Aptos", "Segoe UI", "Helvetica Neue", "sans-serif"]
      },
      backgroundImage: {
        "war-grid":
          "linear-gradient(rgba(212,180,74,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(212,180,74,.05) 1px, transparent 1px)"
      }
    }
  },
  plugins: []
};

export default config;
