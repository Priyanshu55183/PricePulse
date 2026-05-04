import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getSearchSuggestions } from "../api/axios";

export default function Navbar() {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const navigate = useNavigate();
  const searchRef = useRef(null);
  const debounceRef = useRef(null);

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
    debounceRef.current = setTimeout(() => {
      fetchSuggestions(value);
    }, 300);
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

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-white shadow-md"
          : "bg-primary-500"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">

          <Link
            to="/"
            className="flex items-center gap-2 flex-shrink-0"
          >
            <div className="flex items-center gap-1">
              <svg
                width="28"
                height="28"
                viewBox="0 0 28 28"
                fill="none"
              >
                <polyline
                  points="2,14 7,14 10,7 13,21 16,10 19,17 22,14 26,14"
                  stroke={isScrolled ? "#1D9E75" : "white"}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
              <span
                className={`text-xl font-bold tracking-tight ${
                  isScrolled ? "text-primary-300" : "text-white"
                }`}
              >
                Price
                <span
                  className={
                    isScrolled ? "text-primary-300" : "text-primary-100"
                  }
                >
                  Pulse
                </span>
              </span>
            </div>
          </Link>

          <div className="flex-1 max-w-2xl" ref={searchRef}>
            <form onSubmit={handleSearch} className="relative">
              <div className="flex items-center bg-white rounded-xl overflow-hidden shadow-sm border border-gray-100">
                <input
                  type="text"
                  value={query}
                  onChange={handleInputChange}
                  onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                  placeholder="Search for phones, laptops, headphones..."
                  className="flex-1 px-4 py-2.5 text-sm text-gray-800 outline-none bg-transparent placeholder-gray-400"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-primary-300 hover:bg-primary-400 transition-colors"
                >
                  <svg
                    className="w-4 h-4 text-white"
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

              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden z-50">
                  {suggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-primary-50 flex items-center gap-2 transition-colors"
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
                </div>
              )}
            </form>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            <Link
              to="/search"
              className={`text-sm font-medium transition-colors hidden sm:block ${
                isScrolled
                  ? "text-gray-600 hover:text-primary-300"
                  : "text-primary-100 hover:text-white"
              }`}
            >
              Explore
            </Link>
            <div
              className={`w-px h-4 hidden sm:block ${
                isScrolled ? "bg-gray-200" : "bg-primary-400"
              }`}
            />
            <div
              className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                isScrolled
                  ? "bg-primary-50 text-primary-400"
                  : "bg-primary-400 text-white"
              }`}
            >
              🇮🇳 India
            </div>
          </div>

        </div>
      </div>
    </nav>
  );
}