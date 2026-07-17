/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Uber-style: black accent on white.
        brand: {
          DEFAULT: "#000000",
          dark: "#262626",
        },
      },
    },
  },
  plugins: [],
};
