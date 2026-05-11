import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { getSearchSuggestions } from "../api/axios";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "./ThemeToggle";
import toast from "react-hot-toast";

const NAV_LINKS = [
  { label: "Home", path: "/" },
  { label: "Explore", path: "/search" },
];

function UserMenu({ user, signout, navigate }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : user?.email?.[0]?.toUpperCase() || "U";

  return (
    <div className="relative" ref={ref}>
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 focus:outline-none"
      >
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-300 to-primary-200 flex items-center justify-center text-white text-xs font-bold shadow-md">
          {initials}
        </div>
        <span className="text-sm font-medium text-white hidden sm:block max-w-24 truncate">
          {user?.name || "Profile"}
        </span>
        <motion.svg
          animate={{ rotate: open ? 180 : 0 }}
          className="w-3 h-3 text-white/70 hidden sm:block"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </motion.svg>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 w-52 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden z-50"
          >
            <div className="px-4 py-3 border-b border-gray-50 dark:border-gray-700">
              <p className="text-sm font-semibold text-gray-800 dark:text-white truncate">
                {user?.name || "User"}
              </p>
              <p className="text-xs text-gray-400 truncate">{user?.email}</p>
            </div>

            {[
              {
                label: "My Profile",
                icon: "👤",
                onClick: () => {
                  navigate("/profile");
                  setOpen(false);
                },
              },
              {
                label: "Price Alerts",
                icon: "🔔",
                onClick: () => {
                  navigate("/profile?tab=alerts");
                  setOpen(false);
                },
              },
              {
                label: "Search History",
                icon: "🕒",
                onClick: () => {
                  navigate("/profile?tab=history");
                  setOpen(false);
                },
              },
            ].map((item) => (
              <button
                key={item.label}
                onClick={item.onClick}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <span>{item.icon}</span>
                {item.label}
              </button>
            ))}

            <div className="border-t border-gray-50 dark:border-gray-700">
              <button
                onClick={() => {
                  signout();
                  toast.success("Signed out successfully");
                  setOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              >
                <span>🚪</span>
                Sign Out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Navbar() {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const searchRef = useRef(null);
  const debounceRef = useRef(null);
  const { theme } = useTheme();
  const { user, openAuth, signout } = useAuth();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const fetchSuggestions = async (value) => {
    if (value.length < 2) {
      setSuggestions([]);
      return;
    }
    try {
      const data = await getSearchSuggestions(value);
      setSuggestions(data.suggestions || []);
      setShowSuggestions(true);
    } catch {
      setSuggestions([]);
    }
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setQuery(value);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchSuggestions(value), 300);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setShowSuggestions(false);
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  const handleSuggestionClick = (suggestion) => {
    setQuery(suggestion);
    setShowSuggestions(false);
    navigate(`/search?q=${encodeURIComponent(suggestion)}`);
  };

  const isActive = (path) => location.pathname === path;

  return (
    <>
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ type: "spring", damping: 20, stiffness: 200 }}
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          isScrolled
            ? "bg-white dark:bg-gray-900 shadow-md"
            : "bg-primary-500"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-3">

            <Link to="/" className="flex items-center gap-2 flex-shrink-0">
              <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
                <polyline
                  points="2,14 7,14 10,7 13,21 16,10 19,17 22,14 26,14"
                  stroke={
                    isScrolled
                      ? theme === "dark"
                        ? "#1D9E75"
                        : "#1D9E75"
                      : "white"
                  }
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
              <span
                className={`text-lg font-bold tracking-tight ${
                  isScrolled
                    ? "text-primary-300 dark:text-primary-200"
                    : "text-white"
                }`}
              >
                Price
                <span
                  className={
                    isScrolled
                      ? "text-primary-400 dark:text-primary-300"
                      : "text-primary-100"
                  }
                >
                  Pulse
                </span>
              </span>
            </Link>

            <div className="flex-1 max-w-xl hidden sm:block" ref={searchRef}>
              <form onSubmit={handleSearch} className="relative">
                <div
                  className={`flex items-center rounded-xl overflow-hidden transition-all duration-200 ${
                    isScrolled
                      ? "bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                      : "bg-white/15 backdrop-blur-sm border border-white/20 focus-within:bg-white/25"
                  }`}
                >
                  <span className="pl-3 text-white/60">
                    <svg
                      className={`w-4 h-4 ${
                        isScrolled ? "text-gray-400" : "text-white/60"
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
                      />
                    </svg>
                  </span>
                  <input
                    type="text"
                    value={query}
                    onChange={handleInputChange}
                    onFocus={() =>
                      suggestions.length > 0 && setShowSuggestions(true)
                    }
                    placeholder="Search phones, laptops..."
                    className={`flex-1 px-3 py-2.5 text-sm outline-none bg-transparent ${
                      isScrolled
                        ? "text-gray-800 dark:text-white placeholder-gray-400"
                        : "text-white placeholder-white/60"
                    }`}
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className={`pr-2 ${
                        isScrolled ? "text-gray-400" : "text-white/60"
                      } hover:opacity-100`}
                    >
                      ✕
                    </button>
                  )}
                  <button
                    type="submit"
                    className={`px-3 py-2.5 transition-colors ${
                      isScrolled
                        ? "bg-primary-300 hover:bg-primary-400 text-white"
                        : "bg-white/20 hover:bg-white/30 text-white"
                    }`}
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2.5}
                        d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
                      />
                    </svg>
                  </button>
                </div>

                <AnimatePresence>
                  {showSuggestions && suggestions.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-100 dark:border-gray-700 overflow-hidden z-50"
                    >
                      {suggestions.map((suggestion, index) => (
                        <button
                          key={index}
                          onClick={() => handleSuggestionClick(suggestion)}
                          className="w-full text-left px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-primary-50 dark:hover:bg-gray-700 flex items-center gap-2 transition-colors"
                        >
                          <svg
                            className="w-3.5 h-3.5 text-gray-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
                            />
                          </svg>
                          {suggestion}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </form>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`text-sm font-medium transition-colors hidden lg:block px-3 py-1.5 rounded-lg ${
                    isActive(link.path)
                      ? isScrolled
                        ? "bg-primary-50 dark:bg-primary-900/30 text-primary-300"
                        : "bg-white/20 text-white"
                      : isScrolled
                      ? "text-gray-600 dark:text-gray-300 hover:text-primary-300"
                      : "text-white/80 hover:text-white hover:bg-white/10"
                  }`}
                >
                  {link.label}
                </Link>
              ))}

              <ThemeToggle />

              {user ? (
                <UserMenu
                  user={user}
                  signout={signout}
                  navigate={navigate}
                />
              ) : (
                <div className="flex items-center gap-2">
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => openAuth("signin")}
                    className={`text-sm font-medium px-3 py-1.5 rounded-lg transition-all hidden sm:block ${
                      isScrolled
                        ? "text-gray-600 dark:text-gray-300 hover:text-primary-300"
                        : "text-white/80 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    Sign In
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => openAuth("signup")}
                    className={`text-sm font-semibold px-4 py-1.5 rounded-lg transition-all ${
                      isScrolled
                        ? "bg-primary-300 text-white hover:bg-primary-400"
                        : "bg-white text-primary-400 hover:bg-primary-50"
                    }`}
                  >
                    Sign Up
                  </motion.button>
                </div>
              )}

              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className={`sm:hidden p-2 rounded-lg ${
                  isScrolled
                    ? "text-gray-600 dark:text-gray-300"
                    : "text-white"
                }`}
              >
                <motion.div
                  animate={mobileMenuOpen ? "open" : "closed"}
                  className="w-5 h-4 flex flex-col justify-between"
                >
                  <motion.span
                    variants={{
                      closed: { rotate: 0, y: 0 },
                      open: { rotate: 45, y: 8 },
                    }}
                    className="block w-full h-0.5 bg-current rounded-full origin-center transition-all"
                  />
                  <motion.span
                    variants={{
                      closed: { opacity: 1 },
                      open: { opacity: 0 },
                    }}
                    className="block w-full h-0.5 bg-current rounded-full"
                  />
                  <motion.span
                    variants={{
                      closed: { rotate: 0, y: 0 },
                      open: { rotate: -45, y: -8 },
                    }}
                    className="block w-full h-0.5 bg-current rounded-full origin-center transition-all"
                  />
                </motion.div>
              </button>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className={`sm:hidden border-t overflow-hidden ${
                isScrolled
                  ? "bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800"
                  : "bg-primary-500 border-primary-400"
              }`}
            >
              <div className="px-4 py-3 space-y-2">
                <form onSubmit={handleSearch} className="mb-3">
                  <div className="flex items-center bg-white/15 dark:bg-gray-800 rounded-xl overflow-hidden border border-white/20 dark:border-gray-700">
                    <input
                      type="text"
                      value={query}
                      onChange={handleInputChange}
                      placeholder="Search products..."
                      className="flex-1 px-3 py-2.5 text-sm outline-none bg-transparent text-white dark:text-white placeholder-white/60"
                    />
                    <button
                      type="submit"
                      className="px-3 py-2.5 bg-white/20 text-white"
                    >
                      🔍
                    </button>
                  </div>
                </form>

                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`block py-2.5 px-3 rounded-xl text-sm font-medium transition-colors ${
                      isScrolled
                        ? "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                        : "text-white hover:bg-white/10"
                    }`}
                  >
                    {link.label}
                  </Link>
                ))}

                {!user && (
                  <div className="flex gap-2 pt-2">
                    <button
                      onClick={() => openAuth("signin")}
                      className="flex-1 py-2.5 text-sm font-medium border border-white/30 text-white rounded-xl hover:bg-white/10 transition-all"
                    >
                      Sign In
                    </button>
                    <button
                      onClick={() => openAuth("signup")}
                      className="flex-1 py-2.5 text-sm font-semibold bg-white text-primary-400 rounded-xl hover:bg-primary-50 transition-all"
                    >
                      Sign Up
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>
    </>
  );
}