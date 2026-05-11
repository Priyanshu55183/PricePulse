import { motion } from "framer-motion";
import { useTheme } from "../context/ThemeContext";

export default function ThemeToggle({ className = "" }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <motion.button
      onClick={toggleTheme}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className={`relative w-14 h-7 rounded-full transition-all duration-300 focus:outline-none ${
        isDark
          ? "bg-primary-300 shadow-lg shadow-primary-300/30"
          : "bg-gray-200"
      } ${className}`}
      aria-label="Toggle theme"
    >
      <motion.div
        animate={{ x: isDark ? 28 : 2 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        className="absolute top-1 w-5 h-5 rounded-full bg-white shadow-md flex items-center justify-center"
      >
        <span className="text-xs">
          {isDark ? "🌙" : "☀️"}
        </span>
      </motion.div>

      <span className="sr-only">
        {isDark ? "Switch to light mode" : "Switch to dark mode"}
      </span>
    </motion.button>
  );
}