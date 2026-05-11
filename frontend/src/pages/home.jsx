import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useInView, AnimatePresence } from "framer-motion";
import { getTrending } from "../api/axios";
import ProductCard from "../components/ProductCard";
import { useAuth } from "../context/AuthContext";

const CATEGORIES = [
  { label: "Smartphones", emoji: "📱", query: "smartphone", color: "from-blue-500 to-blue-400" },
  { label: "Laptops", emoji: "💻", query: "laptop", color: "from-purple-500 to-purple-400" },
  { label: "Headphones", emoji: "🎧", query: "headphones", color: "from-primary-300 to-primary-200" },
  { label: "Televisions", emoji: "📺", query: "television", color: "from-red-500 to-red-400" },
  { label: "Cameras", emoji: "📷", query: "camera", color: "from-amber-500 to-amber-400" },
  { label: "Tablets", emoji: "📟", query: "tablet", color: "from-indigo-500 to-indigo-400" },
  { label: "Smartwatches", emoji: "⌚", query: "smartwatch", color: "from-pink-500 to-pink-400" },
  { label: "Speakers", emoji: "🔊", query: "bluetooth speaker", color: "from-teal-500 to-teal-400" },
];

const PLATFORMS = [
  { name: "Amazon", emoji: "🛒", color: "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400" },
  { name: "Flipkart", emoji: "🏪", color: "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400" },
  { name: "Meesho", emoji: "🛍️", color: "bg-pink-50 dark:bg-pink-900/20 border-pink-200 dark:border-pink-800 text-pink-700 dark:text-pink-400" },
  { name: "Myntra", emoji: "👗", color: "bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400" },
  { name: "Snapdeal", emoji: "⚡", color: "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400" },
];

const STATS = [
  { value: "5+", label: "Platforms", icon: "🏪" },
  { value: "1M+", label: "Products", icon: "📦" },
  { value: "₹500", label: "Avg Savings", icon: "💰" },
  { value: "Live", label: "Price Updates", icon: "⚡" },
];

const POPULAR_SEARCHES = [
  "Sony WH-1000XM5",
  "iPhone 15",
  "Samsung S24",
  "MacBook Air",
];

function AnimatedSection({ children, className = "", delay = 0 }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function FloatingBadge({ text, className }) {
  return (
    <motion.div
      animate={{ y: [0, -8, 0] }}
      transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
      className={`absolute bg-white dark:bg-gray-800 rounded-2xl shadow-lg px-4 py-2.5 flex items-center gap-2 border border-gray-100 dark:border-gray-700 ${className}`}
    >
      {text}
    </motion.div>
  );
}

function TypewriterText({ texts }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [displayed, setDisplayed] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const current = texts[currentIndex];
    const timeout = setTimeout(() => {
      if (!isDeleting) {
        if (displayed.length < current.length) {
          setDisplayed(current.slice(0, displayed.length + 1));
        } else {
          setTimeout(() => setIsDeleting(true), 1500);
        }
      } else {
        if (displayed.length > 0) {
          setDisplayed(displayed.slice(0, -1));
        } else {
          setIsDeleting(false);
          setCurrentIndex((prev) => (prev + 1) % texts.length);
        }
      }
    }, isDeleting ? 50 : 80);
    return () => clearTimeout(timeout);
  }, [displayed, isDeleting, currentIndex, texts]);

  return (
    <span className="text-primary-100 underline decoration-deal decoration-4 underline-offset-4">
      {displayed}
      <motion.span
        animate={{ opacity: [1, 0] }}
        transition={{ duration: 0.5, repeat: Infinity }}
        className="inline-block w-0.5 h-8 bg-deal ml-1 align-middle"
      />
    </span>
  );
}

function HeroSection({ query, setQuery, onSearch }) {
  const typewriterTexts = [
    "best price",
    "lowest deal",
    "smartest buy",
    "biggest saving",
  ];

  return (
    <section className="relative bg-gradient-to-br from-primary-500 via-primary-400 to-primary-300 pt-32 pb-24 px-4 overflow-hidden min-h-[85vh] flex items-center">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 8, repeat: Infinity }}
          className="absolute top-20 right-20 w-96 h-96 bg-white/10 rounded-full blur-3xl"
        />
        <motion.div
          animate={{ scale: [1.2, 1, 1.2], opacity: [0.2, 0.4, 0.2] }}
          transition={{ duration: 10, repeat: Infinity }}
          className="absolute bottom-0 left-0 w-80 h-80 bg-black/10 rounded-full blur-3xl"
        />
        <motion.div
          animate={{ y: [0, -20, 0] }}
          transition={{ duration: 6, repeat: Infinity }}
          className="absolute top-1/4 left-10 w-2 h-2 bg-white/40 rounded-full"
        />
        <motion.div
          animate={{ y: [0, 20, 0] }}
          transition={{ duration: 4, repeat: Infinity }}
          className="absolute top-1/3 right-1/4 w-3 h-3 bg-deal/60 rounded-full"
        />
        <motion.div
          animate={{ y: [0, -15, 0] }}
          transition={{ duration: 5, repeat: Infinity }}
          className="absolute bottom-1/4 left-1/4 w-2 h-2 bg-white/30 rounded-full"
        />
      </div>

      <FloatingBadge
        text={
          <>
            <span className="text-emerald-500 font-bold text-sm">↓ 32%</span>
            <span className="text-gray-600 dark:text-gray-300 text-xs">Sony Headphones</span>
          </>
        }
        className="top-32 right-8 hidden lg:flex"
      />
      <FloatingBadge
        text={
          <>
            <span className="text-2xl">🏆</span>
            <div>
              <p className="text-xs font-semibold text-gray-700 dark:text-gray-200">Best Deal</p>
              <p className="text-xs text-gray-400">Flipkart</p>
            </div>
          </>
        }
        className="bottom-32 left-8 hidden lg:flex"
      />
      <FloatingBadge
        text={
          <>
            <span className="text-2xl">💰</span>
            <div>
              <p className="text-xs font-semibold text-gray-700 dark:text-gray-200">Saved ₹4,200</p>
              <p className="text-xs text-gray-400">on iPhone 15</p>
            </div>
          </>
        }
        className="top-48 left-12 hidden xl:flex"
      />

      <div className="relative max-w-4xl mx-auto text-center w-full">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm text-white text-sm px-4 py-1.5 rounded-full mb-6 border border-white/20"
          >
            <motion.span
              animate={{ scale: [1, 1.3, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="w-2 h-2 bg-deal rounded-full"
            />
            Live prices from 5 platforms
          </motion.div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-4 leading-tight">
            Find the{" "}
            <TypewriterText texts={typewriterTexts} />
            <br className="hidden sm:block" />
            across every store
          </h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-primary-100 text-lg mb-10 max-w-xl mx-auto leading-relaxed"
          >
            Compare prices on Amazon, Flipkart, Meesho, Myntra and Snapdeal
            in one search. Never overpay again.
          </motion.p>

          <motion.form
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            onSubmit={onSearch}
            className="flex gap-2 max-w-2xl mx-auto mb-6"
          >
            <div className="flex-1 flex items-center bg-white dark:bg-gray-800 rounded-2xl shadow-2xl overflow-hidden">
              <span className="pl-4 text-gray-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
                </svg>
              </span>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder='Try "Sony WH-1000XM5" or "iPhone 15"'
                className="flex-1 px-3 py-4 text-gray-800 dark:text-white outline-none text-base placeholder-gray-400 bg-transparent"
              />
            </div>
            <motion.button
              type="submit"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="px-6 py-4 bg-deal hover:bg-deal-dark text-white font-semibold rounded-2xl shadow-xl transition-all duration-200 whitespace-nowrap"
            >
              Compare
            </motion.button>
          </motion.form>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="flex flex-wrap items-center justify-center gap-2"
          >
            <span className="text-primary-100/60 text-sm">Popular:</span>
            {POPULAR_SEARCHES.map((search, i) => (
              <motion.button
                key={search}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.7 + i * 0.1 }}
                whileHover={{ scale: 1.05 }}
                onClick={() => onSearch(null, search)}
                className="text-sm text-white/80 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1 rounded-full transition-all border border-white/10"
              >
                {search}
              </motion.button>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

function StatsSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });

  return (
    <section ref={ref} className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          {STATS.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              className="text-center"
            >
              <div className="text-2xl mb-2">{stat.icon}</div>
              <p className="text-2xl sm:text-3xl font-bold text-primary-300">
                {stat.value}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {stat.label}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CategoriesSection({ onCategoryClick }) {
  return (
    <AnimatedSection className="max-w-7xl mx-auto px-4 py-14">
      <div className="text-center mb-10">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
          Browse by Category
        </h2>
        <p className="text-gray-500 dark:text-gray-400 text-sm">
          Find the best prices in your favorite category
        </p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {CATEGORIES.map((cat, i) => (
          <motion.button
            key={cat.label}
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.05 }}
            whileHover={{ scale: 1.05, y: -4 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onCategoryClick(cat.query)}
            className="flex flex-col items-center gap-3 p-4 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 hover:border-primary-200 hover:shadow-lg transition-all duration-200 group"
          >
            <div
              className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${cat.color} flex items-center justify-center text-2xl shadow-sm group-hover:shadow-md transition-shadow`}
            >
              {cat.emoji}
            </div>
            <span className="text-xs font-medium text-gray-600 dark:text-gray-400 group-hover:text-primary-400 text-center leading-tight">
              {cat.label}
            </span>
          </motion.button>
        ))}
      </div>
    </AnimatedSection>
  );
}

function PlatformsSection() {
  return (
    <AnimatedSection className="bg-white dark:bg-gray-900 border-y border-gray-100 dark:border-gray-800 py-12">
      <div className="max-w-7xl mx-auto px-4">
        <p className="text-center text-sm font-medium text-gray-400 mb-8 uppercase tracking-wider">
          Comparing prices across
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {PLATFORMS.map((platform, i) => (
            <motion.div
              key={platform.name}
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              whileHover={{ scale: 1.05, y: -2 }}
              className={`flex items-center gap-2 px-6 py-3 rounded-2xl border font-medium text-sm cursor-default ${platform.color}`}
            >
              <span className="text-xl">{platform.emoji}</span>
              {platform.name}
            </motion.div>
          ))}
        </div>
      </div>
    </AnimatedSection>
  );
}

function HowItWorksSection() {
  const steps = [
    { step: "01", title: "Search any product", desc: "Type the product name. Be specific for best results.", icon: "🔍", color: "from-blue-500 to-blue-400" },
    { step: "02", title: "We compare prices", desc: "PricePulse fetches live prices from all major platforms instantly.", icon: "⚡", color: "from-primary-300 to-primary-200" },
    { step: "03", title: "Pick the best deal", desc: "See prices ranked lowest to highest with ratings and discounts.", icon: "🏆", color: "from-amber-500 to-amber-400" },
    { step: "04", title: "Buy on the platform", desc: "Click Buy and go directly to the store. We never handle payments.", icon: "🛒", color: "from-purple-500 to-purple-400" },
  ];

  return (
    <AnimatedSection className="max-w-7xl mx-auto px-4 py-16">
      <div className="text-center mb-12">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
          How PricePulse works
        </h2>
        <p className="text-gray-500 dark:text-gray-400 text-sm max-w-lg mx-auto">
          Four simple steps to finding the best deal every time.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {steps.map((step, i) => (
          <motion.div
            key={step.step}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.15 }}
            whileHover={{ y: -6 }}
            className="relative bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 hover:shadow-xl transition-all duration-300"
          >
            {i < steps.length - 1 && (
              <div className="hidden lg:block absolute top-10 left-full w-full h-px bg-gradient-to-r from-gray-200 dark:from-gray-700 to-transparent z-0 -translate-x-6" />
            )}
            <div
              className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${step.color} flex items-center justify-center text-2xl mb-4 shadow-md`}
            >
              {step.icon}
            </div>
            <span className="text-xs font-bold text-primary-200 uppercase tracking-wider">
              Step {step.step}
            </span>
            <h3 className="text-base font-semibold text-gray-800 dark:text-white mt-1 mb-2">
              {step.title}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
              {step.desc}
            </p>
          </motion.div>
        ))}
      </div>
    </AnimatedSection>
  );
}

function TrendingSection({ products, loading }) {
  if (loading) {
    return (
      <section className="max-w-7xl mx-auto px-4 py-12">
        <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-6">
          Recently Tracked
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="bg-white dark:bg-gray-800 rounded-2xl h-72 shimmer border border-gray-100 dark:border-gray-700"
            />
          ))}
        </div>
      </section>
    );
  }

  if (!products.length) return null;

  return (
    <AnimatedSection className="max-w-7xl mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800 dark:text-white">
          Recently Tracked
        </h2>
        <motion.span
          animate={{ opacity: [1, 0.5, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="text-xs text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1 rounded-full flex items-center gap-1"
        >
          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
          Live
        </motion.span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {products.slice(0, 8).map((product, i) => (
          <motion.div
            key={product.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08 }}
          >
            <ProductCard product={product} index={i} />
          </motion.div>
        ))}
      </div>
    </AnimatedSection>
  );
}

function CTASection({ onSearch, user, openAuth }) {
  return (
    <AnimatedSection>
      <section className="relative bg-gradient-to-br from-primary-500 to-primary-300 py-20 px-4 overflow-hidden">
        <motion.div
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
          className="absolute top-10 right-10 w-40 h-40 border border-white/10 rounded-full"
        />
        <motion.div
          animate={{ rotate: [360, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute bottom-10 left-10 w-24 h-24 border border-white/10 rounded-full"
        />

        <div className="relative max-w-2xl mx-auto text-center">
          <motion.div
            initial={{ scale: 0 }}
            whileInView={{ scale: 1 }}
            viewport={{ once: true }}
            transition={{ type: "spring", damping: 15 }}
            className="text-5xl mb-6"
          >
            💰
          </motion.div>
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to save money?
          </h2>
          <p className="text-primary-100 mb-8 text-lg">
            Search any product and find the best deal across all platforms in seconds.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onSearch(null, "smartphone")}
              className="px-8 py-4 bg-deal hover:bg-deal-dark text-white font-semibold rounded-2xl shadow-xl transition-all duration-200 text-lg"
            >
              Start Comparing Now
            </motion.button>
            {!user && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => openAuth("signup")}
                className="px-8 py-4 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-2xl border border-white/20 transition-all duration-200 text-lg backdrop-blur-sm"
              >
                Create Free Account
              </motion.button>
            )}
          </div>
        </div>
      </section>
    </AnimatedSection>
  );
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [trending, setTrending] = useState([]);
  const [loadingTrending, setLoadingTrending] = useState(true);
  const navigate = useNavigate();
  const { user, openAuth } = useAuth();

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

  const handleSearch = (e, directQuery = null) => {
    if (e && e.preventDefault) e.preventDefault();
    const q = directQuery || query.trim();
    if (!q) return;
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const handleCategoryClick = (categoryQuery) => {
    navigate(`/search?q=${encodeURIComponent(categoryQuery)}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <HeroSection
        query={query}
        setQuery={setQuery}
        onSearch={handleSearch}
      />
      <StatsSection />
      <CategoriesSection onCategoryClick={handleCategoryClick} />
      <PlatformsSection />
      <HowItWorksSection />
      <TrendingSection products={trending} loading={loadingTrending} />
      <CTASection onSearch={handleSearch} user={user} openAuth={openAuth} />
    </div>
  );
}