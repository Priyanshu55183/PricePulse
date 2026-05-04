import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getTrending } from "../api/axios";
import ProductCard from "../components/ProductCard";

const CATEGORIES = [
  { label: "Smartphones", emoji: "📱", query: "smartphone" },
  { label: "Laptops", emoji: "💻", query: "laptop" },
  { label: "Headphones", emoji: "🎧", query: "headphones" },
  { label: "Televisions", emoji: "📺", query: "television" },
  { label: "Cameras", emoji: "📷", query: "camera" },
  { label: "Tablets", emoji: "📟", query: "tablet" },
  { label: "Smartwatches", emoji: "⌚", query: "smartwatch" },
  { label: "Speakers", emoji: "🔊", query: "bluetooth speaker" },
];

const PLATFORMS = [
  { name: "Amazon", emoji: "🛒", color: "bg-amber-50 border-amber-200 text-amber-700" },
  { name: "Flipkart", emoji: "🏪", color: "bg-blue-50 border-blue-200 text-blue-700" },
  { name: "Meesho", emoji: "🛍️", color: "bg-pink-50 border-pink-200 text-pink-700" },
  { name: "Myntra", emoji: "👗", color: "bg-rose-50 border-rose-200 text-rose-700" },
  { name: "Snapdeal", emoji: "⚡", color: "bg-red-50 border-red-200 text-red-700" },
];

const STATS = [
  { value: "5+", label: "Platforms Compared" },
  { value: "1M+", label: "Products Tracked" },
  { value: "₹500", label: "Avg. Savings Per Buy" },
  { value: "Real-time", label: "Price Updates" },
];

function HeroSection({ query, setQuery, onSearch }) {
  return (
    <section className="relative bg-gradient-to-br from-primary-500 via-primary-400 to-primary-300 pt-32 pb-20 px-4 overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-10 right-10 w-64 h-64 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-black/5 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-4xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm text-white text-sm px-4 py-1.5 rounded-full mb-6 border border-white/20">
          <span className="w-2 h-2 bg-deal rounded-full animate-pulse" />
          Live prices from 5 platforms
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-4 leading-tight">
          Find the{" "}
          <span className="text-primary-100 underline decoration-deal decoration-4 underline-offset-4">
            best price
          </span>{" "}
          <br className="hidden sm:block" />
          across every store
        </h1>

        <p className="text-primary-100 text-lg mb-10 max-w-xl mx-auto leading-relaxed">
          Compare prices on Amazon, Flipkart, Meesho, Myntra and Snapdeal
          in one search. Never overpay again.
        </p>

        <form
          onSubmit={onSearch}
          className="flex gap-2 max-w-2xl mx-auto mb-6"
        >
          <div className="flex-1 flex items-center bg-white rounded-2xl shadow-xl overflow-hidden border border-white/20">
            <span className="pl-4 text-gray-400">
              <svg
                className="w-5 h-5"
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
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Try "Sony WH-1000XM5" or "iPhone 15"'
              className="flex-1 px-3 py-4 text-gray-800 outline-none text-base placeholder-gray-400 bg-transparent"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-4 bg-deal hover:bg-deal-dark text-white font-semibold rounded-2xl shadow-xl transition-all duration-200 hover:scale-105 whitespace-nowrap"
          >
            Compare Prices
          </button>
        </form>

        <p className="text-primary-100/70 text-sm">
          Popular: Sony WH-1000XM5 · iPhone 15 · Samsung Galaxy S24 · MacBook Air
        </p>
      </div>
    </section>
  );
}

function StatsSection() {
  return (
    <section className="bg-white border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          {STATS.map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="text-2xl sm:text-3xl font-bold text-primary-300">
                {stat.value}
              </p>
              <p className="text-sm text-gray-500 mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CategoriesSection({ onCategoryClick }) {
  return (
    <section className="max-w-7xl mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800">
          Browse by Category
        </h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.label}
            onClick={() => onCategoryClick(cat.query)}
            className="flex flex-col items-center gap-2 p-4 bg-white rounded-2xl border border-gray-100 hover:border-primary-200 hover:shadow-md transition-all duration-200 group"
          >
            <span className="text-3xl group-hover:scale-110 transition-transform duration-200">
              {cat.emoji}
            </span>
            <span className="text-xs font-medium text-gray-600 group-hover:text-primary-400 text-center">
              {cat.label}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function PlatformsSection() {
  return (
    <section className="bg-white border-y border-gray-100 py-10">
      <div className="max-w-7xl mx-auto px-4">
        <p className="text-center text-sm font-medium text-gray-400 mb-6 uppercase tracking-wider">
          Comparing prices across
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {PLATFORMS.map((platform) => (
            <div
              key={platform.name}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-full border font-medium text-sm ${platform.color}`}
            >
              <span>{platform.emoji}</span>
              {platform.name}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorksSection() {
  const steps = [
    {
      step: "01",
      title: "Search any product",
      desc: "Type the product name you want to buy. Be specific for best results.",
      icon: "🔍",
    },
    {
      step: "02",
      title: "We compare prices",
      desc: "PricePulse instantly fetches live prices from all major platforms.",
      icon: "⚡",
    },
    {
      step: "03",
      title: "Pick the best deal",
      desc: "See prices ranked lowest to highest with ratings and discounts.",
      icon: "🏆",
    },
    {
      step: "04",
      title: "Buy on the platform",
      desc: "Click 'Buy' and we take you directly to the store. We never handle payments.",
      icon: "🛒",
    },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 py-16">
      <div className="text-center mb-10">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          How PricePulse works
        </h2>
        <p className="text-gray-500 text-sm max-w-lg mx-auto">
          Four simple steps to finding the best deal every time.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {steps.map((step, i) => (
          <div key={step.step} className="relative">
            {i < steps.length - 1 && (
              <div className="hidden lg:block absolute top-8 left-full w-full h-px bg-gradient-to-r from-primary-200 to-transparent z-0" />
            )}
            <div className="relative bg-white rounded-2xl p-6 border border-gray-100 hover:border-primary-200 hover:shadow-md transition-all duration-200">
              <div className="text-3xl mb-4">{step.icon}</div>
              <span className="text-xs font-bold text-primary-200 uppercase tracking-wider">
                Step {step.step}
              </span>
              <h3 className="text-base font-semibold text-gray-800 mt-1 mb-2">
                {step.title}
              </h3>
              <p className="text-sm text-gray-500 leading-relaxed">
                {step.desc}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function TrendingSection({ products, loading }) {
  if (loading) {
    return (
      <section className="max-w-7xl mx-auto px-4 py-12">
        <h2 className="text-xl font-bold text-gray-800 mb-6">
          Recently Tracked
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl h-72 animate-pulse border border-gray-100"
            />
          ))}
        </div>
      </section>
    );
  }

  if (!products.length) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800">
          Recently Tracked
        </h2>
        <span className="text-xs text-gray-400 bg-gray-100 px-3 py-1 rounded-full">
          Updated live
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {products.slice(0, 8).map((product, i) => (
          <ProductCard key={product.id} product={product} index={i} />
        ))}
      </div>
    </section>
  );
}

function CTASection({ onSearch }) {
  return (
    <section className="bg-primary-500 py-16 px-4">
      <div className="max-w-2xl mx-auto text-center">
        <h2 className="text-3xl font-bold text-white mb-4">
          Ready to save money?
        </h2>
        <p className="text-primary-100 mb-8 text-lg">
          Search any product and find the best deal across all platforms in seconds.
        </p>
        <button
          onClick={() => onSearch("smartphone")}
          className="px-8 py-4 bg-deal hover:bg-deal-dark text-white font-semibold rounded-2xl shadow-xl transition-all duration-200 hover:scale-105 text-lg"
        >
          Start Comparing Now
        </button>
      </div>
    </section>
  );
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [trending, setTrending] = useState([]);
  const [loadingTrending, setLoadingTrending] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTrending = async () => {
      try {
        const data = await getTrending();
        setTrending(data.trending || []);
      } catch {
        setTrending([]);
      } finally {
        setLoadingTrending(false);
      }
    };
    fetchTrending();
  }, []);

  const handleSearch = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const q = typeof e === "string" ? e : query.trim();
    if (!q) return;
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const handleCategoryClick = (categoryQuery) => {
    navigate(`/search?q=${encodeURIComponent(categoryQuery)}`);
  };

  return (
    <div className="min-h-screen">
      <HeroSection
        query={query}
        setQuery={setQuery}
        onSearch={handleSearch}
      />
      <StatsSection />
      <CategoriesSection onCategoryClick={handleCategoryClick} />
      <PlatformsSection />
      <HowItWorksSection />
      <TrendingSection
        products={trending}
        loading={loadingTrending}
      />
      <CTASection onSearch={handleSearch} />
    </div>
  );
}