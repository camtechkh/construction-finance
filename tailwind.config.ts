import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Kantumruy Pro"', "system-ui", "sans-serif"],
      },
      colors: {
        brand: {
          50: "#eef5ff",
          100: "#d9e8ff",
          200: "#bcd7ff",
          300: "#8ebcff",
          400: "#5996ff",
          500: "#3374f5",
          600: "#1d56d8",
          700: "#1743ae",
          800: "#193b8b",
          900: "#12295f",
          950: "#0a1a3d",
        },
        accent: { 400: "#fbbf24", 500: "#f5c518", 600: "#d9a90b" },
      },
      boxShadow: { card: "0 1px 2px rgba(16,24,40,.06), 0 1px 3px rgba(16,24,40,.08)" },
    },
  },
  plugins: [],
};
export default config;
