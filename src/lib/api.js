import axios from "axios";
import toast from "react-hot-toast";
import { API_URL, API_TIMEOUT_MS } from "../config/env";
import { normalizeApiError } from "./apiErrors";

import {
  getAccessToken,
  getRefreshToken,
  saveSession,
  clearSession,
  SESSION_EXPIRED_EVENT,
  PERMISSIONS_CHANGED_EVENT,
} from "./tokenStorage";

const api = axios.create({
  baseURL: API_URL,
  timeout: API_TIMEOUT_MS,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

const AUTH_URLS = [
  "/api/auth/login",
  "/api/auth/refresh",
  "/api/auth/logout",
];

const isAuthUrl = (url = "") =>
  AUTH_URLS.some((path) => url.includes(path));

let refreshPromise = null;
let expiredNotified = false;

// --------------------------------------------------
// EXPIRAR SESIÓN
// --------------------------------------------------

function expireSession() {
  clearSession();

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }

  if (!expiredNotified) {
    expiredNotified = true;

    toast.error("Tu sesión expiró. Inicia sesión nuevamente.", {
      id: "session-expired",
    });
  }
}

// --------------------------------------------------
// RENOVAR ACCESS TOKEN
// --------------------------------------------------

async function refreshAccessToken() {
  if (refreshPromise) {
    return refreshPromise;
  }

  const currentRefreshToken = getRefreshToken();

  if (!currentRefreshToken) {
    expireSession();
    throw new Error("No existe un Refresh Token válido.");
  }

  refreshPromise = (async () => {
    try {
      const response = await axios.post(
        `${API_URL}/api/auth/refresh`,
        {
          refreshToken: currentRefreshToken,
        },
        {
          timeout: API_TIMEOUT_MS,
          withCredentials: true,
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      const session = response.data;

      if (
        !session?.accessToken ||
        !session?.refreshToken ||
        !session?.expiracion
      ) {
        throw new Error("La respuesta de renovación está incompleta.");
      }

      saveSession(session);
      expiredNotified = false;

      return session.accessToken;
    } catch (error) {
      const status = error.response?.status;

      if (status === 401 || status === 403) {
        expireSession();
      }

      throw error;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// --------------------------------------------------
// REQUEST INTERCEPTOR
// --------------------------------------------------

api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();

    if (token && !isAuthUrl(config.url)) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;

      // Guardamos el token usado por esta petición.
      config._sentAccessToken = token;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// --------------------------------------------------
// RESPONSE INTERCEPTOR
// --------------------------------------------------

api.interceptors.response.use(
  (response) => {
    if (response.config?.url?.includes("/api/auth/login")) {
      expiredNotified = false;
    }

    return response;
  },

  async (error) => {
    const original = error.config || {};
    const status = error.response?.status;
    const url = original.url || "";

    /*
     * IMPORTANTE:
     * Los errores 409 se devuelven sin normalizar.
     * Así React Query puede leer:
     * error.response.data.detail
     */
    if (status === 409) {
      return Promise.reject(error);
    }

    const normalized = normalizeApiError(error);

    // No renovar peticiones de autenticación.
    if (isAuthUrl(url)) {
      return Promise.reject(normalized);
    }

    // Errores diferentes de 401.
    if (status !== 401) {
      if (status === 403) {
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new Event(PERMISSIONS_CHANGED_EVENT),
          );
        }

        toast.error(
          normalized.userMessage ||
            "No posees el permiso requerido para esta acción.",
          { id: "api-403" },
        );
      } else if (status >= 500) {
        toast.error(
          "Error del servidor. Intenta nuevamente en unos segundos.",
          { id: "api-500" },
        );
      }

      return Promise.reject(normalized);
    }

    // Evitar ciclos infinitos.
    if (original._retry) {
      expireSession();
      return Promise.reject(normalized);
    }

    // Otra petición pudo haber renovado el token.
    const currentToken = getAccessToken();

    if (
      currentToken &&
      original._sentAccessToken &&
      currentToken !== original._sentAccessToken
    ) {
      original._retry = true;
      original.headers = original.headers || {};
      original.headers.Authorization = `Bearer ${currentToken}`;

      return api(original);
    }

    original._retry = true;

    try {
      const newAccessToken = await refreshAccessToken();

      original.headers = original.headers || {};
      original.headers.Authorization = `Bearer ${newAccessToken}`;
      original._sentAccessToken = newAccessToken;

      return api(original);
    } catch (refreshError) {
      return Promise.reject(normalizeApiError(refreshError));
    }
  },
);

export default api;