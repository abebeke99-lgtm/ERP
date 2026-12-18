<<<<<<< HEAD
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, isLocalDemoMode, setAccessToken, setUnauthorizedHandler } from "../services/api.ts";
=======
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, isLocalDemoMode, refreshSession, setAccessToken, setUnauthorizedHandler } from "../services/api.ts";
>>>>>>> a6ea6a1 (Update Smart ERP System)

const AuthContext = createContext(null);
let sessionRestorePromise = null;

const LOCAL_ROLE_SLUGS = {
  Administrator: "administrator",
  Auditor: "auditor",
  "HR Manager": "hr_manager",
  "Store Keeper": "store_keeper",
  "Procurement Officer": "procurement_officer",
  "Sales Officer": "sales_officer",
  Employee: "employee"
};

function normalizeLocalUser(user) {
  if (!isLocalDemoMode) return user;
  const [firstName = "", ...lastNameParts] = (user.name || "").trim().split(/\s+/);
  return {
    ...user,
    username: user.email?.split("@")[0] || "",
    firstName,
    lastName: lastNameParts.join(" "),
    status: user.active ? "active" : "inactive",
    mustChangePassword: false,
    role: {
      name: user.role,
      slug: LOCAL_ROLE_SLUGS[user.role] || ""
    }
  };
}

function restoreSession() {
  sessionRestorePromise ??= api.post("/auth/refresh")
    .then(({ data }) => {
      setAccessToken(data.token);
      return data.user;
    })
    .finally(() => {
      sessionRestorePromise = null;
    });
  return sessionRestorePromise;
}

const LOCAL_ROLE_SLUGS = {
  Administrator: "administrator",
  Auditor: "auditor",
  "HR Manager": "hr_manager",
  "Store Keeper": "store_keeper",
  "Procurement Officer": "procurement_officer",
  "Sales Officer": "sales_officer",
  Employee: "employee"
};

function normalizeLocalUser(user) {
  if (!isLocalDemoMode) return user;
  const [firstName = "", ...lastNameParts] = (user.name || "").trim().split(/\s+/);
  return {
    ...user,
    username: user.email?.split("@")[0] || "",
    firstName,
    lastName: lastNameParts.join(" "),
    status: user.active ? "active" : "inactive",
    mustChangePassword: false,
    role: {
      name: user.role,
      slug: LOCAL_ROLE_SLUGS[user.role] || ""
    }
  };
}

function restoreSession() {
  return refreshSession().then(({ user }) => normalizeLocalUser(user));
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [sessionError, setSessionError] = useState("");

  async function authenticate(endpoint, credentials) {
    const response = await api.post(endpoint, credentials);
    setAccessToken(response.data.token);
    const user = normalizeLocalUser(response.data.user);
    setUser(user);
    return user;
  }

  async function login(credentials) {
    return authenticate("/auth/login", credentials);
  }

  async function register(credentials) {
    const response = await api.post("/auth/register", credentials);
    return response.data.user;
  }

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
      .then((restoredUser) => {
        if (active) setUser(restoredUser);
      })
      .catch((error) => {
        if (active && error.response?.status !== 401) {
          setSessionError("Your saved session could not be restored. Sign in to continue.");
        }
      })
      .finally(() => {
        if (active) setIsInitializing(false);
      });
    return () => {
      active = false;
      setUnauthorizedHandler(() => {});
    };
<<<<<<< HEAD
  }, []);
=======
  }, [clearSession]);
>>>>>>> a6ea6a1 (Update Smart ERP System)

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
    isInitializing,
    sessionError,
    login,
    register,
    logout,
    changePassword,
    refreshProfile
  }), [user, isInitializing, sessionError]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
