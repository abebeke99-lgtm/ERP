/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif"
        ]
      },
      colors: {
        ink: "#0f172a",
        brand: {
          50: "#eff8fd",
          100: "#d8effa",
          200: "#b1e0f5",
          300: "#7fcdee",
          400: "#48b4e4",
          500: "#0B7FC7",
          600: "#0A72B3",
          700: "#085C91",
          800: "#0a4b75",
          900: "#0b3f62",
          950: "#082a41"
        },
        navy: {
          50: "#f4f7fa",
          100: "#e7edf3",
          200: "#ccd8e4",
          300: "#a7b9cc",
          400: "#7b93ac",
          500: "#5d7690",
          600: "#495e75",
          700: "#3c4d60",
          800: "#28394a",
          900: "#152638",
          950: "#0b1826"
        }
      },
      keyframes: {
        "fade-up": { "0%": { opacity: "0", transform: "translateY(14px)" }, "100%": { opacity: "1", transform: "none" } },
        float: { "0%, 100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8px)" } }
      },
      animation: {
        "fade-up": "fade-up 0.6s ease-out both",
        float: "float 6s ease-in-out infinite"
      },
      boxShadow: {
        card: "0 1px 2px 0 rgb(15 23 42 / 0.04), 0 1px 3px 0 rgb(15 23 42 / 0.06)",
        "card-hover": "0 12px 32px -16px rgb(15 23 42 / 0.22)",
        focus: "0 0 0 4px rgb(11 127 199 / 0.15)"
      }
    }
  },
  plugins: []
};
