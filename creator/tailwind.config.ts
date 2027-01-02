import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#111111",
        ash: "#656565",
        rule: "#e6e6e6",
        chalk: "#f6f6f6",
      },
      fontFamily: {
        sans: ["Schibsted Grotesk", "sans-serif"],
        display: ["Bodoni Moda", "Georgia", "serif"],
      },
      borderRadius: {
        none: "0",
      },
    },
  },
  plugins: [],
};

export default config;
