import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Spinner } from "./ui";

/** Guards CMS routes. Real enforcement is in the Firestore/Storage rules. */
export function ProtectedRoute({ requireAdmin = false }: { requireAdmin?: boolean }) {
  const { user, isStaff, isAdmin, loading, refreshRole } = useAuth();
  const location = useLocation();
  const [rechecked, setRechecked] = useState(false);

  // A role granted moments ago isn't in the cached token yet: refresh once.
  useEffect(() => {
    if (!loading && user && !isStaff && !rechecked) {
      refreshRole().finally(() => setRechecked(true));
    }
  }, [loading, user, isStaff, rechecked, refreshRole]);

  if (loading || (user && !isStaff && !rechecked)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner label="Checking access…" />
      </div>
    );
  }
  if (!user || !isStaff) {
    return <Navigate to="/cms/login" replace state={{ from: location.pathname }} />;
  }
  if (requireAdmin && !isAdmin) return <Navigate to="/cms" replace />;
  return <Outlet />;
}
