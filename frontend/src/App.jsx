import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import AuthModal from "./components/AuthModal";
import Toast from "./components/Toast";
import Home from "./pages/Home";
import Search from "./pages/Search";
import Product from "./pages/Product";
import Profile from "./pages/Profile";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pathname]);
  return null;
}

function Footer() {
  return (
    <footer className="bg-primary-500 dark:bg-gray-900 text-primary-100 py-12 px-4 mt-auto border-t border-primary-400 dark:border-gray-800">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-10 mb-10">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
                <polyline
                  points="2,14 7,14 10,7 13,21 16,10 19,17 22,14 26,14"
                  stroke="white"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
              <span className="text-white font-bold text-lg">
                PricePulse
              </span>
            </div>
            <p className="text-sm text-primary-100/70 leading-relaxed mb-4">
              India's smartest price comparison tool. Compare prices
              across Amazon, Flipkart, Meesho, Myntra and Snapdeal
              instantly.
            </p>
            <div className="flex items-center gap-2">
              <span className="text-xs bg-white/10 px-3 py-1 rounded-full text-white/70">
                Made for India
              </span>
              <span className="text-xs bg-white/10 px-3 py-1 rounded-full text-white/70">
                Free Forever
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">
              Popular Searches
            </h4>
            <ul className="space-y-2">
              {[
                "Smartphones",
                "Laptops",
                "Headphones",
                "Smart TVs",
                "Tablets",
                "Smartwatches",
              ].map((item) => (
                <li key={item}>
                  <a
                    href={`/search?q=${encodeURIComponent(item.toLowerCase())}`}
                    className="text-sm text-primary-100/70 hover:text-white transition-colors flex items-center gap-1.5 group"
                  >
                    <span className="w-1 h-1 bg-primary-300 rounded-full group-hover:bg-deal transition-colors" />
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">
              Platforms
            </h4>
            <ul className="space-y-2">
              {[
                { name: "Amazon India", emoji: "🛒" },
                { name: "Flipkart", emoji: "🏪" },
                { name: "Meesho", emoji: "🛍️" },
                { name: "Myntra", emoji: "👗" },
                { name: "Snapdeal", emoji: "⚡" },
              ].map((p) => (
                <li
                  key={p.name}
                  className="text-sm text-primary-100/70 flex items-center gap-2"
                >
                  <span>{p.emoji}</span>
                  {p.name}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-primary-400 dark:border-gray-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-primary-100/50">
            2025 PricePulse. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <button
              onClick={() => alert("Coming soon!")}
              className="text-xs text-primary-100/50 hover:text-white transition-colors"
            >
              Privacy Policy
            </button>
            <button
              onClick={() => alert("Coming soon!")}
              className="text-xs text-primary-100/50 hover:text-white transition-colors"
            >
              Terms of Service
            </button>
            <button
              onClick={() => alert("Coming soon!")}
              className="text-xs text-primary-100/50 hover:text-white transition-colors"
            >
              Contact
            </button>
          </div>
          <p className="text-xs text-primary-100/50 text-center">
            Prices may vary. PricePulse is not responsible for third-party pricing.
          </p>
        </div>
      </div>
    </footer>
  );
}

function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-4 bg-gray-50 dark:bg-gray-900">
      <div className="text-8xl mb-6 animate-bounce">🔍</div>
      <h1 className="text-6xl font-bold text-gray-800 dark:text-white mb-3">
        404
      </h1>
      <p className="text-gray-500 dark:text-gray-400 mb-8 max-w-sm text-lg">
        Oops! The page you are looking for does not exist.
      </p>
      <div className="flex gap-3">
        <a
          href="/"
          className="px-6 py-3 bg-primary-300 text-white font-semibold rounded-2xl hover:bg-primary-400 transition-all"
        >
          Back to Home
        </a>
        <a
          href="/search"
          className="px-6 py-3 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-semibold rounded-2xl border border-gray-200 dark:border-gray-700 hover:border-primary-200 transition-all"
        >
          Search Products
        </a>
      </div>
    </div>
  );
}

function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <AuthModal />
      <Toast />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/product/:id" element={<Product />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}