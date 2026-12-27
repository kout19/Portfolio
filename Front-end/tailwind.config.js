/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        paper: "#F6F3EE",
        ink: "#1C1917",
        mute: "#6F6A64",
        line: "#E5E0D8",
        violet: "#6D4AFF",
        lilac: "#E6DDF4",
        night: "#16141C",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 18px 40px rgba(40, 32, 24, 0.05)",
      },
      maxWidth: {
        page: "1120px",
      },
    },
  },
  plugins: [],
};
