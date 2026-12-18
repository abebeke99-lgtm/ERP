import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig
} from "axios";

interface ApiErrorResponse {
  error?: string;
}

interface AuthResponse {
  token: string;
<<<<<<< HEAD
=======
  user: Record<string, unknown>;
>>>>>>> a6ea6a1 (Update Smart ERP System)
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
<<<<<<< HEAD
let refreshPromise: Promise<string> | null = null;
=======
let refreshPromise: Promise<AuthResponse> | null = null;
>>>>>>> a6ea6a1 (Update Smart ERP System)

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function setUnauthorizedHandler(handler: () => void): void {
  unauthorizedHandler = handler;
}

<<<<<<< HEAD
=======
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

>>>>>>> a6ea6a1 (Update Smart ERP System)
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

<<<<<<< HEAD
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
=======
    if (error.response?.status === 401 && !isAuthRequest) {
      if (!accessToken || original._retry) {
        setAccessToken(null);
        unauthorizedHandler();
        return Promise.reject(error);
      }

      original._retry = true;
      try {
        const session = await refreshSession();
        original.headers.set("Authorization", `Bearer ${session.token}`);
>>>>>>> a6ea6a1 (Update Smart ERP System)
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
<<<<<<< HEAD
    if (error.response?.data?.error) return error.response.data.error;
    if (!error.response) {
      return "The server is unavailable or could not be reached. Check your connection and try again.";
    }
=======
    if (!error.response) {
      if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
        return "The ERP server did not respond in time. Please try again.";
      }
      if (error.code === "ERR_CANCELED") {
        return "The request was canceled.";
      }
      return "The ERP server is unavailable. Check your connection and try again.";
    }
    return error.response?.data?.error
      || "The request could not be completed. Check your connection and try again.";
>>>>>>> a6ea6a1 (Update Smart ERP System)
  }
  return "The request could not be completed. Check your connection and try again.";
}

export { api };
