import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
  timeout: 10000
});

let accessToken = null;
let unauthorizedHandler = () => {};

export function setAccessToken(token) {
  accessToken = token;
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

api.interceptors.request.use((request) => {
  if (accessToken) {
    request.headers.Authorization = `Bearer ${accessToken}`;
  }
  return request;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isCurrentPasswordError = error.config?.url?.endsWith("/auth/password")
      && error.response?.data?.error === "Current password is incorrect.";
    if (error.response?.status === 401 && !isCurrentPasswordError) {
      unauthorizedHandler();
    }
    return Promise.reject(error);
  }
);

export function getApiError(error) {
  return error.response?.data?.error || "The request could not be completed. Check your connection and try again.";
}
