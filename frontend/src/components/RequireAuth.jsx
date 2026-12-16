import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import Loader from "./Loader.jsx";

export default function RequireAuth({ children }) {
  const { user, isInitializing, sessionError } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return <Loader centered label="Checking your session…" />;
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname, notice: sessionError || undefined }} />;
  }
  if (user.mustChangePassword && location.pathname !== "/change-password") {
    return <Navigate to="/change-password" replace />;
  }
  return children;
}
