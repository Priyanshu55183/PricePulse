import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

const TABS = [
  { id: "overview", label: "Overview", icon: "👤" },
  { id: "alerts", label: "Price Alerts", icon: "🔔" },
  { id: "history", label: "Search History", icon: "🕒" },
  { id: "settings", label: "Settings", icon: "⚙️" },
];

const MOCK_ALERTS = [
  {
    id: 1,
    product: "Sony WH-1000XM5 Headphones",
    target_price: 18000,
    current_price: 22000,
    platform: "amazon",
    is_active: true,
    created_at: "2024-05-01",
  },
  {
    id: 2,
    product: "Apple iPhone 15",
    target_price: 65000,
    current_price: 63999,
    platform: "flipkart",
    is_active: true,
    triggered: true,
    created_at: "2024-04-28",
  },
  {
    id: 3,
    product: "Samsung Galaxy S24",
    target_price: 55000,
    current_price: 58000,
    platform: "meesho",
    is_active: false,
    created_at: "2024-04-20",
  },
];

const MOCK_HISTORY = [
  { id: 1, query: "Sony headphones", results: 12, date: "2 hours ago" },
  { id: 2, query: "iPhone 15 Pro", results: 8, date: "Yesterday" },
  { id: 3, query: "Samsung Galaxy S24", results: 15, date: "2 days ago" },
  { id: 4, query: "MacBook Air M3", results: 6, date: "3 days ago" },
  { id: 5, query: "boAt Rockerz 450", results: 20, date: "1 week ago" },
];

const STATS = [
  { label: "Searches", value: "24", icon: "🔍", color: "bg-blue-50 text-blue-600" },
  { label: "Alerts Set", value: "3", icon: "🔔", color: "bg-amber-50 text-amber-600" },
  { label: "Savings Found", value: "₹12,400", icon: "💰", color: "bg-emerald-50 text-emerald-600" },
  { label: "Days Active", value: "14", icon: "📅", color: "bg-purple-50 text-purple-600" },
];

function AvatarCircle({ user, size = "lg" }) {
  const sizes = {
    sm: "w-8 h-8 text-sm",
    md: "w-12 h-12 text-base",
    lg: "w-20 h-20 text-2xl",
    xl: "w-28 h-28 text-4xl",
  };
  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : user?.email?.[0]?.toUpperCase() || "U";

  return (
    <div
      className={`${sizes[size]} rounded-full bg-gradient-to-br from-primary-300 to-primary-200 flex items-center justify-center font-bold text-white shadow-lg flex-shrink-0`}
    >
      {initials}
    </div>
  );
}

function OverviewTab({ user, stats }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className={`${stat.color} rounded-2xl p-4 text-center`}
          >
            <div className="text-2xl mb-2">{stat.icon}</div>
            <p className="text-2xl font-bold">{stat.value}</p>
            <p className="text-xs font-medium opacity-70">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
        <h3 className="font-semibold text-gray-800 dark:text-white mb-4">
          Account Details
        </h3>
        <div className="space-y-4">
          {[
            { label: "Full Name", value: user?.name || "Not set" },
            { label: "Email", value: user?.email },
            {
              label: "Member Since",
              value: user?.createdAt
                ? new Date(user.createdAt).toLocaleDateString("en-IN", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })
                : "Today",
            },
            { label: "Account Type", value: "Free Plan" },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between py-3 border-b border-gray-50 dark:border-gray-700 last:border-0"
            >
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {item.label}
              </span>
              <span className="text-sm font-medium text-gray-800 dark:text-white">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-gradient-to-br from-primary-500 to-primary-300 rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="font-bold text-lg">Upgrade to Pro</p>
            <p className="text-primary-100 text-sm mt-1">
              Unlimited alerts, priority scraping and more
            </p>
          </div>
          <span className="text-4xl">⚡</span>
        </div>
        <div className="flex flex-wrap gap-2 mb-4">
          {[
            "Unlimited alerts",
            "Real-time updates",
            "Price predictions",
            "Export data",
          ].map((feature) => (
            <span
              key={feature}
              className="text-xs bg-white/20 px-3 py-1 rounded-full"
            >
              ✓ {feature}
            </span>
          ))}
        </div>
        <button
          onClick={() => toast.success("Pro plan coming soon!")}
          className="w-full py-2.5 bg-white text-primary-400 font-semibold rounded-xl text-sm hover:bg-primary-50 transition-all"
        >
          Upgrade Now — ₹99/month
        </button>
      </div>
    </motion.div>
  );
}

function AlertsTab({ alerts, onDelete }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {alerts.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-3">🔔</div>
          <p className="text-gray-500 dark:text-gray-400 text-sm">
            No price alerts set yet
          </p>
        </div>
      ) : (
        alerts.map((alert, i) => (
          <motion.div
            key={alert.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className={`bg-white dark:bg-gray-800 rounded-2xl border p-5 ${
              alert.triggered
                ? "border-emerald-200 dark:border-emerald-800"
                : "border-gray-100 dark:border-gray-700"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <p className="font-medium text-gray-800 dark:text-white text-sm line-clamp-1">
                    {alert.product}
                  </p>
                  {alert.triggered && (
                    <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-medium flex-shrink-0">
                      ✓ Triggered
                    </span>
                  )}
                  {!alert.is_active && !alert.triggered && (
                    <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-medium flex-shrink-0">
                      Inactive
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                  <span>
                    Target:{" "}
                    <span className="font-semibold text-primary-300">
                      ₹{alert.target_price.toLocaleString("en-IN")}
                    </span>
                  </span>
                  <span>
                    Current:{" "}
                    <span
                      className={`font-semibold ${
                        alert.current_price <= alert.target_price
                          ? "text-emerald-500"
                          : "text-red-500"
                      }`}
                    >
                      ₹{alert.current_price.toLocaleString("en-IN")}
                    </span>
                  </span>
                  <span className="capitalize">{alert.platform}</span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-1.5">
                    <div
                      className={`h-1.5 rounded-full transition-all ${
                        alert.current_price <= alert.target_price
                          ? "bg-emerald-500"
                          : "bg-primary-300"
                      }`}
                      style={{
                        width: `${Math.min(
                          (alert.target_price / alert.current_price) * 100,
                          100
                        )}%`,
                      }}
                    />
                  </div>
                  <span className="text-xs text-gray-400 flex-shrink-0">
                    {alert.current_price <= alert.target_price
                      ? "Goal reached!"
                      : `₹${(
                          alert.current_price - alert.target_price
                        ).toLocaleString("en-IN")} to go`}
                  </span>
                </div>
              </div>
              <button
                onClick={() => onDelete(alert.id)}
                className="text-gray-400 hover:text-red-500 transition-colors flex-shrink-0 p-1"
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
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              </button>
            </div>
          </motion.div>
        ))
      )}
    </motion.div>
  );
}

function HistoryTab({ history, onClear }) {
  const navigate = useNavigate();
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {history.length} recent searches
        </p>
        <button
          onClick={onClear}
          className="text-xs text-red-500 hover:text-red-600 font-medium"
        >
          Clear all
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 overflow-hidden">
        {history.map((item, i) => (
          <motion.button
            key={item.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
            onClick={() =>
              navigate(`/search?q=${encodeURIComponent(item.query)}`)
            }
            className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors border-b border-gray-50 dark:border-gray-700 last:border-0"
          >
            <div className="flex items-center gap-3">
              <span className="text-gray-400 text-sm">🕒</span>
              <div className="text-left">
                <p className="text-sm font-medium text-gray-800 dark:text-white">
                  {item.query}
                </p>
                <p className="text-xs text-gray-400">
                  {item.results} results · {item.date}
                </p>
              </div>
            </div>
            <svg
              className="w-4 h-4 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}

function SettingsTab({ user, onSignout }) {
  const [notifications, setNotifications] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(false);

  const ToggleSwitch = ({ value, onChange }) => (
    <button
      onClick={() => onChange(!value)}
      className={`relative w-11 h-6 rounded-full transition-all duration-300 ${
        value ? "bg-primary-300" : "bg-gray-200 dark:bg-gray-600"
      }`}
    >
      <motion.div
        animate={{ x: value ? 22 : 2 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm"
      />
    </button>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-50 dark:border-gray-700">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
            Notifications
          </p>
        </div>
        {[
          {
            label: "Push Notifications",
            desc: "Get notified about price drops",
            value: notifications,
            onChange: setNotifications,
          },
          {
            label: "Email Alerts",
            desc: "Receive alerts via email",
            value: emailAlerts,
            onChange: setEmailAlerts,
          },
          {
            label: "Weekly Digest",
            desc: "Summary of price changes",
            value: weeklyDigest,
            onChange: setWeeklyDigest,
          },
        ].map((setting) => (
          <div
            key={setting.label}
            className="flex items-center justify-between px-5 py-4 border-b border-gray-50 dark:border-gray-700 last:border-0"
          >
            <div>
              <p className="text-sm font-medium text-gray-800 dark:text-white">
                {setting.label}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {setting.desc}
              </p>
            </div>
            <ToggleSwitch
              value={setting.value}
              onChange={setting.onChange}
            />
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-50 dark:border-gray-700">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
            Account
          </p>
        </div>
        {[
          {
            label: "Edit Profile",
            icon: "✏️",
            onClick: () => toast.success("Coming soon!"),
          },
          {
            label: "Change Password",
            icon: "🔒",
            onClick: () => toast.success("Coming soon!"),
          },
          {
            label: "Export Data",
            icon: "📤",
            onClick: () => toast.success("Coming soon!"),
          },
          {
            label: "Delete Account",
            icon: "🗑️",
            onClick: () => toast.error("Are you sure? This cannot be undone."),
            danger: true,
          },
        ].map((action) => (
          <button
            key={action.label}
            onClick={action.onClick}
            className={`w-full flex items-center justify-between px-5 py-4 border-b border-gray-50 dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
              action.danger ? "text-red-500" : "text-gray-700 dark:text-gray-300"
            }`}
          >
            <div className="flex items-center gap-3">
              <span>{action.icon}</span>
              <span className="text-sm font-medium">{action.label}</span>
            </div>
            <svg
              className="w-4 h-4 opacity-40"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        ))}
      </div>

      <motion.button
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.98 }}
        onClick={onSignout}
        className="w-full py-3.5 bg-red-50 dark:bg-red-900/20 text-red-500 font-semibold rounded-2xl text-sm hover:bg-red-100 dark:hover:bg-red-900/30 transition-all border border-red-100 dark:border-red-800"
      >
        Sign Out
      </motion.button>
    </motion.div>
  );
}

export default function Profile() {
  const { user, signout, openAuth } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [alerts, setAlerts] = useState(MOCK_ALERTS);
  const [history, setHistory] = useState(MOCK_HISTORY);

  useEffect(() => {
    if (!user) {
      openAuth("signin");
      navigate("/");
    }
  }, [user]);

  if (!user) return null;

  const handleDeleteAlert = (id) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    toast.success("Alert removed");
  };

  const handleClearHistory = () => {
    setHistory([]);
    toast.success("Search history cleared");
  };

  const handleSignout = () => {
    signout();
    toast.success("Signed out successfully");
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pt-20 pb-12">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-primary-500 to-primary-300 rounded-3xl p-8 mb-6 text-white"
        >
          <div className="flex items-center gap-5">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", damping: 15 }}
            >
              <AvatarCircle user={user} size="xl" />
            </motion.div>
            <div className="flex-1 min-w-0">
              <motion.h1
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                className="text-2xl font-bold text-white truncate"
              >
                {user.name || "User"}
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="text-primary-100 text-sm"
              >
                {user.email}
              </motion.p>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="flex items-center gap-2 mt-2"
              >
                <span className="text-xs bg-white/20 px-3 py-1 rounded-full">
                  Free Plan
                </span>
                <span className="text-xs bg-white/20 px-3 py-1 rounded-full">
                  🇮🇳 India
                </span>
              </motion.div>
            </div>
          </div>
        </motion.div>

        <div className="flex gap-2 overflow-x-auto pb-2 mb-6 scrollbar-hide">
          {TABS.map((tab) => (
            <motion.button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                activeTab === tab.id
                  ? "bg-primary-300 text-white shadow-lg shadow-primary-300/30"
                  : "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-100 dark:border-gray-700 hover:border-primary-200"
              }`}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </motion.button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === "overview" && (
              <OverviewTab user={user} stats={STATS} />
            )}
            {activeTab === "alerts" && (
              <AlertsTab alerts={alerts} onDelete={handleDeleteAlert} />
            )}
            {activeTab === "history" && (
              <HistoryTab history={history} onClear={handleClearHistory} />
            )}
            {activeTab === "settings" && (
              <SettingsTab user={user} onSignout={handleSignout} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}