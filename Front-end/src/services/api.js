import axios from "axios";

const configuredApiBaseUrl = (process.env.REACT_APP_BACKEND_URL || "").trim();
export const API_BASE_URL =
  configuredApiBaseUrl ||
  (process.env.NODE_ENV === "development" ? "http://localhost:5000" : null);
const normalizedApiBaseUrl = API_BASE_URL
  ? API_BASE_URL.replace(/\/+$/, "")
  : "";
export const PUBLIC_RESUME_DOWNLOAD_URL =
  `${normalizedApiBaseUrl}/api/public/resume/download`;

export const getStoredToken = () => {
  const sessionToken = window.sessionStorage.getItem("token");
  if (sessionToken) return sessionToken;

  const legacyToken = window.localStorage.getItem("token");
  if (legacyToken) {
    window.sessionStorage.setItem("token", legacyToken);
    window.localStorage.removeItem("token");
  }
  return legacyToken;
};

export const clearStoredToken = () => {
  window.sessionStorage.removeItem("token");
  window.localStorage.removeItem("token");
};

const api = axios.create({
  baseURL: API_BASE_URL || undefined,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  if (!API_BASE_URL) {
    const error = new Error(
      "REACT_APP_BACKEND_URL must be configured for production."
    );
    console.error("Backend API request blocked: missing production URL", {
      method: config.method?.toUpperCase(),
      path: config.url,
    });
    return Promise.reject(error);
  }

  const isLoginRequest = config.url === "/api/auth/login";
  const token = isLoginRequest ? null : getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestHadToken = Boolean(error.config?.headers?.Authorization);
    if (error.response?.status === 401 && requestHadToken) {
      clearStoredToken();
      window.location.assign("/admin/login");
    }
    return Promise.reject(error);
  }
);

export const logoutAdmin = async () => {
  try {
    await api.post("/api/auth/logout");
  } finally {
    clearStoredToken();
  }
};

export default api;
