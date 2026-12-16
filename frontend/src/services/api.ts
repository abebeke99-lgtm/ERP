import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig
} from "axios";

interface ApiErrorResponse {
  error?: string;
}

interface AuthResponse {
  token: string;
}

declare module "axios" {
  interface InternalAxiosRequestConfig {
    _retry?: boolean;
  }
}

const api = axios.create({
  baseURL: window.location.port === "3000"
    ? `${window.location.origin}/api`
    : import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
  timeout: 10000,
  withCredentials: true
});

export const isLocalDemoMode = window.location.port === "3000";

let accessToken: string | null = null;
let unauthorizedHandler: () => void = () => {};
let refreshPromise: Promise<string> | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function setUnauthorizedHandler(handler: () => void): void {
  unauthorizedHandler = handler;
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

    if (error.response?.status === 401
      && !isAuthRequest
      && !isCurrentPasswordError
      && accessToken
      && !original._retry) {
      original._retry = true;
      try {
        refreshPromise ??= api.post<AuthResponse>("/auth/refresh")
          .then(({ data }) => {
            setAccessToken(data.token);
            return data.token;
          })
          .finally(() => {
            refreshPromise = null;
          });
        const token = await refreshPromise;
        original.headers.set("Authorization", `Bearer ${token}`);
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
    if (error.response?.data?.error) return error.response.data.error;
    if (!error.response) {
      return "The server is unavailable or could not be reached. Check your connection and try again.";
    }
  }
  return "The request could not be completed. Check your connection and try again.";
}

export { api };
