import { useState } from "react";

const PLATFORM_META = {
  amazon: {
    label: "Amazon",
    logo: "🛒",
    bg: "bg-amber-50",
    border: "border-amber-200",
    badge: "bg-amber-100 text-amber-800",
    button: "bg-amber-500 hover:bg-amber-600 text-white",
  },
  flipkart: {
    label: "Flipkart",
    logo: "🏪",
    bg: "bg-blue-50",
    border: "border-blue-200",
    badge: "bg-blue-100 text-blue-800",
    button: "bg-blue-500 hover:bg-blue-600 text-white",
  },
  meesho: {
    label: "Meesho",
    logo: "🛍️",
    bg: "bg-pink-50",
    border: "border-pink-200",
    badge: "bg-pink-100 text-pink-800",
    button: "bg-pink-500 hover:bg-pink-600 text-white",
  },
  myntra: {
    label: "Myntra",
    logo: "👗",
    bg: "bg-rose-50",
    border: "border-rose-200",
    badge: "bg-rose-100 text-rose-800",
    button: "bg-rose-500 hover:bg-rose-600 text-white",
  },
  snapdeal: {
    label: "Snapdeal",
    logo: "⚡",
    bg: "bg-red-50",
    border: "border-red-200",
    badge: "bg-red-100 text-red-800",
    button: "bg-red-500 hover:bg-red-600 text-white",
  },
};

function RatingBar({ rating, reviewCount }) {
  if (!rating) return null;
  const percent = (rating / 5) * 100;
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-gray-200 rounded-full h-1.5 max-w-20">
        <div
          className="bg-deal h-1.5 rounded-full transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="text-xs font-medium text-gray-700">
        {rating.toFixed(1)}
      </span>
      {reviewCount && (
        <span className="text-xs text-gray-400">
          ({reviewCount.toLocaleString("en-IN")})
        </span>
      )}
    </div>
  );
}

function SavingsBadge({ listing, lowestPrice }) {
  if (!listing || listing.price === lowestPrice) return null;
  const extra = listing.price - lowestPrice;
  return (
    <span className="text-xs text-red-500 font-medium">
      +₹{extra.toLocaleString("en-IN")} costlier
    </span>
  );
}

function PriceCard({ listing, isLowest, isBestValue, rank }) {
  const meta = PLATFORM_META[listing.platform] || {
    label: listing.platform,
    logo: "🏬",
    bg: "bg-gray-50",
    border: "border-gray-200",
    badge: "bg-gray-100 text-gray-800",
    button: "bg-gray-500 hover:bg-gray-600 text-white",
  };

  const redirectUrl = listing.affiliate_url || listing.product_url;

  return (
    <div
      className={`relative rounded-2xl border-2 p-5 transition-all duration-200 ${
        isLowest
          ? "border-primary-300 bg-primary-50 shadow-md"
          : `${meta.border} ${meta.bg}`
      }`}
    >
      {isLowest && (
        <div className="absolute -top-3 left-4">
          <span className="bg-primary-300 text-white text-xs font-semibold px-3 py-1 rounded-full shadow-sm">
            🏆 Best Price
          </span>
        </div>
      )}

      {isBestValue && !isLowest && (
        <div className="absolute -top-3 left-4">
          <span className="bg-deal text-white text-xs font-semibold px-3 py-1 rounded-full shadow-sm">
            ⭐ Best Value
          </span>
        </div>
      )}

      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{meta.logo}</span>
          <div>
            <p className="font-semibold text-gray-800">{meta.label}</p>
            <p className="text-xs text-gray-400">#{rank} in price</p>
          </div>
        </div>
        <div className="text-right">
          {!listing.in_stock && (
            <span className="text-xs font-medium text-red-500 bg-red-50 px-2 py-0.5 rounded-full">
              Out of stock
            </span>
          )}
          {listing.in_stock && (
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              In stock
            </span>
          )}
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold text-gray-900">
            ₹{listing.price.toLocaleString("en-IN")}
          </span>
          {listing.original_price &&
            listing.original_price > listing.price && (
              <span className="text-sm text-gray-400 line-through">
                ₹{listing.original_price.toLocaleString("en-IN")}
              </span>
            )}
        </div>
        {listing.discount_percent > 0 && (
          <span className="text-sm font-medium text-emerald-600">
            {listing.discount_percent.toFixed(0)}% off
          </span>
        )}
      </div>

      <div className="mb-4">
        <RatingBar
          rating={listing.rating}
          reviewCount={listing.review_count}
        />
      </div>

      <a
        href={redirectUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-medium text-sm transition-all duration-200 ${
          listing.in_stock
            ? meta.button
            : "bg-gray-200 text-gray-400 cursor-not-allowed"
        }`}
        onClick={(e) => !listing.in_stock && e.preventDefault()}
        >
        {listing.in_stock ? (
          <>
            Buy on {meta.label}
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
          </>
        ) : (
          "Unavailable"
        )}
      </a>
    </div>
  );
}

export default function PriceTable({ listings = [], bestPricePlatform, bestValuePlatform }) {
  const [sortBy, setSortBy] = useState("price");

  if (!listings.length) {
    return (
      <div className="text-center py-12 text-gray-400">
        <svg
          className="w-12 h-12 mx-auto mb-3 opacity-40"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <p className="text-sm">No listings found for this product.</p>
      </div>
    );
  }

  const sorted = [...listings].sort((a, b) => {
    if (sortBy === "price") return a.price - b.price;
    if (sortBy === "rating") return (b.rating || 0) - (a.rating || 0);
    if (sortBy === "discount")
      return (b.discount_percent || 0) - (a.discount_percent || 0);
    return 0;
  });

  const lowestPrice = Math.min(...listings.map((l) => l.price));

  const stats = {
    lowest: lowestPrice,
    highest: Math.max(...listings.map((l) => l.price)),
    average: Math.round(
      listings.reduce((s, l) => s + l.price, 0) / listings.length
    ),
    savings: Math.max(...listings.map((l) => l.price)) - lowestPrice,
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            label: "Lowest Price",
            value: `₹${stats.lowest.toLocaleString("en-IN")}`,
            color: "text-emerald-600",
            bg: "bg-emerald-50",
          },
          {
            label: "Highest Price",
            value: `₹${stats.highest.toLocaleString("en-IN")}`,
            color: "text-red-500",
            bg: "bg-red-50",
          },
          {
            label: "Average Price",
            value: `₹${stats.average.toLocaleString("en-IN")}`,
            color: "text-blue-600",
            bg: "bg-blue-50",
          },
          {
            label: "Max Savings",
            value: `₹${stats.savings.toLocaleString("en-IN")}`,
            color: "text-primary-300",
            bg: "bg-primary-50",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className={`${stat.bg} rounded-xl p-3 text-center`}
          >
            <p className="text-xs text-gray-500 mb-1">{stat.label}</p>
            <p className={`text-lg font-bold ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-600">
          {listings.length} platforms compared
        </p>
        <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
          {["price", "rating", "discount"].map((option) => (
            <button
              key={option}
              onClick={() => setSortBy(option)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all capitalize ${
                sortBy === option
                  ? "bg-white text-primary-400 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
        {sorted.map((listing, index) => (
          <PriceCard
            key={listing.platform}
            listing={listing}
            isLowest={listing.platform === bestPricePlatform}
            isBestValue={listing.platform === bestValuePlatform}
            rank={index + 1}
            lowestPrice={lowestPrice}
          />
        ))}
      </div>

      <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
        <p className="text-xs text-gray-400 text-center leading-relaxed">
          Prices are fetched in real-time and may vary. PricePulse redirects
          you directly to the platform — we don't process any payments.
          Affiliate links may earn us a small commission at no extra cost to
          you.
        </p>
      </div>
    </div>
  );
}