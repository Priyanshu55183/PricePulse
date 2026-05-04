export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  "#E1F5EE",
          100: "#9FE1CB",
          200: "#5DCAA5",
          300: "#1D9E75",
          400: "#0F6E56",
          500: "#085041",
          600: "#04342C",
        },
        deal: {
          light: "#FAEEDA",
          DEFAULT: "#EF9F27",
          dark: "#BA7517",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
}