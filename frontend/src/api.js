const BASE = "http://127.0.0.1:8000";

/**
 * Send an authenticated HTTP request to the FairWatch API.
 *
 * Automatically attaches the JWT token from localStorage and handles
 * 401 responses by clearing the token and redirecting to login.
 *
 * @param {string} path - The API endpoint path (e.g., "/api/auth/login").
 * @param {Object} options - Additional fetch options (method, body, headers).
 * @returns {Promise<Object>} The parsed JSON response body.
 * @throws {Error} If the response is not ok (non-401 errors).
 */
async function request(path, options = {}) {
  const token = localStorage.getItem("token");
  const headers = { "Content-Type": "application/json", ...options.headers };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, { ...options, headers });

  if (res.status === 401) {
    localStorage.removeItem("token");
    window.location.href = "/login";
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed: ${res.status}`);
  }

  return res.json();
}

/**
 * FairWatch API client.
 *
 * Provides methods for authentication, dashboard data, fairness metrics,
 * and alert management. All methods return Promises resolving to JSON.
 */
export const api = {
  // Auth

  /** @param {string} email  @param {string} password  @returns {Promise<{access_token: string}>} */
  login: (email, password) =>
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  /** @param {string} email  @param {string} password  @param {string} full_name  @returns {Promise<Object>} */
  register: (email, password, full_name) =>
    request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, full_name }),
    }),

  /** @returns {Promise<Object>} The current user's profile. */
  me: () => request("/api/auth/me"),

  // Dashboard

  /** @returns {Promise<Array>} Health summaries for all monitored models. */
  getSummary: () => request("/api/dashboard/summary"),

  /** @returns {Promise<Array>} All registered AI models. */
  getModels: () => request("/api/dashboard/models"),

  /**
   * Fetch time-series monitoring metrics for a model.
   * @param {number} modelId - The model ID.
   * @param {number} [days=7] - Number of days of history.
   * @returns {Promise<Array>} Monitoring metric records.
   */
  getMetrics: (modelId, days = 7) =>
    request(`/api/dashboard/metrics/${modelId}?days=${days}`),

  // Fairness

  /**
   * Fetch fairness metrics for a model, optionally filtered by segment.
   * @param {number} modelId - The model ID.
   * @param {string|null} segmentName - Segment name to filter by.
   * @param {number} [days=30] - Number of days of history.
   * @returns {Promise<Array>} Fairness metric records.
   */
  getFairness: (modelId, segmentName, days = 30) => {
    let url = `/api/fairness/${modelId}?days=${days}`;
    if (segmentName) url += `&segment_name=${segmentName}`;
    return request(url);
  },

  /**
   * Get available demographic segments for a model.
   * @param {number} modelId - The model ID.
   * @returns {Promise<Object>} Map of segment names to value arrays.
   */
  getSegments: (modelId) => request(`/api/fairness/${modelId}/segments`),

  /**
   * Get the latest fairness snapshot for cross-segment comparison.
   * @param {number} modelId - The model ID.
   * @param {string} segmentName - The segment to compare across.
   * @returns {Promise<Array>} Latest fairness records per segment value.
   */
  getLatestComparison: (modelId, segmentName) =>
    request(`/api/fairness/${modelId}/latest-comparison?segment_name=${segmentName}`),

  // Alerts

  /**
   * List alerts with optional filters.
   * @param {Object} [params={}] - Filter params (status, severity, model_id).
   * @returns {Promise<Array>} Matching alert records.
   */
  getAlerts: (params = {}) => {
    const qs = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v))
    ).toString();
    return request(`/api/alerts/${qs ? "?" + qs : ""}`);
  },

  /**
   * Update an alert's status and/or notes.
   * @param {number} alertId - The alert ID.
   * @param {Object} data - Update payload with optional status and notes.
   * @returns {Promise<Object>} The updated alert record.
   */
  updateAlert: (alertId, data) =>
    request(`/api/alerts/${alertId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
};
