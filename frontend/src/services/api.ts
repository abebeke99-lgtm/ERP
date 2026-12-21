import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig
} from "axios";

interface ApiErrorResponse {
  error?: string;
}

interface AuthResponse {
  token: string;
  user: Record<string, unknown>;
}

declare module "axios" {
  interface InternalAxiosRequestConfig {
    _retry?: boolean;
  }
}

<<<<<<< HEAD
const isLocalDemoMode = false;
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
=======
const isLocalDemoMode = window.location.port === "3000";
const api = axios.create({
  baseURL: isLocalDemoMode
    ? `${window.location.origin}/api`
    : import.meta.env.VITE_API_URL || "http://localhost:5000/api",
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
  headers: { "Content-Type": "application/json" },
  timeout: 10000,
  withCredentials: true
});

let accessToken: string | null = null;
let unauthorizedHandler: () => void = () => {};
let refreshPromise: Promise<AuthResponse> | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function setUnauthorizedHandler(handler: () => void): void {
  unauthorizedHandler = handler;
}

export function refreshSession(): Promise<AuthResponse> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = api.post<AuthResponse>("/auth/refresh")
    .then(({ data }) => {
      setAccessToken(data.token);
      return data;
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

api.interceptors.request.use((request: InternalAxiosRequestConfig) => {
  if (accessToken) {
    request.headers.set("Authorization", `Bearer ${accessToken}`);
  }
  return request;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const original = error.config;
    if (!original) return Promise.reject(error);

    const isAuthRequest = original.url?.includes("/auth/") === true;
    const isCurrentPasswordError = original.url?.endsWith("/auth/password") === true
      && error.response?.data?.error === "Current password is incorrect.";

    if (error.response?.status === 401 && !isAuthRequest && !isCurrentPasswordError) {
      if (isLocalDemoMode || !accessToken || original._retry) {
        setAccessToken(null);
        unauthorizedHandler();
        return Promise.reject(error);
      }

      original._retry = true;
      try {
        const session = await refreshSession();
        original.headers.set("Authorization", `Bearer ${session.token}`);
        return api(original);
      } catch (refreshError) {
        setAccessToken(null);
        unauthorizedHandler();
        return Promise.reject(refreshError);
      }
    }

    if (error.response?.status === 401 && isAuthRequest && !isCurrentPasswordError) {
      unauthorizedHandler();
    }
    return Promise.reject(error);
  }
);

export function getApiError(error: unknown): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    if (!error.response) {
      if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
        return "The ERP server did not respond in time. Please try again.";
      }
      if (error.code === "ERR_CANCELED") {
        return "The request was canceled.";
      }
      return "The ERP server is unavailable. Check your connection and try again.";
    }
    return error.response.data?.error
      || "The request could not be completed. Check your connection and try again.";
  }
  return "The request could not be completed. Check your connection and try again.";
}

export { api, isLocalDemoMode };
