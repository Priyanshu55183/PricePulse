import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getProduct, getPriceHistory, createPriceAlert } from "../api/axios";
import PriceTable from "../components/PriceTable";

function Breadcrumb({ productName }) {
  const navigate = useNavigate();
  return (
    <div className="flex items-center gap-2 text-sm text-gray-400 mb-6">
      <button
        onClick={() => navigate("/")}
        className="hover:text-primary-300 transition-colors"
      >
        Home
      </button>
      <span>/</span>
      <button
        onClick={() => navigate(-1)}
        className="hover:text-primary-300 transition-colors"
      >
        Search
      </button>
      <span>/</span>
      <span className="text-gray-600 line-clamp-1">{productName}</span>
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 pt-24 pb-12 animate-pulse">
      <div className="h-4 bg-gray-200 rounded w-48 mb-6" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-12">
        <div className="bg-gray-100 rounded-3xl h-96" />
        <div className="space-y-4">
          <div className="h-4 bg-gray-100 rounded w-24" />
          <div className="h-8 bg-gray-100 rounded w-full" />
          <div className="h-8 bg-gray-100 rounded w-3/4" />
          <div className="h-6 bg-gray-100 rounded w-32 mt-4" />
          <div className="h-12 bg-gray-100 rounded mt-6" />
          <div className="h-12 bg-gray-100 rounded" />
        </div>
      </div>
    </div>
  );
}

function PriceHistoryChart({ history }) {
  if (!history || !Object.keys(history).length) return null;

  const allPlatforms = Object.keys(history);
  const COLORS = {
    amazon: "#F59E0B",
    flipkart: "#3B82F6",
    meesho: "#EC4899",
    myntra: "#F43F5E",
    snapdeal: "#EF4444",
  };

  const allPrices = allPlatforms.flatMap((p) =>
    history[p].map((h) => h.price)
  );

  if (!allPrices.length) return null;

  const minPrice = Math.min(...allPrices);
  const maxPrice = Math.max(...allPrices);
  const priceRange = maxPrice - minPrice || 1;

  const allDates = allPlatforms
    .flatMap((p) => history[p].map((h) => new Date(h.recorded_at)))
    .sort((a, b) => a - b);

  const minDate = allDates[0];
  const maxDate = allDates[allDates.length - 1];
  const dateRange = maxDate - minDate || 1;

  const WIDTH = 600;
  const HEIGHT = 200;
  const PAD = { top: 20, right: 20, bottom: 30, left: 60 };

  const toX = (date) =>
    PAD.left +
    ((new Date(date) - minDate) / dateRange) *
      (WIDTH - PAD.left - PAD.right);

  const toY = (price) =>
    PAD.top +
    ((maxPrice - price) / priceRange) *
      (HEIGHT - PAD.top - PAD.bottom);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6">
      <h3 className="font-semibold text-gray-800 mb-4">
        Price History (30 days)
      </h3>
      <div className="overflow-x-auto">
        <svg
          width="100%"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="min-w-[400px]"
        >
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = PAD.top + t * (HEIGHT - PAD.top - PAD.bottom);
            const price = maxPrice - t * priceRange;
            return (
              <g key={t}>
                <line
                  x1={PAD.left}
                  y1={y}
                  x2={WIDTH - PAD.right}
                  y2={y}
                  stroke="#F3F4F6"
                  strokeWidth={1}
                />
                <text
                  x={PAD.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize={9}
                  fill="#9CA3AF"
                >
                  ₹{Math.round(price).toLocaleString("en-IN")}
                </text>
              </g>
            );
          })}

          {allPlatforms.map((platform) => {
            const points = history[platform];
            if (points.length < 2) return null;
            const d = points
              .map(
                (p, i) =>
                  `${i === 0 ? "M" : "L"} ${toX(p.recorded_at)} ${toY(p.price)}`
              )
              .join(" ");
            return (
              <path
                key={platform}
                d={d}
                fill="none"
                stroke={COLORS[platform] || "#6B7280"}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}

          {allPlatforms.map((platform) =>
            history[platform].map((point, i) => (
              <circle
                key={`${platform}-${i}`}
                cx={toX(point.recorded_at)}
                cy={toY(point.price)}
                r={3}
                fill={COLORS[platform] || "#6B7280"}
              />
            ))
          )}
        </svg>
      </div>

      <div className="flex flex-wrap gap-4 mt-4">
        {allPlatforms.map((platform) => (
          <div key={platform} className="flex items-center gap-1.5">
            <div
              className="w-3 h-3 rounded-full"
              style={{ background: COLORS[platform] || "#6B7280" }}
            />
            <span className="text-xs text-gray-500 capitalize">
              {platform}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PriceAlertForm({ productId, lowestPrice }) {
  const [email, setEmail] = useState("");
  const [targetPrice, setTargetPrice] = useState(
    lowestPrice ? Math.round(lowestPrice * 0.9) : ""
  );
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !targetPrice) return;
    setLoading(true);
    setError("");

    try {
      await createPriceAlert(productId, {
        email,
        target_price: parseFloat(targetPrice),
      });
      setSuccess(true);
    } catch (err) {
      setError(err.message || "Failed to set alert. Try again.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="bg-primary-50 border border-primary-200 rounded-2xl p-5 text-center">
        <div className="text-3xl mb-2">🔔</div>
        <p className="font-semibold text-primary-400 mb-1">
          Alert set successfully!
        </p>
        <p className="text-sm text-primary-300">
          We'll notify {email} when the price drops below ₹
          {parseFloat(targetPrice).toLocaleString("en-IN")}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-xl">🔔</span>
        <h3 className="font-semibold text-gray-800">
          Set Price Alert
        </h3>
      </div>
      <p className="text-sm text-gray-500 mb-4">
        Get notified when the price drops to your target.
      </p>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="text-xs font-medium text-gray-600 mb-1 block">
            Your Email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary-300 transition-colors"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-gray-600 mb-1 block">
            Target Price (₹)
          </label>
          <input
            type="number"
            value={targetPrice}
            onChange={(e) => setTargetPrice(e.target.value)}
            placeholder="Enter your target price"
            required
            min={1}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary-300 transition-colors"
          />
          {lowestPrice && (
            <p className="text-xs text-gray-400 mt-1">
              Current lowest: ₹{lowestPrice.toLocaleString("en-IN")}
            </p>
          )}
        </div>

        {error && (
          <p className="text-xs text-red-500 bg-red-50 px-3 py-2 rounded-lg">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 bg-primary-300 hover:bg-primary-400 text-white font-medium rounded-xl text-sm transition-all disabled:opacity-50"
        >
          {loading ? "Setting alert..." : "Notify me"}
        </button>
      </form>
    </div>
  );
}

function ProductImageGallery({ imageUrl, name }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden h-96 flex items-center justify-center p-8">
      {imageUrl && !imgError ? (
        <img
          src={imageUrl}
          alt={name}
          className="max-w-full max-h-full object-contain"
          onError={() => setImgError(true)}
        />
      ) : (
        <div className="flex flex-col items-center gap-3 text-gray-300">
          <svg
            className="w-24 h-24"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <p className="text-sm">No image available</p>
        </div>
      )}
    </div>
  );
}

export default function Product() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [priceHistory, setPriceHistory] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("compare");

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getProduct(id);
        setProduct(data.product);

        const historyData = await getPriceHistory(id, { days: 30 });
        setPriceHistory(historyData.history_by_platform || {});
      } catch (err) {
        setError(err.message || "Failed to load product.");
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  if (loading) return <ProductSkeleton />;

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 pt-24 pb-12 text-center">
        <div className="text-5xl mb-4">⚠️</div>
        <h2 className="text-xl font-semibold text-gray-800 mb-2">
          Failed to load product
        </h2>
        <p className="text-gray-500 text-sm mb-6">{error}</p>
        <button
          onClick={() => navigate(-1)}
          className="px-5 py-2.5 bg-primary-300 text-white rounded-xl text-sm font-medium"
        >
          Go back
        </button>
      </div>
    );
  }

  if (!product) return null;

  const stats = {
    lowest: product.lowest_price,
    highest: product.highest_price,
    savings: product.max_savings,
  };

  const bestListing = product.listings?.find(
    (l) => l.is_best_price
  ) || product.listings?.[0];

  const TABS = [
    { id: "compare", label: "Compare Prices" },
    { id: "history", label: "Price History" },
    { id: "alert", label: "Set Alert" },
  ];

  return (
    <div className="min-h-screen bg-gray-50 pt-20 pb-12">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <Breadcrumb productName={product.name} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-10">
          <ProductImageGallery
            imageUrl={product.image_url}
            name={product.name}
          />

          <div className="space-y-5">
            {product.brand && (
              <span className="inline-block text-xs font-bold text-primary-300 uppercase tracking-widest bg-primary-50 px-3 py-1 rounded-full">
                {product.brand}
              </span>
            )}

            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 leading-snug">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-3">
              <span className="text-4xl font-bold text-gray-900">
                ₹{stats.lowest?.toLocaleString("en-IN")}
              </span>
              {stats.highest && stats.highest !== stats.lowest && (
                <span className="text-lg text-gray-400 line-through">
                  ₹{stats.highest?.toLocaleString("en-IN")}
                </span>
              )}
              {stats.savings > 0 && (
                <span className="text-sm font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
                  Save ₹{stats.savings?.toLocaleString("en-IN")}
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                {
                  label: "Platforms",
                  value: product.listings?.length || 0,
                  icon: "🏪",
                },
                {
                  label: "Lowest",
                  value: `₹${stats.lowest?.toLocaleString("en-IN")}`,
                  icon: "💚",
                },
                {
                  label: "Max Savings",
                  value: `₹${stats.savings?.toLocaleString("en-IN") || 0}`,
                  icon: "💰",
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-white rounded-xl border border-gray-100 p-3 text-center"
                >
                  <div className="text-xl mb-1">{stat.icon}</div>
                  <p className="text-xs text-gray-400">{stat.label}</p>
                  <p className="text-sm font-bold text-gray-800">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {bestListing && (
              <a
                href={
                  bestListing.affiliate_url || bestListing.product_url
                }
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full py-3.5 bg-primary-300 hover:bg-primary-400 text-white font-semibold rounded-2xl transition-all duration-200 hover:shadow-lg text-base"
              >
                Buy at Best Price — ₹
                {bestListing.price?.toLocaleString("en-IN")}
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
                    d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                  />
                </svg>
              </a>
            )}

            <button
              onClick={() => setActiveTab("alert")}
              className="flex items-center justify-center gap-2 w-full py-3 border-2 border-primary-200 text-primary-400 font-medium rounded-2xl hover:bg-primary-50 transition-all text-sm"
            >
              🔔 Set Price Drop Alert
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="flex border-b border-gray-100">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 py-3.5 text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? "text-primary-400 border-b-2 border-primary-300 bg-primary-50/50"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {activeTab === "compare" && (
              <PriceTable
                listings={product.listings || []}
                bestPricePlatform={
                  product.listings?.find((l) => l.is_best_price)
                    ?.platform
                }
                bestValuePlatform={
                  product.listings?.find((l) => l.is_best_value)
                    ?.platform
                }
              />
            )}

            {activeTab === "history" && (
              <PriceHistoryChart history={priceHistory} />
            )}

            {activeTab === "alert" && (
              <PriceAlertForm
                productId={product.id}
                lowestPrice={stats.lowest}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}