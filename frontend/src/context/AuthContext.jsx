import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, setAccessToken, setUnauthorizedHandler } from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  async function authenticate(endpoint, credentials) {
    const response = await api.post(endpoint, credentials);
    setAccessToken(response.data.token);
    setUser(response.data.user);
    return response.data.user;
  }

  async function login(credentials) {
    return authenticate("/auth/login", credentials);
  }

  async function register(credentials) {
    return authenticate("/auth/register", credentials);
  }

  function clearSession() {
    setAccessToken(null);
    setUser(null);
  }

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    return () => setUnauthorizedHandler(() => {});
  }, []);

  async function logout() {
    try {
      await api.post("/auth/logout");
    } finally {
      clearSession();
    }
  }

  async function changePassword(credentials) {
    const response = await api.patch("/auth/password", credentials);
    clearSession();
    return response.data;
  }

  async function refreshProfile() {
    const response = await api.get("/auth/me");
    setUser(response.data.user);
    return response.data.user;
  }

  const value = useMemo(() => ({
    user,
    login,
    register,
    logout,
    changePassword,
    refreshProfile
  }), [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
