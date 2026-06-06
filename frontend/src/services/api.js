import axios from "axios";



const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Error handler
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("API error:", error.response?.data || error.message);
    return Promise.reject(error);
  },
);

/**
 * Events API
 */
export const eventsAPI = {
  // Get all events
  getEvents: (params = {}) => apiClient.get("/events", { params }),

  // Get event by ID
  getEventById: (id) => apiClient.get(`/events/${id}`),

  // Get events for a device
  getEventsByDevice: (deviceId, params = {}) =>
    apiClient.get(`/events/device/${deviceId}`, { params }),

  // Create new event
  createEvent: (data) => apiClient.post("/events", data),
};

/**
 * Rules API
 */
export const rulesAPI = {
  // Get all rules
  getRules: (params = {}) => apiClient.get("/rules", { params }),

  // Get rule by ID
  getRuleById: (id) => apiClient.get(`/rules/${id}`),

  // Create new rule
  createRule: (data) => apiClient.post("/rules", data),

  // Update rule
  updateRule: (id, data) => apiClient.put(`/rules/${id}`, data),

  // Delete rule
  deleteRule: (id) => apiClient.delete(`/rules/${id}`),
};

/**
 * Alerts API
 */
export const alertsAPI = {
  // Get all alerts
  getAlerts: (params = {}) => apiClient.get("/alerts", { params }),

  // Get alert by ID
  getAlertById: (id) => apiClient.get(`/alerts/${id}`),

  // Get alerts for a device
  getAlertsByDevice: (deviceId, params = {}) =>
    apiClient.get(`/alerts/device/${deviceId}`, { params }),

  // Resolve alert
  resolveAlert: (id) => apiClient.put(`/alerts/${id}/resolve`),

  // Get alert statistics
  getAlertStats: () => apiClient.get("/alerts/stats/summary"),
};

export default apiClient;
