import { Link } from "react-router-dom";

const PLATFORM_META = {
  amazon: {
    label: "Amazon",
    color: "bg-amber-50 text-amber-700 border-amber-200",
    dot: "bg-amber-400",
  },
  flipkart: {
    label: "Flipkart",
    color: "bg-blue-50 text-blue-700 border-blue-200",
    dot: "bg-blue-400",
  },
  meesho: {
    label: "Meesho",
    color: "bg-pink-50 text-pink-700 border-pink-200",
    dot: "bg-pink-400",
  },
  myntra: {
    label: "Myntra",
    color: "bg-rose-50 text-rose-700 border-rose-200",
    dot: "bg-rose-400",
  },
  snapdeal: {
    label: "Snapdeal",
    color: "bg-red-50 text-red-700 border-red-200",
    dot: "bg-red-400",
  },
};

function PlatformBadge({ platform }) {
  const meta = PLATFORM_META[platform] || {
    label: platform,
    color: "bg-gray-50 text-gray-600 border-gray-200",
    dot: "bg-gray-400",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${meta.color}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

function StarRating({ rating }) {
  if (!rating) return null;
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          className={`w-3 h-3 ${
            star <= full
              ? "text-deal"
              : star === full + 1 && half
              ? "text-deal opacity-60"
              : "text-gray-300"
          }`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
      <span className="text-xs text-gray-500 ml-1">{rating.toFixed(1)}</span>
    </div>
  );
}

function PriceDiff({ lowest, highest }) {
  if (!lowest || !highest || lowest === highest) return null;
  const diff = highest - lowest;
  const percent = ((diff / highest) * 100).toFixed(0);
  return (
    <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
      Save up to {percent}%
    </span>
  );
}

export default function ProductCard({ product, index = 0 }) {
  const {
    id,
    canonical_name,
    brand,
    image_url,
    lowest_price,
    highest_price,
    max_savings,
    listings = [],
    best_price_platform,
    best_value_platform,
    platforms_available = [],
  } = product;

  const bestListing = listings.find(
    (l) => l.platform === best_price_platform
  ) || listings[0];

  const sortedListings = [...listings].sort((a, b) => a.price - b.price);

  return (
    <Link
      to={`/product/${id}`}
      className="group bg-white rounded-2xl border border-gray-100 hover:border-primary-200 hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <div className="relative bg-gray-50 h-48 overflow-hidden">
        {image_url ? (
          <img
            src={image_url}
            alt={canonical_name}
            className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              e.target.style.display = "none";
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg
              className="w-16 h-16 text-gray-300"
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
          </div>
        )}

        {max_savings > 0 && (
          <div className="absolute top-2 right-2">
            <PriceDiff lowest={lowest_price} highest={highest_price} />
          </div>
        )}

        {platforms_available.length > 1 && (
          <div className="absolute bottom-2 left-2">
            <span className="text-xs bg-white/90 backdrop-blur-sm text-gray-600 px-2 py-0.5 rounded-full border border-gray-100 font-medium">
              {platforms_available.length} stores
            </span>
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1 gap-3">
        {brand && (
          <span className="text-xs font-semibold text-primary-300 uppercase tracking-wider">
            {brand}
          </span>
        )}

        <h3 className="text-sm font-medium text-gray-800 line-clamp-2 leading-snug group-hover:text-primary-400 transition-colors">
          {canonical_name}
        </h3>

        {bestListing?.rating && (
          <StarRating rating={bestListing.rating} />
        )}

        <div className="mt-auto pt-2 border-t border-gray-50">
          <div className="flex items-end justify-between mb-2">
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Starting from</p>
              <p className="text-xl font-bold text-gray-900">
                ₹{lowest_price?.toLocaleString("en-IN")}
              </p>
            </div>
            {highest_price && highest_price !== lowest_price && (
              <p className="text-xs text-gray-400 line-through mb-1">
                ₹{highest_price?.toLocaleString("en-IN")}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {sortedListings.slice(0, 3).map((listing) => (
              <PlatformBadge
                key={listing.platform}
                platform={listing.platform}
              />
            ))}
            {listings.length > 3 && (
              <span className="text-xs text-gray-400 self-center">
                +{listings.length - 3} more
              </span>
            )}
          </div>
        </div>

        {best_price_platform && (
          <div className="flex items-center gap-1.5 bg-primary-50 rounded-lg px-3 py-2">
            <svg
              className="w-3.5 h-3.5 text-primary-300 flex-shrink-0"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
            <p className="text-xs text-primary-400 font-medium">
              Best price on{" "}
              <span className="capitalize">{best_price_platform}</span>
            </p>
          </div>
        )}
      </div>
    </Link>
  );
}