import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Search from "./pages/Search";
import Product from "./pages/Product";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pathname]);
  return null;
}

function Footer() {
  return (
    <footer className="bg-primary-500 text-primary-100 py-12 px-4 mt-auto">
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
            <p className="text-sm text-primary-100/70 leading-relaxed">
              India's smartest price comparison tool. Compare prices
              across Amazon, Flipkart, Meesho, Myntra and Snapdeal
              instantly.
            </p>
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
                    className="text-sm text-primary-100/70 hover:text-white transition-colors"
                  >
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

        <div className="border-t border-primary-400 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-primary-100/50">
            © 2025 PricePulse. All rights reserved.
          </p>
          <p className="text-xs text-primary-100/50 text-center">
            PricePulse is a price comparison service. We do not sell
            products or process payments. Prices may vary.
          </p>
        </div>
      </div>
    </footer>
  );
}

function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-4">
      <div className="text-8xl mb-6">🔍</div>
      <h1 className="text-4xl font-bold text-gray-800 mb-3">404</h1>
      <p className="text-gray-500 mb-8 max-w-sm">
        Oops! The page you're looking for doesn't exist. Let's get you
        back to comparing prices.
      </p>
      <a
        href="/"
        className="px-6 py-3 bg-primary-300 text-white font-semibold rounded-2xl hover:bg-primary-400 transition-all"
      >
        Back to Home
      </a>
    </div>
  );
}

function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/product/:id" element={<Product />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}