import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { searchProducts } from "../api/axios";
import ProductCard from "../components/ProductCard";

const PLATFORMS = ["amazon", "flipkart", "meesho", "myntra", "snapdeal"];

const SORT_OPTIONS = [
  { label: "Lowest Price", value: "price_asc" },
  { label: "Highest Price", value: "price_desc" },
  { label: "Best Rating", value: "rating" },
  { label: "Most Savings", value: "savings" },
];

function FilterSidebar({
  filters,
  setFilters,
  onApply,
  onReset,
  loading,
}) {
  return (
    <aside className="bg-white rounded-2xl border border-gray-100 p-5 h-fit sticky top-20">
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-semibold text-gray-800">Filters</h3>
        <button
          onClick={onReset}
          className="text-xs text-primary-300 hover:text-primary-400 font-medium"
        >
          Reset all
        </button>
      </div>

      <div className="space-y-6">
        <div>
          <p className="text-sm font-medium text-gray-700 mb-3">
            Price Range
          </p>
          <div className="flex items-center gap-2">
            <input
              type="number"
              placeholder="Min"
              value={filters.min_price}
              onChange={(e) =>
                setFilters((f) => ({ ...f, min_price: e.target.value }))
              }
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-primary-300"
            />
            <span className="text-gray-400 text-sm">to</span>
            <input
              type="number"
              placeholder="Max"
              value={filters.max_price}
              onChange={(e) =>
                setFilters((f) => ({ ...f, max_price: e.target.value }))
              }
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-primary-300"
            />
          </div>
        </div>

        <div>
          <p className="text-sm font-medium text-gray-700 mb-3">
            Platforms
          </p>
          <div className="space-y-2">
            {PLATFORMS.map((platform) => (
              <label
                key={platform}
                className="flex items-center gap-2 cursor-pointer group"
              >
                <input
                  type="checkbox"
                  checked={filters.platforms.includes(platform)}
                  onChange={(e) => {
                    setFilters((f) => ({
                      ...f,
                      platforms: e.target.checked
                        ? [...f.platforms, platform]
                        : f.platforms.filter((p) => p !== platform),
                    }));
                  }}
                  className="w-4 h-4 accent-primary-300 rounded"
                />
                <span className="text-sm text-gray-600 capitalize group-hover:text-gray-800">
                  {platform}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <p className="text-sm font-medium text-gray-700 mb-3">
            Minimum Rating
          </p>
          <div className="flex items-center gap-2">
            {[0, 3, 3.5, 4, 4.5].map((rating) => (
              <button
                key={rating}
                onClick={() =>
                  setFilters((f) => ({ ...f, min_rating: rating }))
                }
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                  filters.min_rating === rating
                    ? "bg-primary-300 text-white border-primary-300"
                    : "bg-white text-gray-600 border-gray-200 hover:border-primary-200"
                }`}
              >
                {rating === 0 ? "Any" : `${rating}+`}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.in_stock_only}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  in_stock_only: e.target.checked,
                }))
              }
              className="w-4 h-4 accent-primary-300 rounded"
            />
            <span className="text-sm text-gray-600 font-medium">
              In stock only
            </span>
          </label>
        </div>

        <button
          onClick={onApply}
          disabled={loading}
          className="w-full py-2.5 bg-primary-300 hover:bg-primary-400 text-white font-medium rounded-xl text-sm transition-all disabled:opacity-50"
        >
          {loading ? "Searching..." : "Apply Filters"}
        </button>
      </div>
    </aside>
  );
}

function SearchSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {[...Array(6)].map((_, i) => (
        <div
          key={i}
          className="bg-white rounded-2xl border border-gray-100 overflow-hidden animate-pulse"
        >
          <div className="h-48 bg-gray-100" />
          <div className="p-4 space-y-3">
            <div className="h-3 bg-gray-100 rounded w-1/4" />
            <div className="h-4 bg-gray-100 rounded w-3/4" />
            <div className="h-4 bg-gray-100 rounded w-1/2" />
            <div className="h-8 bg-gray-100 rounded" />
            <div className="h-6 bg-gray-100 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ query }) {
  return (
    <div className="text-center py-20">
      <div className="text-6xl mb-4">🔍</div>
      <h3 className="text-lg font-semibold text-gray-800 mb-2">
        No results found for "{query}"
      </h3>
      <p className="text-gray-500 text-sm max-w-sm mx-auto">
        Try a different search term or remove some filters. Make sure
        to use specific product names for best results.
      </p>
    </div>
  );
}

function SearchMeta({ data, query, duration }) {
  if (!data) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500 mb-6">
      <span className="font-medium text-gray-800">
        {data.total_results} results
      </span>
      <span>for "{query}"</span>
      <span className="w-1 h-1 bg-gray-300 rounded-full" />
      <span>{duration}s</span>
      <span className="w-1 h-1 bg-gray-300 rounded-full" />
      <span>
        {data.platforms_searched?.map((p) => (
          <span
            key={p}
            className="inline-block capitalize bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs mr-1"
          >
            {p}
          </span>
        ))}
      </span>
    </div>
  );
}

export default function Search() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const q = searchParams.get("q") || "";

  const [query, setQuery] = useState(q);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sortBy, setSortBy] = useState("price_asc");
  const [filters, setFilters] = useState({
    min_price: "",
    max_price: "",
    platforms: [],
    min_rating: 0,
    in_stock_only: true,
  });

  const fetchResults = useCallback(
    async (searchQuery, appliedFilters) => {
      if (!searchQuery.trim()) return;
      setLoading(true);
      setError(null);

      try {
        const params = {
          q: searchQuery,
          max_results: 10,
          in_stock_only: appliedFilters.in_stock_only,
        };

        if (appliedFilters.min_price)
          params.min_price = appliedFilters.min_price;
        if (appliedFilters.max_price)
          params.max_price = appliedFilters.max_price;
        if (appliedFilters.min_rating > 0)
          params.min_rating = appliedFilters.min_rating;
        if (appliedFilters.platforms.length > 0)
          params.platforms = appliedFilters.platforms.join(",");

        const data = await searchProducts(params);
        setResults(data);
      } catch (err) {
        setError(err.message || "Search failed. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (q) {
      setQuery(q);
      fetchResults(q, filters);
    }
  }, [q]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  const handleApplyFilters = () => {
    fetchResults(q, filters);
  };

  const handleResetFilters = () => {
    const reset = {
      min_price: "",
      max_price: "",
      platforms: [],
      min_rating: 0,
      in_stock_only: true,
    };
    setFilters(reset);
    fetchResults(q, reset);
  };

  const getSortedResults = () => {
    if (!results?.results) return [];
    const sorted = [...results.results];
    switch (sortBy) {
      case "price_asc":
        return sorted.sort(
          (a, b) => (a.lowest_price || 0) - (b.lowest_price || 0)
        );
      case "price_desc":
        return sorted.sort(
          (a, b) => (b.lowest_price || 0) - (a.lowest_price || 0)
        );
      case "rating":
        return sorted.sort((a, b) => {
          const ratingA = Math.max(
            ...(a.listings || []).map((l) => l.rating || 0)
          );
          const ratingB = Math.max(
            ...(b.listings || []).map((l) => l.rating || 0)
          );
          return ratingB - ratingA;
        });
      case "savings":
        return sorted.sort(
          (a, b) => (b.max_savings || 0) - (a.max_savings || 0)
        );
      default:
        return sorted;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-20">
      <div className="bg-white border-b border-gray-100 py-4 px-4">
        <div className="max-w-7xl mx-auto">
          <form
            onSubmit={handleSearch}
            className="flex gap-2 max-w-2xl"
          >
            <div className="flex-1 flex items-center bg-gray-50 rounded-xl border border-gray-200 overflow-hidden">
              <span className="pl-3 text-gray-400">
                <svg
                  className="w-4 h-4"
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
                placeholder="Search products..."
                className="flex-1 px-3 py-2.5 text-sm text-gray-800 outline-none bg-transparent"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="pr-3 text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              )}
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-primary-300 hover:bg-primary-400 text-white font-medium rounded-xl text-sm transition-all"
            >
              Search
            </button>
          </form>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex gap-6">
          <div className="hidden lg:block w-64 flex-shrink-0">
            <FilterSidebar
              filters={filters}
              setFilters={setFilters}
              onApply={handleApplyFilters}
              onReset={handleResetFilters}
              loading={loading}
            />
          </div>

          <div className="flex-1 min-w-0">
            {q && (
              <SearchMeta
                data={results}
                query={q}
                duration={results?.duration_seconds}
              />
            )}

            {!loading && results && (
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-gray-500">
                  Showing {getSortedResults().length} products
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">Sort by</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 outline-none focus:border-primary-300 bg-white"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {loading && <SearchSkeleton />}

            {!loading && error && (
              <div className="text-center py-16">
                <div className="text-5xl mb-4">⚠️</div>
                <h3 className="text-lg font-semibold text-gray-800 mb-2">
                  Something went wrong
                </h3>
                <p className="text-gray-500 text-sm mb-6">{error}</p>
                <button
                  onClick={() => fetchResults(q, filters)}
                  className="px-5 py-2.5 bg-primary-300 text-white rounded-xl text-sm font-medium hover:bg-primary-400 transition-all"
                >
                  Try again
                </button>
              </div>
            )}

            {!loading && !error && results?.results?.length === 0 && (
              <EmptyState query={q} />
            )}

            {!loading && !error && getSortedResults().length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {getSortedResults().map((product, i) => (
                  <ProductCard
                    key={i}
                    product={product}
                    index={i}
                  />
                ))}
              </div>
            )}

            {!loading && !error && !results && q && (
              <div className="text-center py-20 text-gray-400">
                <div className="text-5xl mb-4">🔍</div>
                <p className="text-sm">
                  Press Search to find products
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}