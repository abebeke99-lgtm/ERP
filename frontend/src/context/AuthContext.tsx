import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, isLocalDemoMode, refreshSession, setAccessToken, setUnauthorizedHandler } from "../services/api.ts";
import type { AuthUser, ChangePasswordCredentials, LoginCredentials, RegisterCredentials } from "../types/auth.ts";

interface AuthContextValue {
  user: AuthUser | null;
  isInitializing: boolean;
  sessionError: string;
  login: (credentials: LoginCredentials) => Promise<AuthUser>;
  register: (credentials: RegisterCredentials) => Promise<AuthUser>;
  logout: () => Promise<void>;
  changePassword: (credentials: ChangePasswordCredentials) => Promise<{ message?: string }>;
  refreshProfile: () => Promise<AuthUser>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
let sessionRestorePromise: Promise<AuthUser> | null = null;

const LOCAL_ROLE_SLUGS: Record<string, string> = {
  Administrator: "administrator",
  admin: "administrator",
  Auditor: "auditor",
  "HR Manager": "hr_manager",
  "Store Keeper": "store_keeper",
  "Procurement Officer": "procurement_officer",
  "Sales Officer": "sales_officer",
  Employee: "employee"
};

function normalizeLocalUser(user: AuthUser): AuthUser {
  if (!isLocalDemoMode) return user;
  const [firstName = "", ...lastNameParts] = (user.name || "").trim().split(/\s+/);
  const roleName = typeof user.role === "string" ? user.role : user.role?.name;
  return {
    ...user,
    username: user.username || (typeof user.email === "string" ? user.email.split("@")[0] : ""),
    firstName,
    lastName: lastNameParts.join(" "),
    status: user.active ? "active" : "inactive",
    mustChangePassword: false,
    role: {
      name: roleName === "admin" ? "Administrator" : roleName,
      slug: LOCAL_ROLE_SLUGS[roleName || ""] || ""
    }
  };
}

function restoreSession(): Promise<AuthUser> {
  if (!sessionRestorePromise) {
    sessionRestorePromise = refreshSession()
      .then(({ user }) => normalizeLocalUser(user as AuthUser))
      .finally(() => { sessionRestorePromise = null; });
  }
  return sessionRestorePromise;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [sessionError, setSessionError] = useState("");

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    if (isLocalDemoMode) {
      setIsInitializing(false);
      return () => setUnauthorizedHandler(() => {});
    }

    let active = true;
    restoreSession()
      .then((restoredUser) => { if (active) setUser(restoredUser); })
      .catch((error: unknown) => {
        const status = typeof error === "object" && error !== null && "response" in error
          ? (error as { response?: { status?: number } }).response?.status
          : undefined;
        if (active && status !== 401) setSessionError("Your saved session could not be restored. Sign in to continue.");
      })
      .finally(() => { if (active) setIsInitializing(false); });
    return () => { active = false; setUnauthorizedHandler(() => {}); };
  }, [clearSession]);

  async function authenticate(endpoint: string, credentials: LoginCredentials): Promise<AuthUser> {
    const response = await api.post<{ token: string; user: AuthUser }>(endpoint, credentials);
    setAccessToken(response.data.token);
    const authenticatedUser = normalizeLocalUser(response.data.user);
    setUser(authenticatedUser);
    return authenticatedUser;
  }

  async function login(credentials: LoginCredentials): Promise<AuthUser> {
    return authenticate("/auth/login", credentials);
  }

  async function register(credentials: RegisterCredentials): Promise<AuthUser> {
    const response = await api.post<{ user: AuthUser }>("/auth/register", credentials);
    return response.data.user;
  }

  async function logout(): Promise<void> {
    try { await api.post("/auth/logout"); } finally { clearSession(); }
  }

  async function changePassword(credentials: ChangePasswordCredentials): Promise<{ message?: string }> {
    const response = await api.patch<{ message?: string }>("/auth/password", credentials);
    clearSession();
    return response.data;
  }

  async function refreshProfile(): Promise<AuthUser> {
    const response = await api.get<{ user: AuthUser }>("/auth/me");
    const refreshedUser = normalizeLocalUser(response.data.user);
    setUser(refreshedUser);
    return refreshedUser;
  }

  const value = useMemo<AuthContextValue>(() => ({ user, isInitializing, sessionError, login, register, logout, changePassword, refreshProfile }), [user, isInitializing, sessionError]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
