import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#F4F3FF",
          100: "#ECE9FF",
          500: "#6D5DF6",
          600: "#5B4CE2",
          700: "#4C3CC9",
        },
        ink: {
          950: "#0F172A",
          700: "#334155",
          500: "#64748B",
        },
      },
      boxShadow: {
        card: "0 18px 50px rgba(15, 23, 42, 0.06)",
        soft: "0 8px 24px rgba(109, 93, 246, 0.10)",
      },
      borderRadius: {
        "2xl": "16px",
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
} satisfies Config;
