import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function ProtectedRoute({ children, allowPasswordChange = false }) {
  const { user, isCheckingSession } = useAuth();

  if (isCheckingSession) {
    return (
      <div className="session-loader">
        <div className="spinner" />
        <p>Verifying Student Session...</p>
      </div>
    );
  }

  if (!user || user.role !== "STUDENT") {
    return <Navigate to="/login" replace />;
  }

  if (user.mustChangePassword && !allowPasswordChange) {
    return <Navigate to="/change-password" replace />;
  }

  return children;
}
