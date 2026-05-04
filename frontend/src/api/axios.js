import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8000",
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.detail ||
      error.response?.data?.error ||
      error.message ||
      "Something went wrong";

    return Promise.reject(new Error(message));
  }
);

export const searchProducts = async (params) => {
  return api.get("/search", { params });
};

export const getSearchSuggestions = async (q) => {
  return api.get("/search/suggestions", { params: { q } });
};

export const getTrending = async () => {
  return api.get("/search/trending");
};

export const getProduct = async (id, historyDays = 30) => {
  return api.get(`/products/${id}`, {
    params: { history_days: historyDays },
  });
};

export const getPriceHistory = async (id, params) => {
  return api.get(`/products/${id}/price-history`, { params });
};

export const createPriceAlert = async (productId, data) => {
  return api.post(`/products/${productId}/alerts`, data);
};

export const deletePriceAlert = async (productId, alertId, email) => {
  return api.delete(`/products/${productId}/alerts/${alertId}`, {
    params: { email },
  });
};

export const getCategories = async () => {
  return api.get("/products/categories/all");
};

export const getBrands = async () => {
  return api.get("/products/brands/all");
};

export default api;