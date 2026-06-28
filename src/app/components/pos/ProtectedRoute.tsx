import { Navigate, useLocation } from "react-router";
import { getSavedUser, hasPermission } from "../../lib/api";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ("owner" | "manager" | "kasir")[];
  allowedPermission?: string;
}

export function ProtectedRoute({ children, allowedRoles, allowedPermission }: ProtectedRouteProps) {
  const user = getSavedUser();
  const location = useLocation();

  if (!user) {
    // If no user is logged in, redirect to login page
    return <Navigate to="/login" replace />;
  }

  // Check role-based access if specified
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return user.role === "kasir" 
      ? <Navigate to="/pos" replace /> 
      : <Navigate to="/dashboard" replace />;
  }

  // Check granular permission if specified
  if (allowedPermission && !hasPermission(user, allowedPermission, "buka")) {
    return user.role === "kasir" 
      ? <Navigate to="/pos" replace /> 
      : <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
